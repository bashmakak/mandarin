import {create,view,tick,act,presence} from '../lib/game.js'
import {setup,albumAction} from '../lib/party.js'
import {practice} from '../lib/practice.js'
import assert from 'node:assert/strict'
function room(n){
 const s=setup(create('HELLL','tv'),{director:true})
 let time=111000
 function go(action,key='tv',data={}){
  act(s,{action,turn:s.turn,key,...data},time)
 }
 for(let i=0;i<n;i++)go('join','p'+i,{name:'Человек '+i,icon:i})
 const start=()=>{go('level','tv',{level:{title:'Проверка',rounds:[{kind:'advice',text:'Что сказать?'},{kind:'joke',text:'Кому звоним?'}]}});go('start')}
 return {go,s,start,read:(key='tv')=>view(s,key,time),set:t=>time=t}
}
for(const n of [3,5,6,7,9,12]){
 const {s,go,start,read,set}=room(n)
 assert.throws(()=>go('start','p0'))
 go('pairing')
 const ticket=read().pairing.ticket
 assert(!read('p1').pairing)
 go('pair','remote',{ticket});assert.throws(()=>go('pair','spy',{ticket}))
 assert(read('remote').host);assert(!read('p0').host)
 go('settings','tv',{field:'text',value:30})
 start();assert.equal(s.duration,30)
 go('pause','remote');assert(!tick(s,s.due+100));go('pause','remote')
 set(s.due-9000)
 go('extend','p0');assert.throws(()=>go('extend','p1'))
 assert.equal(read('p0').boost,1);assert.equal(read('p1').boost,2)
 go('send','p0',{value:'Исходная'})
 go('edit','p0',{value:'Последняя'})
 go('react','p0',{fx:1});assert.throws(()=>go('react','p0',{fx:2}))
 assert.equal(read().burst.length,1)
 for(let i=1;i<n;i++)go('send','p'+i,{value:'Ответ '+i})
 go('skip','remote')
 assert.equal(s.stage,'vote');assert.equal(read().pool.length,n)
 assert.equal(read().limit,n>=7?2:1)
 const num=read().pool.find(a=>a.data==='Последняя').num
 const rest=read().pool.filter(a=>a.num!==num).map(a=>a.num)
 assert.throws(()=>go('send','p0',{value:[num]}))
 assert.throws(()=>go('send','p0',{value:[rest[0],rest[0]]}))
 if(n<7)assert.throws(()=>go('send','p0',{value:rest.slice(0,2)}))
 go('send','p0',{value:rest.slice(0,n>=7?2:1)})
 for(let i=1;i<n;i++)go('send','p'+i,{value:i<=Math.floor(n/2)?[num]:[]})
 if(n<12){
  go('join','late',{name:'Ещё один',icon:1});assert(read('late').waiting)
  assert.throws(()=>go('send','late',{value:[num]}))
 }
 assert(!read().pool.some(a=>a.author||a.votes!==undefined))
 go('skip')
 assert.equal(s.players[0].points,Math.round(800*Math.floor(n/2)/(n-1)))
 go('skip')
 assert.equal(s.stage,'bet');if(n<12)assert(!read('late').waiting)
 go('remove');assert.equal(s.stage,'compose')
 go('skip');assert.equal(s.stage,'final')
 const a=s.albums[0],o={action:'album',key:'p0',album:a.id}
 const v=albumAction(s,o,0)
 assert(v.table.length>=n&&v.cards.length>=1)
 assert.throws(()=>albumAction(s,o,a.expires))
 const pending=albumAction(s,{...o,key:'x'},0).pending
 assert(pending);assert.throws(()=>albumAction(s,{...o,action:'approve',ticket:pending},1))
 albumAction(s,{...o,action:'approve',key:'tv',ticket:pending},1)
 assert(albumAction(s,{...o,key:'x'},2).table)
 a.cards.push({owner:s.players[0].id,photo:'private'})
 const consent={...o,action:'consent',photo:'private',on:true}
 const shared=()=>albumAction(s,{...o,key:'p1'},10).cards.some(c=>c.photo==='private')
 assert(!shared());assert.throws(()=>albumAction(s,{...consent,key:'p1'},5))
 albumAction(s,consent,5);assert(shared());albumAction(s,{...consent,on:false},7);assert(!shared())
 go('again');go('start');assert.deepEqual(albumAction(s,o,20).table,v.table)
}
{
 const {s,go,start,read}=room(3);start()
 go('swap');assert.equal(s.deck[0].kind,'advice')
 go('send','p0',{value:'Зачтено'})
 presence(s,'p0',128000)
 assert(read().players[1].away)
 assert(s.due<=130500)
 go('skip');go('skip');assert.equal(s.stage,'intermission')
 presence(s,'p1',129000);presence(s,'p2',129000)
 go('resume');assert.equal(s.idx,1)
}
for(const mode of ['mix','fun','art','odd','film']){
 const m=practice('Гость',3,mode,null,undefined,true)
 let v=m.state(),count=0
 while(v.stage!=='final'){
  assert(++count<245)
  v=m.command('skip')
 }
 assert(v.albumId)
}
console.log('New edition — scoring, pairing, timers, late joins, albums and all five rehearsals OK')

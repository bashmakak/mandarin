import {create,view,tick,act,startRound} from '../lib/game.js'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {setup} from '../lib/party.js'
for(const modern of [false,true])for(const mode of ['mix','fun','art'])for(const size of [3,5,12])for(const length of [7,14,21]){
 let t=123000,room=create('XMESS','tv'),keys=Array.from({length:size},(_,i)=>'p'+i)
 if(modern)setup(room)
 function go(key,action,data={}){act(room,{action,key,turn:room.turn,...data},t)}
 keys.forEach((k,i)=>go(k,'join',{name:'Игрок'+i,icon:i}))
 assert.throws(()=>go(keys[1],'mode',{mode}))
 go(keys[0],'mode',{mode});go('tv','length',{length});go(keys[0],'start')
 assert.equal(room.deck.length,length)
 assert(!room.deck.some(r=>r.kind==='court'||r.defendant||r.voice?.startsWith('ncourt')))
 let stages=[]
 go('tv','pause');assert(!tick(room,t+111111));go(keys[0],'pause')
 while(room.stage!=='final'){
  let v=view(room,'tv',t);stages.push(v.stage)
  assert.ok(stages.length<450)
  if(v.voice)assert(existsSync('public/voice/'+v.voice+'.mp3'),v.voice)
  if(v.photo)assert(existsSync('public/memes/'+v.photo+'.jpg'))
  if(v.stage!=='show')assert(!JSON.stringify(v).includes('"correct"')&&!v.target)
  if(mode==='art'&&v.kind!=='address')assert(['draw','chain','portrait'].includes(v.kind))
  if(mode==='fun')assert(['odd','address','joke','meme','advice','dub'].includes(v.kind))
  if(v.stage==='bet')assert(!v.opts&&!v.photo&&!v.correct)
  if(v.gallery)assert(v.gallery.length===size&&v.gallery.every(a=>a.length===4))
  keys.forEach((k,i)=>{
   let p=view(room,k,t)
   assert(!JSON.stringify(p).includes('"key"'))
   if(!p.eligible)return
   let val
   if(room.stage==='vote'){
    assert(p.pool.every(x=>x.author===undefined))
    let own=p.pool.find(x=>x.mine)
    if(own)assert.throws(()=>go(k,'send',{value:own.num}))
    val=p.pool.find(x=>!x.mine).num
   }else if(v.stage==='guess'){assert(!p.target);val=room.deck[v.idx].target}
   else if(v.stage==='bet'){assert.throws(()=>go(k,'send',{value:101}));val=i%2?25:100}
   else if(p.opts)val=i%4
   else if(p.drawing)val=[[0,11,30,41,54,61]]
   else val='хохо'+i
   t+=10;go(k,'send',{value:val})
   assert.throws(()=>go(k,'send',{value:val}))
  })
  let after=view(room,'tv',t)
  if(v.stage==='vote')assert(after.pool.every(a=>a.author===undefined))
  if(v.stage==='show')assert(after.pool.every(a=>a.author))
  assert(room.players.every(p=>Number.isFinite(p.points)&&p.points>=0))
  room=JSON.parse(JSON.stringify(room))
  t=room.due+1;tick(room,t)
 }
 assert.equal(stages.filter(x=>x==='show').length,length)
 assert(room.players.some(p=>p.points))
 if(modern)assert(view(room,'tv',t).albumId)
 else assert(view(room,'tv',t).players.every(p=>p.award))
 go('tv','again');assert.equal(room.stage,'lobby');go('tv','start')
 while(room.stage!=='final'){t=room.due+1;tick(room,t)}
 assert(!room.players.some(p=>p.points))
}
console.log('54 games + 54 timeouts OK')
for(let tie of [false,true])for(let finale of [false,true]){
 let r=create('ABCD','tv')
 const send=(i,value,t)=>act(r,{key:'p'+i,action:'send',turn:r.turn,value},t)
 for(let i=0;i<6;i++)act(r,{action:'join',key:'p'+i,name:'Гость'+i,icon:i},1)
 r.players.forEach(p=>p.points=400)
 r.deck=[{kind:'quiz',correct:1,opts:['a','b','c','d'],finale}]
 startRound(r,5)
 if(finale){r.players.forEach((_,i)=>send(i,50,10));tick(r,r.due)}
 const base=finale?3000:100
 for(let i of [1,0,2,3,4,5])send(i,i?1:0,base+(tie&&i===2?1:i))
 tick(r,r.due)
 assert.deepEqual(r.players.map(p=>p.points),[0,500,tie?500:450,400,300,300].map((n,i)=>n+400+(finale?(i===0?-200:200):0)))
}
console.log('Fast answers, wrong answer, tie and stakes OK')

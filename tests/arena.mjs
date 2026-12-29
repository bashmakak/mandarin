import assert from 'node:assert/strict'
import {create,act,tick,view,checkpoint} from '../lib/game.js'
for(const n of [5,7,10,14,15,21]){
 const boards=Array.from({length:n},(_,i)=>i+1).filter(i=>checkpoint(i,n))
 assert(boards.every((b,i)=>[3,4].includes(b-(boards[i-1]||0))))
 assert([2,3,4].includes(n-boards.at(-1)))
 if(n===14)assert.deepEqual(boards,[3,7,10])
}
for(const size of [3,4,5,6,7,8,9,10,11,12]){
 let time=100,s=create('ROOM','tv')
 const go=(key,action,args={})=>act(s,{key,action,turn:s.turn,...args},time++)
 const tv=()=>view(s,'tv',time)
 const next=()=>{s=structuredClone(s);time=s.due;assert(tick(s,time))}
 const keys=Array.from({length:size},(_,i)=>'p'+i)
 keys.forEach((key,icon)=>go(key,'join',{icon,name:'Игрок '+icon}))
 for(const mode of ['mix','fun'])for(const length of [7,14,21]){
  const trial=structuredClone(s)
  go('tv','mode',{mode});go('tv','length',{length});go('tv','start')
  for(const kind of ['joke','advice','dub'])assert(s.deck.some(r=>r.kind===kind))
  s=trial
 }
 go('tv','level',{level:{title:'Сцена',rounds:['joke','advice','dub','joke','advice','dub','joke'].map(kind=>({kind,text:'Задание'}))}})
 go('tv','start')
 let board,expected=Object.fromEntries(s.players.map(p=>[p.id,0]))
 for(let i=0;i<7;i++){
  if(s.stage==='standings'){
   assert.equal(i,3);assert(tv().players.every(p=>p.previous===0))
   board=tv().players.map(p=>p.points)
   next()
  }
  if(s.stage==='bet')next()
  const format=tv().arena.format,lines=[],read=[],seen=[]
  for(const k of keys)go(k,'send',{value:'реплика '+k})
  next()
  const shared=size>=7||format==='stand'
  if(shared)assert.equal(s.stage,'vote')
  while(s.stage!=='show'){
   const v=tv()
   assert(['perform','vote','reveal'].includes(v.stage))
   if(v.stage==='reveal')assert(v.pool.every(a=>a.author&&Number.isInteger(a.votes)))
   else assert(v.pool.every(a=>a.author===undefined&&a.votes===undefined))
   if(s.stage==='perform'){
    assert.equal(v.pool.length,1);read.push(v.pool[0].data)
    assert.throws(()=>go(keys[0],'send',{value:0}))
   }
   if(s.stage==='vote'){
    if(!shared)assert(v.players.every(p=>!p.expected&&!p.ready))
    assert(shared?v.pool.length===size:format==='comic'?v.pool.length===1:[2,3].includes(v.pool.length))
    if(format==='stand')assert.equal(read.length,0)
    lines.push(...v.pool.map(e=>e.data));seen.push(v.pool.length)
    const old=s.turn
    go('tv','pause');assert(!tick(s,s.due+5000));go('tv','pause')
    for(const key of keys){
     const u=view(s,key,time),mine=u.pool.find(a=>a.mine)
     if(shared){assert(u.eligible);assert.deepEqual(u.pool.map(e=>e.num),v.pool.map(e=>e.num))}
     if(mine)assert.throws(()=>go(key,'send',{value:mine.num}))
     const other=s.pool.find(a=>!v.pool.some(b=>b.num===a.num))
     if(other)assert.throws(()=>go(key,'send',{value:other.num}))
     if(!u.eligible){assert(mine);continue}
     const chosen=u.pool.find(a=>!a.mine)
     const value=size<7&&format==='comic'&&key==='p0'?-1:chosen.num
     go(key,'send',{value})
     if(value>=0)expected[s.pool.find(e=>e.num===value).id]+=100
     assert.throws(()=>go(key,'send',{value}))
    }
    next()
    assert.throws(()=>go(keys[0],'send',{turn:old,value:0}))
   }else next()
  }
  if(shared){assert.deepEqual(seen,[size]);assert.equal(tv().arena,undefined)}
  if(size>=4)assert.equal(tv().pool.length,size)
  assert.deepEqual(lines.sort(),keys.map(k=>'реплика '+k).sort())
  assert(tv().players.every(p=>p.points===expected[p.id]))
  next()
 }
 while(s.stage!=='final')next()
 assert.deepEqual(tv().players.map(p=>p.previous),board)
 console.log(size,'players, 7 rounds, anonymous acts, reading, reactions, points and overtakes OK')
}

// A missed submission must not split the ballot or exclude the other authors.
{
 const room=create('LATE','tv')
 const send=(key,action,args={})=>act(room,{key,action,turn:room.turn,...args},200)
 const players=['a','b','c','d','e']
 players.forEach((key,icon)=>send(key,'join',{name:'Имя'+icon,icon}))
 send('tv','level',{level:{title:'Зал',rounds:[{kind:'advice',text:'Дай совет'}]}})
 send('tv','start')
 players.slice(0,4).forEach(key=>send(key,'send',{value:'Совет '+key}))
 send('tv','skip')
 assert.equal(room.stage,'vote')
 for(const key of players){
  const u=view(room,key,201)
  assert(u.eligible)
  assert.equal(u.pool.length,4)
  send(key,'send',{value:u.pool.find(a=>!a.mine).num})
 }
 send('tv','skip')
 assert.equal(room.stage,'show')
 assert.equal(room.pool.reduce((n,a)=>n+a.vote,0),5)
}

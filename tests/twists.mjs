import test from 'node:test'
import assert from 'node:assert/strict'
import {create,view,act,tick} from '../lib/game.js'
import {practice} from '../lib/practice.js'
import {facts,hidden,original,again,callbacks} from '../lib/twist-bank.js'
import {allKinds,specials,lineUp} from '../lib/mix.js'
import {shuffle} from '../lib/practice-order.js'
function lobby(n=5){
 let s=create('PARTY','tv'),time=100
 const keys=Array.from({length:n},(_,i)=>'phone'+i)
 const run=(key,action,data={})=>act(s,{key,action,turn:s.turn,...data},++time)
 keys.forEach((key,icon)=>run(key,'join',{icon,name:'Гость '+icon}))
 function start(kinds,length=kinds.length){
  run('tv','configure',{mode:'mix',length,kinds})
  run('tv','start',{mixStart:true,speechSync:true})
  if(s.speechPending)run('tv','speechReady')
 }
 function next(){time=s.due;assert(tick(s,time))}
 const read=(key='tv')=>JSON.parse(JSON.stringify(view(s,key,time)))
 return {s,keys,start,next,run,read,send:(key,value)=>run(key,'send',{value})}
}
test('Only valid lobby choices, exact lengths, all modes and rematch',()=>{
 for(const mode of ['mix','fun','art','film','odd']){
  const {s,run,read}=lobby()
  run('tv','mode',{mode})
  for(const length of [0,22,'2',-1,2.1])assert.throws(()=>run('tv','configure',{length,mode,kinds:allKinds}))
  const cfg={mode,length:11,kinds:['hidden']}
  assert.throws(()=>run('phone1','configure',cfg))
  if(mode==='mix')for(const kinds of [[],['hidden','hidden'],['__proto__'],['foo']])assert.throws(()=>run('tv','configure',{...cfg,kinds}))
  run('tv','configure',cfg);assert.equal(read().length,11)
  run('tv','start',{mixStart:true});assert.equal(s.deck.length,11)
  assert.throws(()=>run('tv','configure',cfg))
  if(mode==='mix')assert(s.deck.every(r=>r.kind==='hidden'))
 }
 for(const kind of allKinds)for(const n of [1,2,7,14,21]){
  const {s,start}=lobby()
  start([kind],n);assert.equal(s.deck.length,n)
  assert(s.deck.every(r=>r.kind===kind))
 }
 for(let i=0;i<100;i++){
  const order=lineUp(allKinds,14,shuffle)
  assert.equal(new Set(order).size,14)
  assert(Object.keys(specials).every(k=>order.includes(k)))
  assert(order.indexOf('echo')>order.findIndex(k=>['switcheroo','hidden','advice','meme','joke','dub'].includes(k)))
 }
 assert.equal(facts.length,24)
 for(const bank of [hidden,original,again])assert.equal(bank.length,25)
 assert.equal(callbacks.length,again.length)
 for(const line of callbacks)assert(line.split('|').length===4&&line.split('|').every(t=>t.length<=84))
 for(const f of facts)assert.match(f.url,/^https:\/\//)
})
test('Switcheroo never returns the submitted line to its author, scores the new question',()=>{
 for(const n of [3,5,12]){
  const {s,keys,start,next,read,send}=lobby(n)
  start(['switcheroo'])
  const questions=keys.map(k=>read(k).question)
  assert.equal(new Set(questions).size,n)
  assert(!questions.includes(read().question))
  keys.forEach((key,i)=>send(key,'Секрет '+i));next()
  assert(!read().line);assert(!read().original);assert.equal(read().stage,'rewrite')
  const seen=new Set()
  keys.forEach((key,i)=>{
   const {line}=read(key);assert.notEqual(line,'Секрет '+i);seen.add(line)
   send(key,'Подмена '+i)
  })
  assert.equal(seen.size,n);next()
  assert(read().pool.every(a=>a.owner===undefined&&!a.author&&a.line))
  const win=read().pool.find(a=>a.data==='Подмена 0')
  assert.throws(()=>send(keys[0],win.num))
  keys.slice(1).forEach(key=>send(key,win.num))
  next();assert.equal(read().pool[0].author,s.players[0].id)
  assert.equal(s.players[0].points,(n-1)*100);assert(read().pool.every(e=>e.original===questions[Number(e.line.split(' ')[1])]))
 }
})
test('Hidden prompt stays off every client, top line returns only in its own game',()=>{
 const {s,keys,start,next,read,send,run}=lobby(12)
 start(['echo','hidden'])
 assert.equal(read().kind,'hidden')
 for(const key of ['tv',...keys])assert(!JSON.stringify(read(key)).includes(s.deck[0].secret))
 keys.forEach((k,i)=>send(k,'Пример '+i));next()
 assert.equal(read().question,s.deck[0].secret)
 const id=read().pool.find(e=>e.data==='Пример 1').num
 send(keys[0],id);next();next()
 assert.equal(read().quote,'Пример 1');assert.equal(read().from,0)
 while(s.stage!=='final')run('tv','skip')
 run('tv','again');run('tv','start')
 assert.deepEqual(s.quotes,[])
})
test('Bluff hides the key and consolidates identical replies including truth',()=>{
 const {s,keys,start,next,read,send}=lobby()
 start(['bluff'])
 const fact=facts[s.deck[0].index]
 assert(!read().url)
 ;[fact.a,'Самокат','самокат!','Тыквенный суп','Хорёк'].forEach((a,i)=>send(keys[i],a));next()
 const pool=read().pool
 assert(pool.every(e=>!('truth' in e)&&!('authors' in e)))
 const truth=pool.find(e=>e.data===fact.a),lie=pool.find(e=>/самокат/i.test(e.data))
 assert.equal(pool.length,4)
 for(const i of [1,2])assert.throws(()=>send(keys[i],lie.num))
 for(const i of [1,2,0])send(keys[i],truth.num)
 for(const i of [3,4])send(keys[i],lie.num)
 next();assert(read().pool[0].truth);assert.equal(read().url,fact.url)
 assert.deepEqual(s.players.map(p=>p.points),[500,1000,1000,0,0])
})
test('Full practice, no responses and partial responses, solo types and new playlist',()=>{
 for(const kinds of [...Object.keys(specials).map(k=>[k]),Object.keys(specials),allKinds]){
  for(const n of [3,12]){
   const {s,start,read,keys,send,next,run}=lobby(n)
   start(kinds,21)
   for(let i=0;s.stage!=='final';i++){
    assert(i<230)
    const v=read(keys[0])
    if(v.speechPending)run('tv','speechReady')
    else{
     if(n===12&&v.twist&&v.eligible&&v.stage==='task')send(keys[0],'Фраза')
     next()
    }
   }
  }
  for(const speed of [1,5]){
   const m=practice('Я',3,'mix',null,null,true,{length:21,kinds})
   m.command('speed',speed)
   for(let i=0;m.state().stage!=='final';i++){
    assert(i<300)
    const v=m.state()
    if(v.speechPending)m.command('speechReady',v.turn)
    else m.command('skip')
   }
  }
 }
})

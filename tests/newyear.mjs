import assert from 'node:assert/strict'
import {create,act,tick,view} from '../lib/game.js'
import {practice} from '../lib/practice.js'
import {pairs} from '../lib/double-prompts.js'
assert.equal(pairs.length,72)
assert.equal(new Set(pairs.flatMap(a=>a.slice(0,2))).size,144)
assert(pairs.every(a=>a.length===6&&a.every(Boolean)))
for(const size of [3,5,12]){
 const s=create('GGGGG','tv')
 let t=10
 const go=(key,action,args={})=>act(s,{key,action,turn:s.turn,...args},t++)
 const tv=()=>view(s,'tv',t)
 const next=()=>{t=s.due;assert(tick(s,t))}
 for(let i=0;i<size;i++)go('p'+i,'join',{icon:i,name:'Ник'+i})
 go('tv','mode',{mode:'odd'})
 const seen=[]
 for(let game=0;game<6;game++){
  go('tv','length',{length:15});go('tv','start')
  for(let i=0;i<15;i++){
   if(i&&i%3===0){assert.equal(tv().stage,'standings');next()}
   const r=s.deck[i]
   seen.push(r.index)
   const spy=s.players.find(p=>p.id===r.outsider)
   const normals=s.players.filter(p=>p!==spy)
   for(const p of s.players){
    const v=view(s,p.key,t)
    assert.equal(v.question,p===spy?r.other:r.text)
    assert(!JSON.stringify(v).includes(p===spy?r.text:r.other))
    assert(!v.oddId&&v.other===undefined)
    go(p.key,'send',{value:'Ответ '+p.name})
   }
   assert(!tv().question);next()
   assert.equal(tv().stage,'vote')
   assert(tv().pool.every(a=>!a.author&&!a.votes)&&!tv().other&&!tv().question&&!tv().oddId)
   const odd=s.pool.find(a=>a.id===spy.id).num
   assert.throws(()=>go(spy.key,'send',{value:odd}))
   go(normals[0].key,'send',{value:odd})
   for(const p of [...normals.slice(1),spy])go(p.key,'send',{value:s.pool.find(a=>a.id===normals[0].id).num})
   next()
   assert.equal(tv().other,r.other)
   assert.equal(tv().question,r.text)
   assert.equal(tv().oddId,spy.id)
   assert.equal(s.gains[spy.id],100*(size-2))
   assert.equal(s.gains[normals[0].id],200)
   next()
  }
  assert.equal(s.stage,'compose')
  const points=s.players.map(p=>p.points)
  assert.equal(new Set(s.players.map(p=>view(s,p.key,t).question)).size,size)
  assert(!tv().question)
  for(const p of s.players)go(p.key,'send',{value:'мой секрет '+p.name})
  assert(!JSON.stringify(tv()).includes('мой секрет'))
  next()
  assert.equal(tv().stage,'air')
  assert.equal(tv().totalParts,size+1)
  assert(tv().cue.entrance);const first=tv().cue;next()
  assert(tv().cue.lead.startsWith('Дорогие друзья!'))
  assert(!JSON.stringify(tv()).includes('мой секрет'))
  assert.deepEqual(s.players.map(p=>p.points),points)
  go('tv','pause');assert(!tick(s,t+200000));go('tv','pause')
  for(let i=0;i<size;i++){
   const intro=tv().cue
   assert.equal(intro.number,i+1)
   assert(!intro.answer&&!tv().script)
   const change=s.due-s.script.slice(s.cue+1).reduce((a,b)=>a+b.seconds*1000,0)
   assert(!tick(s,change-1));t=change;assert(tick(s,t))
   assert.equal(tv().cue.lead,intro.lead)
   assert(tv().cue.answer.includes('мой секрет'))
   assert.equal(view(s,'p0',t).cue.answer,tv().cue.answer)
   next()
  }
  assert(tv().cue.closing);next()
  assert.equal(tv().stage,'final')
  go('tv','replay');assert.deepEqual(tv().cue,first)
  while(s.stage==='air')next()
  go('tv','again');assert(!s.script&&!s.address)
 }
 assert.equal(new Set(seen.slice(0,72)).size,72)
}
const m=practice('Я',0,'odd')
let v=m.command('jump',5)
assert.equal(v.stage,'compose')
v=m.command('send','не доели суп')
v=m.command('skip')
assert.equal(v.stage,'air')
let found=false
for(let n=0;n<12&&v.stage==='air';n++){
 if(v.cue.answer?.includes('не доели суп'))found=true
 v=m.command('skip')
}
assert(found);assert.equal(v.stage,'final')
assert.equal(m.command('replay').stage,'air')
console.log('72 pairs, 270 rounds, private prompts, reveal, points, joint broadcast and replay OK')

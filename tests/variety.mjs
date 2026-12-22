import {create,act,tick,sampler} from '../lib/game.js'
import {practice} from '../lib/practice.js'
import * as p from '../lib/prompts.js'
import {lines} from '../lib/lines.js'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'

const voice=k=>assert(statSync('public/voice/'+k+'.mp3').size>1000,k)
for(const name of Object.keys(lines))voice(name)
const sets={joke:p.jokes,dub:p.dubbing,draw:p.sketches,quiz:p.quiz,puzzle:p.puzzles,advice:p.advice,meme:p.memeTasks,chain:p.relayTasks,court:p.charges}
let count=0
for(const [kind,items] of Object.entries(sets)){
 const text=items.map(x=>!Array.isArray(x)?x:x[kind==='dub'?1:0])
 assert.equal(new Set(text).size,items.length)
 items.forEach((v,i)=>{
  voice('n'+kind+i)
  if(['quiz','puzzle'].includes(kind)){
   assert.equal(v.length,6);assert.equal(new Set(v.slice(1,5)).size,4)
  }
 })
 count+=items.length
}
assert.equal(count,240)
for(const id of p.photos)assert(statSync('public/photos/'+id+'.jpg').size>4000)
assert.equal(new Set(p.photos).size,60)
for(const [tag,items] of Object.entries({...sets,photos:p.photos})){
 let room={},seq=[]
 while(seq.length<items.length*3){
  room=JSON.parse(JSON.stringify(room))
  const next=sampler(room)
  const batch=Array.from({length:7},()=>next(tag,items))
  assert.equal(new Set(batch).size,7)
  seq.push(...batch)
 }
 for(let i=0;i<3;i++)assert.equal(new Set(seq.slice(i*items.length,(i+1)*items.length)).size,items.length)
}
const room=create('CODE','tv')
const run=(action,arg={})=>act(room,{action,key:'tv',turn:room.turn,...arg},100)
for(let i=0;i<5;i++)run('join',{key:'p'+i,icon:i,name:'Друг '+i})
run('length',{length:21});run('mode',{mode:'fun'})
const photos=[],jokes=[]
while(photos.length<60){
 run('start')
 for(const r of room.deck){
  if(r.photo)photos.push(r.photo)
  if(r.kind==='joke')jokes.push(r.voice)
  if(r.comment)voice(r.comment)
 }
 while(room.stage!=='final')tick(room,room.due+1)
 run('again')
}
assert.equal(new Set(photos.slice(0,60)).size,60)
assert.equal(new Set(jokes.slice(0,60)).size,60)
const app=practice()
for(const [i,kind] of app.kinds.entries()){
 let v=app.command('jump',i)
 if(v.finale||['artist','portrait'].includes(kind))continue
 for(let j=0;j<20;j++){
  const prev=v
  v=app.command('refresh','prompt')
  assert.notEqual(prev.question,v.question)
  assert.equal(v.kind,kind)
  assert.equal(v.idx,i);if(kind!=='odd')voice(v.voice)
  if(v.photo){
    const changed=app.command('refresh','photo')
    assert.notEqual(changed.photo,v.photo)
    assert.equal(changed.question,v.question)
    v=changed
  }
 }
 app.command('skip')
}
console.log('240 prompts, clips, 60 photos, room rematches, practice refresh OK')

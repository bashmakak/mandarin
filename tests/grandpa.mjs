import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createDirector,takes} from '../lib/grandpa.js'
import {lines,santaLines} from '../lib/lines.js'
import {publicLines} from '../lib/narration.js'
import {create,act,view,tick} from '../lib/game.js'
const pack=readFileSync('public/cues/grandpa.bin')
for(const [i,[start,end]] of takes.entries()){
 assert.equal(start,i?takes[i-1][1]:0)
 assert(end-start>10000&&end<=pack.length)
 assert.equal(pack.subarray(start,start+3).toString(),'ID3')
}
assert.equal(takes.at(-1)[1],pack.length)
assert(!lines.nhost2&&!santaLines.nhost2)
const director=createDirector(),played=[]
for(let idx=0;idx<14;idx++){
 for(const stage of ['task','vote','show']){
  const s={code:'ABCD',stage,idx,kind:['meme','odd','draw','quiz'][idx%4],opts:idx%4===3?[1]:null}
  const cue=director(s)
  if(cue!=null)played.push(cue)
  assert.equal(director({...s}),null)
 }
}
assert.equal(played.length,new Set(played).size)
assert.equal(director({code:'ABCD',stage:'task',idx:0}),0)
const round={screen:true,arena:{format:'stand'},pool:[{data:'ответ',num:0,author:'x'}]}
assert.deepEqual(publicLines({...round,stage:'perform'}),[{text:'ответ',num:0}])
for(const stage of ['vote','show','reveal'])assert.deepEqual(publicLines({...round,stage}),[])
for(let size=7;size<=12;size++){
 let time=10
 const s=create('BOTS','tv'),play=(key,action,args={})=>act(s,{key,action,turn:s.turn,...args},++time)
 const keys=Array.from({length:size},(_,n)=>'p'+n)
 keys.forEach((key,icon)=>play(key,'join',{icon,name:key}))
 play('tv','level',{level:{title:'Тест',rounds:['joke','dub','advice'].map(kind=>({kind,text:'Ответь'}))}})
 play('tv','start')
 for(let idx=0;idx<3;idx++){
  if(s.stage==='bet')tick(s,time=s.due)
  keys.forEach(key=>play(key,'send',{value:'реплика '+key}))
  tick(s,time=s.due)
  const start=time
  assert.equal(s.stage,'vote')
  for(const key of keys){
   const u=view(s,key,time)
   assert(u.eligible&&u.pool.every(a=>a.author===undefined))
   play(key,'send',{value:u.pool.find(a=>!a.mine).num})
  }
  assert(s.due>=start+12000)
  tick(s,time=s.due)
  assert.equal(s.stage,'show')
  const result=view(s,'tv',time)
  assert.equal(result.pool.length,size)
  assert.equal(result.pool.reduce((n,a)=>n+a.votes,0),size)
  assert(result.pool.every(a=>a.author))
  tick(s,time=s.due)
 }
}
console.log('Short voice once per game, anonymous single ballot for 7–12 and full results OK')

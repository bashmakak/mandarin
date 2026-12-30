import test from 'node:test'
import assert from 'node:assert/strict'
import {jokes,advice} from '../lib/prompts.js'
import {replies} from '../lib/bot-lines.js'
import {facts,hidden,original,again,callbacks} from '../lib/twist-bank.js'
import {botTwist,twistRound} from '../lib/twists.js'
import {create,view,act,tick,sampler,startRound} from '../lib/game.js'
test('Thirty new cards have valid, matched practice answers; existing indices retained',()=>{
 assert.equal(jokes.length,70);assert.equal(advice.length,25)
 for(const [kind,bank] of Object.entries({joke:jokes,advice})){
  assert.equal(new Set(bank).size,bank.length)
  for(const [i,prompt] of bank.entries()){
   assert(prompt.length<=150)
   const lines=replies[kind][i]
   assert.equal(new Set(lines).size,4)
   assert(lines.every(line=>line.trim()&&line.length<=96))
  }
 }
 for(const s of hidden){
  assert(s[0].length<=150&&s[1].length<=150)
  assert.equal(s[2].split('|').length,4)
  assert(s[2].split('|').every(x=>x.length<=84))
 }
 assert.equal(callbacks.length,again.length)
 for(const question of original)assert(botTwist({}, {kind:'switcheroo'}, {question,stage:'task'},0,()=>null).length<=52)
 const newFacts=facts.slice(21)
 assert.equal(newFacts.length,3)
 for(const f of newFacts){
  assert.equal(f.decoys.length,4)
  assert.equal(new Set([f.a,...f.decoys]).size,5)
  assert([f.a,...f.decoys].every(a=>a.length<=42))
  assert(f.url.startsWith('https://'))
 }
 for(const [kind,bank] of Object.entries({joke:jokes,advice,hidden,original,again,facts})){
  const s={},next=sampler(s)
  assert.equal(new Set(Array.from({length:bank.length},()=>next(kind,bank))).size,bank.length)
 }
 for(const [kind,bank] of Object.entries({hidden,switcheroo:original,echo:again,bluff:facts})){
  for(let i=21;i<bank.length;i++){
   const r=twistRound(kind,()=>i,'Маша')
   assert.equal(r.index,i)
   assert(r.text)
   if(kind==='hidden')assert(r.secret&&!r.secret.includes('@'))
  }
 }
})
test('Five-player online game engine reaches the end with each new special card',()=>{
 for(const [kind,bank] of Object.entries({hidden,switcheroo:original,echo:again,bluff:facts})){
  for(let i=21;i<bank.length;i++){
   const s=create('PARTY','tv'),keys=Array.from({length:5},(_,i)=>'phone'+i)
   let now=100
   const send=(key,action,data={})=>act(s,{key,action,turn:s.turn,...data},++now)
   keys.forEach((key,icon)=>send(key,'join',{icon,name:'Гость '+icon}))
   send('tv','configure',{mode:'mix',length:1,kinds:[kind]})
   send('tv','start',{mixStart:true})
   // Force the selected new card exactly; start fresh so each actual
   // generated card, including the hidden pair, is exercised.
   // The deck is normally selected randomly; reroll only the test room.
   if(s.deck[0].index!==i){
    const deck=twistRound(kind,()=>i,'Гость 0')
    // startRound resets phase and private fields for this selected card.
    s.deck[0]=deck
    startRound(s,now)
   }
   for(let j=0;s.stage!=='final';j++){
    assert(j<20)
    const v=view(s,'tv',now)
    if(s.stage==='task'&&kind==='hidden')assert(!JSON.stringify(v).includes(s.deck[0].secret))
    for(let n=0;n<keys.length;n++){
     const p=view(s,keys[n],now)
     if(!p.eligible||p.sent)continue
     const val=p.stage==='vote'?p.pool.find(x=>!x.mine)?.num:
      p.stage==='rewrite'?'Что случилось у друга '+n+'?':
      p.stage==='seed'?'Странная реплика '+n:
      kind==='bluff'?'Вымысел '+n:'Ответ '+n
     if(val!==undefined)send(keys[n],'send',{value:val})
    }
    now=s.due+1;tick(s,now)
   }
   assert(s.players.every(p=>Number.isFinite(p.points)))
  }
 }
})

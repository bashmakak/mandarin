import test from 'node:test'
import assert from 'node:assert/strict'
import {practice} from '../lib/practice.js'
import {mixAudio} from '../app/mix-audio.js'

test('menu, jump, refresh and skip use the planned quiz without marking future questions seen',()=>{
 let saved
 const storage={getItem:()=>null,setItem:(_,v)=>{saved=JSON.parse(v)}}
 const game=practice('Ира',3,'mix',null,storage,true,{length:7,kinds:['quiz']})
 const preview=game.state().voiceQueue
 assert.equal(preview.length,3)
 assert.equal(saved,undefined)
 let s=game.command('jump',0)
 assert.equal(s.question,preview[0])
 assert.equal(saved.quiz.length,1)
 s=game.command('speechReady',s.turn)
 s=game.command('refresh','prompt')
 assert.equal(s.question,s.voiceQueue[0])
 assert.notEqual(s.question,preview[0])
 const next=s.voiceQueue[1]
 for(let i=0;s.idx===0&&i<10;i++)s=game.command(s.speechPending?'speechReady':'skip',s.turn)
 assert.equal(s.question,next)
 assert.equal(game.command('jump',4).idx,4)
})
test('remote clips are sliced and decoded once, missing phrases stay local',async()=>{
 const urls=[],fallback=[]
 const audio=mixAudio(async()=>null,async url=>{
  urls.push(url)
  return {ok:true,json:async()=>[['A',0,0,2],['B',0,2,4]],arrayBuffer:async()=>new Uint8Array([1,2,3,4]).buffer}
 })
 const c={decodeAudioData:async bytes=>Array.from(new Uint8Array(bytes))}
 audio.prime(c,['A','B','Имя'],text=>fallback.push(text))
 const b=await audio.get(c,'B')
 assert.deepEqual(b,[3,4])
 assert.equal(b,await audio.get(c,'B'))
 assert.deepEqual(await audio.get(c,'A'),[1,2])
 await new Promise(resolve=>setTimeout(resolve,0))
 assert.deepEqual(fallback,['Имя'])
 assert.equal(urls.length,2)
 assert.ok(urls.every(url=>/\/(index.json|0.bin)$/.test(url)))
})
test('local Qwen recording works offline, failed pack retries and stale fallback cancels',async()=>{
 let attempts=0
 const audio=mixAudio(async text=>text==='saved'?{arrayBuffer:async()=>42}:null,async url=>{
  if(url.endsWith('index.json'))return {ok:true,json:async()=>[['A',1,0,1]]}
  return {ok:++attempts>1,arrayBuffer:async()=>[5]}
 })
 const c={decodeAudioData:async b=>b}
 assert.equal(await audio.get(c,'saved'),42)
 assert.equal(await audio.get(c,'A'),null)
 assert.deepEqual(await audio.get(c,'A'),[5])
 let count=0
 const cancel=audio.prime(c,['no'],()=>count++)
 cancel()
 await new Promise(resolve=>setTimeout(resolve,0))
 assert.equal(count,0)
})
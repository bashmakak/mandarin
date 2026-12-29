import test from 'node:test'
import assert from 'node:assert/strict'
import {winnerLine} from '../app/winner-voice.js'
const round={code:'TEST',turn:'a',stage:'show',screen:true,kind:'advice',pool:[{data:'Не этот ответ',num:0,votes:1,author:'secret'},{data:'  Этот ответ! ',num:1,votes:3,author:'secret2'}]}
test('only the unique voted winner is spoken on the public result screen',()=>{
 assert.deepEqual(winnerLine(round),{text:'Этот ответ!',num:1})
 for(const kind of ['joke','advice','dub','meme'])assert.deepEqual(winnerLine({...round,kind}),{text:'Этот ответ!',num:1})
 assert.equal(winnerLine({...round,screen:false}),null)
 assert.ok(winnerLine({...round,screen:false,practice:true}))
 for(const stage of ['task','vote','perform','reveal','standings','final'])assert.equal(winnerLine({...round,stage}),null)
 for(const kind of ['quiz','puzzle','odd','artist','draw','portrait','chain','battle','address'])assert.equal(winnerLine({...round,kind}),null)
 for(const fields of [{film:true},{paused:true},{opts:['a','b']},{speed:5},{turn:''}])assert.equal(winnerLine({...round,...fields}),null)
})
test('no text is selected when votes are tied, absent, solo or non-text',()=>{
 for(const pool of [
  [{data:'x',votes:2},{data:'y',votes:2}],
  [{data:'x',votes:0},{data:'y',votes:0}],
  [{data:'x',votes:1}],
  [{data:[1,2],votes:3},{data:'y',votes:1}],
  [{data:'data:image/jpeg;base64,abc',votes:3},{data:'y',votes:1}]
 ])assert.equal(winnerLine({...round,pool}),null)
})

import {createWinnerVoice} from '../app/winner-voice.js'
test('only natural completion of a live winning line signals the next turn',async()=>{
 const buffer={duration:1,sampleRate:22050,getChannelData:()=>new Float32Array(1)}
 const engine=createWinnerVoice(()=>({warm(){},dispose(){},prepare:()=>buffer}))
 const noop=()=>{}
 for(const mode of ['play','stop','failed']){
  let live=true
  const c={currentTime:0,state:mode==='failed'?'suspended':'running',createBufferSource:()=>({
   connect:noop,playbackRate:{},start(){queueMicrotask(()=>{live=mode!=='stop';this.onended()})}
  })}
  const result=await engine.read(winnerLine(round),{...round,turn:mode,due:16000,server:0},
   {unlock:noop,live:()=>live,context:()=>c,paused:()=>false,mark:noop,duck:noop,last:{},mouth:{}})
  assert.equal(result,mode==='play'?'winner-ended':undefined)
 }
})

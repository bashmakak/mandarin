import test from 'node:test'
import assert from 'node:assert/strict'
import {createWinnerVoice,publicCandidates,winnerLine} from '../app/winner-voice.js'
const round={code:'TEST',idx:1,turn:'a',stage:'vote',screen:true,kind:'advice',pool:[{data:'Первый',num:0,author:'secret'},{data:'Последняя фраза',num:2,author:'secret2'},{data:'Третья строчка',num:1,author:'secret3'}]}
test('prime only the public text in eligible vote and reveal stages',()=>{
 assert.deepEqual(publicCandidates(round),['Первый','Третья строчка','Последняя фраза'])
 assert.deepEqual(publicCandidates({...round,stage:'reveal',pool:[{data:'Первый',votes:1},{data:'Последняя фраза',votes:2}]}),['Последняя фраза','Первый'])
 for(const stage of ['task','show','perform','standings','final'])assert.deepEqual(publicCandidates({...round,stage}),[])
 for(const fields of [{screen:false},{paused:true},{speed:5},{kind:'odd'},{kind:'artist'},{kind:'draw'},{kind:'quiz'},{film:true},{opts:['a','b']}])assert.deepEqual(publicCandidates({...round,...fields}),[])
 assert.deepEqual(publicCandidates({...round,pool:[{data:'data:image/jpeg;base64,abc'},{data:['image']},{data:'Первый'},{data:'Первый'}]}),['Первый'])
 assert.equal(winnerLine({...round,stage:'vote'}),null)
 assert.equal(winnerLine({...round,stage:'show',pool:[{data:'Первый',votes:2},{data:'Другой',votes:2}]}),null)
})
test('only one background candidate; a result or question clears queued work and gets immediate priority',async()=>{
 const jobs=[],pending=new Map(),c={}
 const fake={warm(){},dispose(){},prepare(text){jobs.push(text);return new Promise(resolve=>pending.set(text,resolve))}}
 const voice=createWinnerVoice((context,ded)=>{assert.equal(context,c);assert.equal(ded,true);return fake})
 voice.prime(round,c)
 voice.prime(round,c)
 assert.deepEqual(jobs,['Первый'])
 const winner=voice.prepare(c,'Последняя фраза')
 assert.deepEqual(jobs,['Первый','Последняя фраза'])
 pending.get('Первый')('primed')
 for(let i=0;i<5;i++)await Promise.resolve()
 assert.deepEqual(jobs,['Первый','Последняя фраза'])
 pending.get('Последняя фраза')('actual')
 assert.equal(await winner,'actual')
 assert.deepEqual(jobs,['Первый','Последняя фраза'])
 voice.prime({...round,turn:'b',idx:2},c)
 assert.deepEqual(jobs,['Первый','Последняя фраза','Первый'])
 voice.cancelPrime()
 pending.get('Первый')('primed')
 for(let i=0;i<5;i++)await Promise.resolve()
 assert.deepEqual(jobs,['Первый','Последняя фраза','Первый'])
 voice.dispose()
})

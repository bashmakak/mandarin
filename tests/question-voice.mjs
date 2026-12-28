import test from 'node:test'
import assert from 'node:assert/strict'
import {questionPhrase,editorPhrase,questionCue,wavFromBuffer,unpackAudio} from '../app/question-voice.js'
import {parseLevelFile} from '../lib/level-editor.js'
import {cues} from '../lib/cues.js'
test('Only public, current-round question is spoken, never secret tasks or answers',()=>{
 const s={screen:true,turn:'1',stage:'task',kind:'joke',question:'  Два   мандарина?  '}
 assert.equal(questionPhrase(s),'Два мандарина?')
 for(const v of [{screen:false},{stage:'show'},{kind:'odd'},{kind:'artist'},{film:true},{paused:true},{speed:4}])assert.equal(questionPhrase({...s,...v}),'')
 assert.equal(editorPhrase({kind:'joke',text:'@, что случилось?'}),'')
 assert.equal(editorPhrase({kind:'artist',text:'Секрет'}),'')
 const key=Object.keys(cues)[0]
 assert.equal(cues[questionCue(cues[key][3])][3],cues[key][3])
})
test('Legacy and recovered v3 recordings use bounded PCM, with checks against changed text',async()=>{
 const pcm=Float32Array.from({length:22050},(_,i)=>Math.sin(i*.05)*.5)
 const blob=wavFromBuffer({duration:1,numberOfChannels:1,sampleRate:22050,getChannelData:()=>pcm})
 const wav=Buffer.from(await blob.arrayBuffer()).toString('base64')
 const rounds=[{kind:'joke',text:'Два мандарина?'}]
 assert.equal(unpackAudio(rounds,[{index:0,text:rounds[0].text,wav}]).length,1)
 assert.equal(unpackAudio(rounds,[{index:0,text:'Другая фраза',wav}]).length,0)
 assert.equal(unpackAudio(rounds,[{index:0,wav:'garbage'}]).length,0)
 assert.equal(unpackAudio(rounds,[{index:0,wav}]).length,1)
 assert.deepEqual(parseLevelFile(JSON.stringify({version:3,format:'mandarin-level',level:{title:'Тест',rounds},ded3:[{index:0,wav}]})).level.rounds,rounds)
})

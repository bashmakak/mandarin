import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import vm from 'node:vm'
import index from '../media.json' with {type:'json'}
import {clips} from '../lib/frost-clips.js'
import {opening,instructions,playLine} from '../app/frost.js'

const asset=path=>file(new URL('../public/frost/'+path,import.meta.url))
for(const phrase of [opening,instructions,'С Новым годом, дорогие друзья! Ваш Дед Мороз.'])assert(Object.hasOwn(clips,phrase))
for(const i of Object.values(clips))assert(index['frost/'+i+'.mp3'][0]>3000)
const results=[]
const run=path=>vm.runInContext(asset(path).toString(),ctx,{filename:path})
const ctx=vm.createContext({
 crypto,AbortSignal,WebAssembly,TextDecoder,TextEncoder,URL,Blob,Response,DecompressionStream,performance,setTimeout,clearTimeout,
 fetch:async u=>{
  if(u.startsWith('blob:'))return fetch(u)
  const name=u.split('/').pop()
  if(name.endsWith('.wasm'))return new Response(new Response(asset(name+'.bin')).body.pipeThrough(new DecompressionStream('gzip')))
  return new Response(asset(name))
 },
 location:{href:'https://example.invalid/frost/speaker.js',pathname:'/frost/speaker.js'},
 navigator:{hardwareConcurrency:1},importScripts:(...args)=>args.forEach(run),postMessage:r=>results.push(r)
})
ctx.self=ctx
run('speaker.js')
for(const [id,text] of ['дотащил меня до дома вместе с ёлкой.','У меня в руках два мандарина!'].entries())ctx.onmessage({data:{id,text}})
await vm.runInContext('queue',ctx)
assert.equal(results.length,2)
for(const [n,{id,pcm}] of results.entries()){
 assert.equal(n,id)
 assert(pcm.length>22050&&pcm.some(x=>Math.abs(x)>.3)&&pcm.every(Number.isFinite))
 const c={currentTime:0,createBufferSource:()=>({connect(){},start(){},playbackRate:{}})}
 const buffer={duration:pcm.length/22050,sampleRate:22050,getChannelData:()=>pcm}
 const mouth={}
 const src=playLine(c,buffer,4,1,'santa',mouth,()=>{})
 assert(buffer.duration/src.playbackRate.value<=4.001)
 assert.equal(mouth.current.progress(),0)
 c.currentTime=buffer.duration/(2*src.playbackRate.value)
 assert(Math.abs(mouth.current.progress()-.5)<.00001)
 c.currentTime=0
 let peak=0
 for(;c.currentTime<5;c.currentTime+=.02)peak=Math.max(peak,mouth.current())
 assert.equal(mouth.current.progress(),1)
 assert(peak>.4&&mouth.current()===0)
}
console.log(Object.keys(clips).length+' recordings, local Russian speech, timing and jaw movement OK')

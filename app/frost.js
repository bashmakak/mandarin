import {clip} from './audio.js'
import {clips} from '../lib/frost-clips.js'

export const opening='Так, тихо. Мы уже в эфире? А, ну да.'
export const instructions='У каждого на телефоне начало фразы. Допишите его. Я зачитаю всё, что вы там насочиняли.'

// One local voice per TV, kept warm for replay. Never store players' phrases on disk.
export function createFrost(context,ded=false){
 const memory=new Map(),pending=new Map()
 let worker,broken=false,counter=0,retryAt=0
 function shut(){
  broken=true
  retryAt=Date.now()+2500
  worker?.terminate()
  worker=null
  for(const resolve of pending.values())resolve(null)
  pending.clear()
 }
 function warm(){
  if(ded&&broken&&Date.now()>=retryAt)broken=false
  if(worker||broken)return
  try{
   worker=new Worker(ded?'./public/frost/ded329.js?v=1':'./public/frost/speaker.js?v=3')
   worker.onerror=shut
   worker.onmessageerror=shut
   worker.onmessage=({data})=>{
    if(data.failed)return shut()
    pending.get(data.id)?.(data.pcm)
    pending.delete(data.id)
   }
  }catch{shut()}
 }
 async function make(text){
  if(!ded&&Object.prototype.hasOwnProperty.call(clips,text)){
   try{
    return await context.decodeAudioData(await clip('frost/'+clips[text]))
   }catch{/* Synthesize the line when the clip is missing. */}
  }
  warm()
  if(!worker)return null
  const phrase=text.replace(/[^\p{L}\p{M}\p{N}\s.,!?:—-]/gu,' ').replace(/([.?!,])\1+/g,'$1').trim()
  if(!/[\p{L}\p{N}]/u.test(phrase))return null
  const id=++counter
  const pcm=await new Promise(resolve=>{
   pending.set(id,resolve)
   worker.postMessage({id,text:phrase})
  })
  if(!pcm?.length)return null
  const buffer=context.createBuffer(1,pcm.length,22050)
  buffer.copyToChannel(pcm,0)
  return buffer
 }
 function prepare(text){
  if(!text)return
  if(!memory.has(text)){
   if(memory.size>=28)memory.delete(memory.keys().next().value)
   const result=make(text).catch(()=>null)
   memory.set(text,result)
   result.then(buffer=>{if(!buffer&&memory.get(text)===result)memory.delete(text)})
  }
  return memory.get(text)
 }
 return {warm,prepare,dispose(){shut();memory.clear()}}
}

export function playLine(c,buffer,seconds,pace,actor,mouth,ended){
 const pcm=buffer.getChannelData(0)
 const source=c.createBufferSource()
 const start=c.currentTime
 const rate=Math.min(1.42*pace,Math.max(pace*(actor==='santa'?.87:.95),buffer.duration/Math.max(.5,seconds)))
 source.buffer=buffer
 source.playbackRate.value=rate
 source.connect(c.destination)
 mouth.current=()=>{
  const i=Math.floor((c.currentTime-start)*rate*buffer.sampleRate)
  let sum=0
  for(let j=i;j<i+600;j+=4)sum+=Math.abs(pcm[j]||0)
  return Math.min(1,sum/11)
 }
 // Share the playback clock with the quiz indicator. This also follows audio suspension.
 mouth.current.progress=()=>Math.min(1,Math.max(0,(c.currentTime-start)*rate/buffer.duration))
 source.onended=ended
 source.start()
 return source
}

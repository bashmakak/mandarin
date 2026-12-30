// Use exactly the editor's pinned engine, seed, reference audio and pauses.
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import all from './mix-phrases.mjs'
const phrases=all.filter((_,i)=>i%12===Number(process.env.SHARD))
import {availableParallelism} from 'node:os'
import {fork} from 'node:child_process'
const dir=new URL('../public/ded3/',import.meta.url)
const cache='.qwen-cache/'
const output='mix-voice/'
const id=t=>createHash('sha256').update(t).digest('hex')
const [lane,n]=process.argv.slice(2).map(Number)
if(!n){
 await mkdir(cache,{recursive:true})
 await mkdir(output,{recursive:true})
 const count=Math.min(4,availableParallelism())
 const raw=await readFile(new URL('worker.js',dir),'utf8')
 const repo=raw.match(/const repo='([^']+)'/)[1]+raw.match(/const revision='([^']+)'/)[1]+'/'
 const parts=JSON.parse(await readFile(new URL('manifest.json',dir),'utf8')).parts
 await Promise.all(Array.from({length:3},async()=>{
  while(parts.length){
   const {file,bytes}=parts.shift()
   const url=repo+file
   for(let i=0;;i++){
    try{
     const res=await fetch(url,{signal:AbortSignal.timeout(90000)})
     if(!res.ok)throw Error('HTTP '+res.status)
     const data=new Uint8Array(await res.arrayBuffer())
     if(data.length!==bytes)throw Error('part length')
     await writeFile(cache+id(url),data)
     break
    }catch(err){
     if(i>=3)throw err
     await new Promise(done=>setTimeout(done,(i+1)*4000))
    }
   }
  }
 }))
 console.log('Model downloaded',phrases.length)
 await Promise.all(Array.from({length:count},(_,i)=>new Promise((resolve,reject)=>{
  const child=fork(new URL(import.meta.url),[String(i),String(count)])
  child.once('exit',code=>code?reject(Error('Lane '+i+' exited '+code)):resolve())
 })))
}else{
 globalThis.self=globalThis
 const get=globalThis.fetch
 globalThis.fetch=async (url,opts)=>{
  const s=String(url)
  if(s==='./manifest.json'||s==='./ref.pcm')return new Response(await readFile(new URL(s,dir)))
  if(!s.startsWith('https://huggingface.co/'))throw Error('Unexpected asset')
  const path=cache+id(s)
  if(existsSync(path))return new Response(await readFile(path))
  for(let i=0;i<4;i++){
   try{
    const r=await get(s,opts)
    if(!r.ok)throw Error('HTTP '+r.status)
    const b=await r.arrayBuffer()
    await writeFile(path+'.'+lane,new Uint8Array(b))
    await rename(path+'.'+lane,path)
    return new Response(b)
   }catch(e){if(i===3)throw e;await new Promise(done=>setTimeout(done,2000*(i+1)))}
  }
 }
 globalThis.onmessage=null
 let audio,reason
 globalThis.postMessage=d=>{if(d.output)audio=d.output;if(d.failed)reason=d.reason}
 await import('../public/ded3/worker.js')
 for(let i=lane;i<phrases.length;i+=n){
  const text=phrases[i],file=output+id(text)+'.mp3'
  if(existsSync(file))continue
  audio=null;reason=null
  await globalThis.onmessage({data:{text}})
  if(!audio){
   if(reason==='long'||reason==='silent'){console.warn('Skip',i,reason);continue}
   throw Error('Qwen: '+reason)
  }
  const mp3=execFileSync('ffmpeg',['-loglevel','error','-f','wav','-i','pipe:0','-codec:a','libmp3lame','-b:a','64k','-f','mp3','pipe:1'],{input:new Uint8Array(audio)})
  if(mp3.length<1200)throw Error('Short output')
  await writeFile(file,mp3)
  console.log(i,mp3.length)
 }
}
import {chooseBuild,loadParts,fetchOk} from './loader.js'
import init,{Runtime,wav} from './base.js'
import {shortPauses} from './pace.js'

const repo='https://huggingface.co/fusorlabs/qwen3-tts-12hz-0.6b-base-web/resolve/'
const revision='5b70db4fa8c56549063892c301a2d8131e7b5d07'
let rt,reference
const bytes=async url=>(await fetchOk(url)).arrayBuffer()
async function boot(){
 const build=chooseBuild(1).name
 const digest=build.endsWith('relaxed')?'4ab8187d45ff96fb3e1284692a0faa0a9380fdaab9bdc63e6de1a45649a93ab5':'3d3bbeb0d01adedf42cbaa008e885119f7c6d7eb2f140234a81229035c51014c'
 const [raw,ref,code]=await Promise.all([
  fetchOk('./manifest.json').then(r=>r.text()),bytes('./ref.pcm'),
  bytes('https://huggingface.co/spaces/fusorlabs/qwen3-tts-wasm/resolve/b3f37b4c4f85f2fb21dd67f6ac102592703f57ed/engine/dist/'+build+'/qwen3_tts_runtime_bg.wasm')])
 const sha=await crypto.subtle.digest('SHA-256',code)
 if(Array.from(new Uint8Array(sha),b=>b.toString(16).padStart(2,'0')).join('')!==digest)throw Error('engine version')
 await init({module_or_path:code})
 rt=new Runtime(raw)
 reference=Float32Array.from(new Int16Array(ref),v=>v/32768)
 let last=-1
 await loadParts({runtime:rt,manifest:JSON.parse(raw),baseUrl:repo+revision+'/',cacheName:'mandarin-ded3-q7',
  onProgress:({done,total})=>{const n=Math.floor(done*100/total);if(last!==n)postMessage({progress:last=n})}})
}
function render(text){
 rt.start(JSON.stringify({language:'russian',text,reference_text:'Вы заказывали Деда Мороза на час. А почему тогда мне постелили?',seed:445,max_frames:300}),reference)
 const parts=[]
 let length=0
 while(true){
  const state=JSON.parse(rt.step())
  const data=rt.speech()
  if(data.length){parts.push(data);length+=data.length}
  if(state.frames>=300)throw Error('long')
  if(state.done)break
  if(state.frames%6===0)postMessage({seconds:Math.floor(state.frames*.08)})
 }
 const audio=new Float32Array(length)
 let i=0
 for(const part of parts){audio.set(part,i);i+=part.length}
 return wav(shortPauses(audio))
}
onmessage=async({data})=>{
 try{
  if(!rt)await boot()
  postMessage({seconds:0})
  const output=render(data.text)
  postMessage({output},[output.buffer])
 }catch(e){postMessage({failed:true,reason:String(e).slice(0,130)})}
}

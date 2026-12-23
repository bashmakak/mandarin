/* Dedicated local synthesis worker. Only static model assets are requested. */
importScripts('ort.wasm.min.js','piper_phonemize.js')
const files={
 'ort-wasm-simd.wasm.bin':['onnxruntime-web@1.17.3/dist/ort-wasm-simd.wasm','6783fcd6647ce1b426a527c31412a9c40894552faa609e9c931b3239a3438071'],
 'piper_phonemize.wasm.bin':['@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm','b777cd107a91d2bcc6a1ea46f2c26a662a7407394fe84589198aeaa83dd7a9d6']
}
const base='https://xvebsksgsxgiydtpxqtv.supabase.co/storage/v1/object/public/mandarin-media/frost/'
async function load(path) {
 if(Object.prototype.hasOwnProperty.call(files,path)){
  const [name,hash]=files[path]
  for(const registry of ['https://cdn.jsdelivr.net/npm/','https://unpkg.com/']){
   try{
    const r=await fetch(registry+name,{signal:AbortSignal.timeout?.(15000)})
    if(!r.ok)continue
    const bytes=await r.arrayBuffer()
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===hash)return bytes
   }catch{}
  }
  throw Error('voice module unavailable')
 }
 let response
 for(let attempt=0;attempt<2;attempt++){
  try{response=await fetch(base+path,{signal:AbortSignal.timeout?.(35000)})
   if(response.ok)break
  }catch{if(attempt)throw Error(path)}
 }
 if(!response.ok)throw Error(path)
 if(path.startsWith('model'))return response.arrayBuffer()
 return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
let ids
async function init(){
 const [first,second,wasm,phone,data]=await Promise.all(['model00.bin','model01.bin','ort-wasm-simd.wasm.bin','piper_phonemize.wasm.bin','piper_phonemize.data.bin'].map(load))
 const model=new Uint8Array(first.byteLength+second.byteLength)
 model.set(new Uint8Array(first))
 model.set(new Uint8Array(second),first.byteLength)
 const link=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}))
 ort.env.wasm.numThreads=1
 ort.env.wasm.wasmPaths={'ort-wasm-simd.wasm':link}
 try{
  const [session,ph]=await Promise.all([
   ort.InferenceSession.create(model,{executionProviders:['wasm']}),
   createPiperPhonemize({print:s=>{ids=JSON.parse(s).phoneme_ids},printErr:()=>{},wasmBinary:new Uint8Array(phone),getPreloadedPackage:()=>data})
  ])
  return {session,ph}
 }finally{URL.revokeObjectURL(link)}
}
async function render({session,ph},text){
 ids=null
 ph.callMain(['-l','ru','--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data','--output_type','ids'])
 if(!ids?.length||ids.length>600)throw Error('phrase')
 const {output}=await session.run({
  input:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),
  input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),
  scales:new ort.Tensor('float32',Float32Array.of(.46,.95,.29),[3])
 })
 const pcm=output.data
 let peak=0
 for(const x of pcm)peak=Math.max(peak,Math.abs(x))
 if(!(peak>0))throw Error('silence')
 for(let i=0;i<pcm.length;i++)pcm[i]=Math.tanh(pcm[i]*1.55/peak)
 return pcm
}
const ready=init().catch(()=>{postMessage({failed:true});return null})
let queue=Promise.resolve()
onmessage=({data:{id,text}})=>{
 queue=queue.then(async()=>{
  const engine=await ready
  if(!engine)return
  const pcm=await render(engine,text)
  postMessage({id,pcm},[pcm.buffer])
 }).catch(()=>postMessage({id}))
}

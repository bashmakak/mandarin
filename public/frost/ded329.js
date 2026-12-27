importScripts('ort.wasm.min.js','piper_phonemize.js')
const report={bytes:17062524,sha:'928eac490a6945313319ee8324a4ab548e0974d9446c8d57f6c4ac7944215734'}
async function weights(){
 const url=new URL('ded329/voice.onnx',self.location.href).href
 let cache
 try{
  cache=await caches.open('mandarin-ded329-v1')
  const hit=await cache.match(url)
  if(hit){const buf=await hit.arrayBuffer();if(await valid(buf))return new Uint8Array(buf);await cache.delete(url)}
 }catch{}
 const model=new Uint8Array(report.bytes)
 let next=0
 async function part(){
  while(next<24){
   const i=next++,start=i*737280
   for(let j=0;j<2;j++){
    try{
     const r=await fetch('ded329/'+i+'.bin',{cache:j?'reload':'default',signal:AbortSignal.timeout?.(22000)})
     if(!r.ok)throw Error('part')
     const bytes=new Uint8Array(await r.arrayBuffer())
     if(bytes.length!==Math.min(737280,report.bytes-start))throw Error('length')
     model.set(bytes,start);break
    }catch(e){if(j)throw e}
   }
  }
 }
 await Promise.all(Array.from({length:5},part))
 if(!await valid(model))throw Error('checksum')
 try{await cache?.put(url,new Response(model))}catch{}
 return model
}
async function valid(model){
 if(model.byteLength!==report.bytes)return false
 const sum=await crypto.subtle.digest('SHA-256',model)
 return Array.from(new Uint8Array(sum),n=>n.toString(16).padStart(2,'0')).join('')===report.sha
}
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
  throw Error('Не загрузился '+path)
 }
 for(const url of [base+path,'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data','https://unpkg.com/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data']){
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout?.(21000)})
 if(!r.ok)continue
 let b=await r.arrayBuffer()
 if(new Uint8Array(b)[0]===31&&new Uint8Array(b)[1]===139)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 if(b.byteLength===9519092)return b
 }catch{}
 }
 throw Error('Не удалось загрузить словарь Piper')
}
let ids
async function init(){
 const [model,wasm,phone,data]=await Promise.all([weights(),...['ort-wasm-simd.wasm.bin','piper_phonemize.wasm.bin','piper_phonemize.data.bin'].map(load)])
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
const ready=init().then(e=>{postMessage({ready:true});return e}).catch(e=>{postMessage({failed:true,reason:String(e)});return null})
let queue=Promise.resolve()
onmessage=({data:{id,text}})=>{
 queue=queue.then(async()=>{
  const engine=await ready
  if(!engine)return
  const pcm=await render(engine,text)
  postMessage({id,pcm},[pcm.buffer])
 }).catch(()=>postMessage({id}))
}


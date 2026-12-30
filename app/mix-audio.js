// The audio branch contains only fixed Qwen phrases. Never send text or names over the network.
const mixBase='https://raw.githubusercontent.com/bashmakak/mandarin/audio/ded3-mix-v1/mix-voice/'
export function mixAudio(lookup,request=fetch){
 let index,retry=0,context,epoch=0,online=false
 const packs=new Map(),ready=new Map()
 async function load(file){
  const response=await request(mixBase+file,{signal:AbortSignal.timeout?.(6000),credentials:'omit',referrerPolicy:'no-referrer'})
  if(!response.ok)throw Error('mix voice')
  return response
 }
 function catalogue(){
  if(!index&&Date.now()>=retry){
   index=load('index.json').then(r=>r.json()).then(rows=>new Map(rows.map(([text,...range])=>[text,range]))).catch(()=>{
    index=null;retry=Date.now()+60000;return null
   })
  }
  return index
 }
 function pack(id){
  if(!packs.has(id)){
   const job=load(id+'.bin').then(r=>r.arrayBuffer()).catch(()=>{packs.delete(id);return null})
   packs.set(id,job)
  }
  return packs.get(id)
 }
 async function recording(c,text){
  const cached=await lookup(text).catch(()=>null)
  if(cached)try{return await c.decodeAudioData(await cached.arrayBuffer())}catch{}
  const range=(await catalogue())?.get(text)
  if(!range)return null
  const [id,start,end]=range,bytes=await pack(id)
  if(!bytes||end>bytes.byteLength)return null
  return c.decodeAudioData(bytes.slice(start,end))
 }
 function get(c,text){
  if(context!==c){ready.clear();context=c}
  if(!ready.has(text)){
   if(ready.size>=9)ready.delete(ready.keys().next().value)
   const job=recording(c,text).catch(()=>null)
   ready.set(text,job)
   job.then(result=>{if(!result&&ready.get(text)===job)ready.delete(text)})
  }
  return ready.get(text)
 }
 function prime(c,lines,local){
  const token=++epoch
  const tasks=lines.map(t=>[t,get(c,t)])
  // Never enqueue a backlog of speculative synthesis ahead of the winner.
  ;(async()=>{
   for(const [text,task] of tasks){
    const clip=await task
    if(epoch!==token)return
    if(!clip)await local(text)
   }
  })().catch(()=>{})
  return ()=>{if(token===epoch)epoch++}
 }
 // Online rooms keep the future deck on the server. Cache compressed packs
 // sequentially on the host only. No new data about future rounds goes to players.
 function preloadRoom(){
  online=true
  ;(async()=>{
   const table=await catalogue()
   if(!table)return
   for(const id of new Set([...table.values()].map(row=>row[0]))){
    if(!online)return
    await pack(id)
   }
  })().catch(()=>{})
  return ()=>{online=false}
 }
 return {get,prime,preloadRoom}
}
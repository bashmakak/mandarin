export function shuffle(items){
 const a=items.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}

// Store only public content indices and opening round types on this device.
// Opening the menu, previewing a list and skipping ahead don't consume unseen prompts.
const key='mandarin.practice.order.1'
let fallback='{}'
export function practiceOrder(storage){
 let history={}
 try{
  if(storage===undefined&&typeof window!=='undefined')storage=window.localStorage
  const saved=JSON.parse(storage?storage.getItem(key)||'{}':fallback)
  if(saved&&typeof saved==='object'&&!Array.isArray(saved))history=saved
 }catch{history=JSON.parse(fallback)}
 const bags=new Map()
 function bag(tag,size){
  if(!bags.has(tag)){
   const raw=history[tag]
   const played=Array.isArray(raw)?[...new Set(raw.filter(i=>Number.isInteger(i)&&i>=0&&i<size))]:[]
   bags.set(tag,{size,played})
  }
  return bags.get(tag)
 }
 function choose(tag,items,reserved){
  const indices=items.map((_,i)=>i)
  const {played}=bag(tag,items.length)
  const fresh=indices.filter(i=>!played.includes(i))
  const pool=fresh.length?fresh:indices.length>1?indices.filter(i=>i!==played.at(-1)):indices
  const open=reserved?pool.filter(n=>!reserved.has(n)):pool
  const available=open.length?open:reserved?indices.filter(n=>!reserved.has(n)):pool
  const options=available.length?available:pool
  const i=options[Math.floor(Math.random()*options.length)]
  return i
 }
 function record(tag,i){
  const state=bags.get(tag)
  if(!state||!Number.isInteger(i)||i<0||i>=state.size)return
  if(state.played.at(-1)===i)return
  if(state.played.length===state.size)state.played=[]
  if(!state.played.includes(i))state.played.push(i)
  history[tag]=state.played
 }
 function arrange(rounds,mode){
  const final=rounds.find(r=>r.finale)
  const body=rounds.filter(r=>!r.finale)
  if(new Set(body.map(r=>r.kind)).size<2)return rounds
  // Open on a playable prompt, not a wait for a bot to finish its drawing.
  const allowed=body.filter(r=>!['artist','portrait'].includes(r.kind))
  if(mode==='mix'||mode==='fun')allowed.sort((a,b)=>a.kind.localeCompare(b.kind))
  const tag='start-'+mode
  const index=choose(tag,allowed)
  const opener=allowed[index]
  opener.opening=[tag,index]
  const rest=shuffle(body.filter(r=>r!==opener))
  if(final&&rest.length>1&&rest.at(-1).kind===final.kind)rest.unshift(rest.pop())
  return [opener,...rest,...(final?[final]:[])]
 }
 function show(r){
  if(r.opening)record(...r.opening)
  record(r.kind,r.index)
  if(r.photo!==undefined)record('photos',r.photoIndex)
  fallback=JSON.stringify(history)
  try{storage?.setItem(key,fallback)}catch{}
 }
 return {choose,arrange,show}
}

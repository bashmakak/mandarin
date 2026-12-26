export const takes=[[0, 39907], [39907, 86031], [86031, 128498], [128498, 158165], [158165, 179054], [179054, 228469], [228469, 257404], [257404, 281585], [281585, 312349], [312349, 352256], [352256, 385580], [385580, 406835]]
// A handful of prerecorded cues per match. No nicknames, answers or synthesized fallback.
export function cueFor(s){
 if(s.stage==='lobby')return 7
 if(s.stage==='compose')return 9
 if(s.stage==='final')return 8
 if(s.stage==='air'&&s.cue?.closing)return 10
 if(s.stage==='bet')return 6
 if(s.stage==='vote'&&(!s.arena||s.arena.index===0))return 3
 if(!['task','upload'].includes(s.stage))return null
 if(s.idx===0)return 0
 if(s.kind==='odd')return 2
 if(s.opts)return 4
 if(s.kind==='meme'&&!s.levelTitle)return 5
 if(['draw','portrait','artist'].includes(s.kind))return 1
 return null
}
export function createDirector(){
 let room,round=-1,stage
 const used=new Set()
 return s=>{
  // A fresh start in the same room and practice restarts have new turn ids.
  if(room!==s.code||s.idx<round||s.stage==='lobby'&&stage!=='lobby'||stage==='final'&&s.stage!=='final')used.clear()
  room=s.code;round=s.idx;stage=s.stage
  const n=cueFor(s)
  if(n==null||used.has(n)||s.speed>2)return null
  used.add(n)
  return n
 }
}
let pack
export async function recording(n){
 if(!pack)pack=fetch('./public/cues/grandpa.bin?v=1',{signal:AbortSignal.timeout?.(8000)})
  .then(r=>{if(!r.ok)throw Error('voice');return r.arrayBuffer()})
  .catch(e=>{pack=null;throw e})
 return (await pack).slice(...takes[n])
}

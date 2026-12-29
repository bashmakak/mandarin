import {createFrost,playLine} from './frost.js'

// Only the publicly revealed winning text, never names, photos, drawings,
// quizzes, secret tasks, individual comic reveals or unvoted answers.
const kinds=new Set(['joke','advice','dub','meme'])
export function winnerLine(s){
 if(!(s.screen||s.practice)||s.stage!=='show'||!s.turn||s.paused||s.speed>2||s.film||s.opts||!kinds.has(s.kind))return null
 const entries=s.pool||[],high=Math.max(0,...entries.map(e=>e.votes||0))
 if(entries.length<2||!high)return null
 const leaders=entries.filter(e=>e.votes===high)
 // No arbitrary favouritism: on a tie everyone remains a winner on screen.
 if(leaders.length!==1)return null
 const e=leaders[0],text=typeof e.data==='string'?e.data.trim():''
 if(!text||text.length>96||/^(data:|blob:|https?:)/i.test(text)||!/[\p{L}\p{N}]/u.test(text))return null
 return {text,num:e.num}
}

// This engine is separate from questions. It uses only static local inference
// assets; player text never leaves the screen and is never persisted.
export function createWinnerVoice(){
 let engine,context
 const seen=new Set()
 function warm(c){
  if(!c)return
  if(context!==c){engine?.dispose();engine=createFrost(c,true);context=c}
  engine.warm()
 }
 function spoken(key){
  if(seen.has(key))return true
  try{return sessionStorage.getItem('mandarin-winner-spoken')===key}catch{return false}
 }
 function remember(key){
  if(seen.size>=128)seen.delete(seen.values().next().value)
  seen.add(key)
  try{sessionStorage.setItem('mandarin-winner-spoken',key)}catch{}
 }
 async function read(line,s,h){
  const key=s.code+':'+s.turn
  if(spoken(key))return
  h.unlock()
  const c=h.context()
  if(!c||!h.live()||h.paused())return
  warm(c)
  const speed=Math.min(2,s.speed||1)
  const end=c.currentTime+Math.max(0,s.due-s.server)/1000/speed
  // A slow/missing model must never extend the result stage.
  const budget=Math.min(8000,(end-c.currentTime-1)*1000)
  if(!(budget>0))return
  let timer
  try{
   const buffer=await Promise.race([engine.prepare(line.text),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),budget)})])
   if(!buffer||!h.live()||spoken(key)||c.state!=='running')return
   const remaining=end-c.currentTime-.18
   // Keep the entire utterance inside the existing result window.
   if(remaining<.5||buffer.duration/(1.42*speed)>remaining)return
   h.duck(true);h.mark(line.num)
   await new Promise(resolve=>{
    h.last.current=playLine(c,buffer,remaining,speed,'grandpa',h.mouth,resolve)
    remember(key)
   })
  }catch{/* No browser TTS, no alternate voice, and no retry of player text. */}
  finally{
   clearTimeout(timer)
   if(h.live()){h.last.current=null;h.mouth.current=null;h.mark(null);h.duck(false)}
  }
 }
 return {warm,read,dispose(){engine?.dispose();engine=null;context=null;seen.clear()}}
}

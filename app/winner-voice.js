import {createFrost,playLine} from './frost.js'

const kinds=new Set(['joke','advice','dub','meme','echo','hidden','switcheroo'])
function eligible(s){
 return (s.screen||s.practice)&&!!s.turn&&!s.paused&&!(s.speed>2)&&!s.film&&!s.opts&&kinds.has(s.kind)
}
function entryText(e){
 const text=typeof e.data==='string'?e.data.trim():''
 return text&&text.length<=96&&!/^(data:|blob:|https?:)/i.test(text)&&/[\p{L}\p{N}]/u.test(text)?text:''
}
// Only the publicly revealed winning text, never names, photos, drawings,
// quizzes, secret tasks, individual comic reveals or unvoted answers.
export function winnerLine(s){
 if(!eligible(s)||s.stage!=='show')return null
 const entries=s.pool||[],high=Math.max(0,...entries.map(e=>e.votes||0))
 if(entries.length<2||!high)return null
 const leaders=entries.filter(e=>e.votes===high)
 // No arbitrary favouritism: on a tie everyone remains a winner on screen.
 if(leaders.length!==1)return null
 const e=leaders[0],text=entryText(e)
 return text?{text,num:e.num}:null
}
export function publicCandidates(s){
 if(!eligible(s)||!['vote','reveal'].includes(s.stage))return []
 // Only the already-public pool. Shorter phrases first maximizes the number
 // that can be ready before a quick vote; revealed leaders go first.
 return [...new Set((s.pool||[]).map(e=>({text:entryText(e),votes:e.votes||0}))
  .filter(e=>e.text).sort((a,b)=>b.votes-a.votes||a.text.length-b.text.length)
  .map(e=>e.text))]
}

// One warmed voice for questions and winning replies. Static inference
// assets only: player text never leaves the screen and is never persisted.
export function createWinnerVoice(makeEngine=createFrost){
 let engine,context,background=null,priority=0,primeKey='',queue=[]
 const attempted=new Set(),seen=new Set()
 function cancelPrime(){primeKey='';queue=[];attempted.clear()}
 function warm(c){
  if(!c)return
  if(context!==c){
   cancelPrime();engine?.dispose();engine=makeEngine(c,true);context=c
   background=null
  }
  engine.warm()
 }
 function pump(){
  if(!engine||background||priority||!queue.length)return
  const text=queue.shift()
  attempted.add(text)
  const job=Promise.resolve(engine.prepare(text)).catch(()=>null)
  background=job
  job.finally(()=>{
   if(background===job){background=null;pump()}
  })
 }
 function prime(s,c){
  const candidates=publicCandidates(s)
  if(!c||!candidates.length){cancelPrime();return}
  warm(c)
  // Group results and subsequent ballots can reuse PCM already in memory.
  const key=s.code+':'+s.idx
  if(key!==primeKey){cancelPrime();primeKey=key}
  queue=candidates.filter(t=>!attempted.has(t))
  pump()
 }
 function prepare(c,text){
  // Clear unstarted background work. At most one synthesis can already be
  // in the worker; the requested text is the very next job, never behind
  // a queue of losing answers. Reuse an already cached/in-flight winner.
  cancelPrime()
  if(!c||!text)return Promise.resolve(null)
  warm(c)
  priority++
  return Promise.resolve(engine.prepare(text)).catch(()=>null).finally(()=>{priority--;pump()})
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
  cancelPrime()
  const key=s.code+':'+s.turn
  if(spoken(key))return
  h.unlock()
  const c=h.context()
  if(!c||!h.live()||h.paused())return
  const speed=Math.min(2,s.speed||1)
  const end=c.currentTime+Math.max(0,s.due-s.server)/1000/speed
  // A slow/missing model must never extend the result stage.
  const budget=Math.min(8000,(end-c.currentTime-1)*1000)
  if(!(budget>0))return
  let timer
  try{
   const buffer=await Promise.race([prepare(c,line.text),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),budget)})])
   if(!buffer||!h.live()||spoken(key)||c.state!=='running')return
   const remaining=end-c.currentTime-.18
   // Keep the entire utterance inside the existing result window.
   if(remaining<.5||buffer.duration/(1.42*speed)>remaining)return
   h.duck(true);h.mark(line.num)
   await new Promise(resolve=>{
    h.last.current=playLine(c,buffer,remaining,speed,'grandpa',h.mouth,resolve)
    remember(key)
   })
   // stop() fires onended too, but invalidates the playback token first.
   if(h.live()&&!h.paused())return 'winner-ended'
  }catch{/* No browser TTS, no alternate voice, and no retry of player text. */}
  finally{
   clearTimeout(timer)
   if(h.live()){h.last.current=null;h.mouth.current=null;h.mark(null);h.duck(false)}
  }
 }
 return {warm,preload(c,text){warm(c);return engine.prepare(text)},prepare,prime,cancelPrime,read,dispose(){cancelPrime();engine?.dispose();engine=null;context=null;background=null;seen.clear()}}
}

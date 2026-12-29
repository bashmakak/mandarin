import {picture,templates} from '../lib/memes.js'
'use client'
import {useEffect,useState,useRef} from 'react'
import {Prop} from './props.jsx'
import {Check,Volume2} from 'lucide-react'
import {Face} from './cast.jsx'
import {Pic} from './widgets.jsx'

import {publicLines,pageOf} from '../lib/narration.js'
import {modes} from '../lib/game.js'
import {isLevelPhotoRef} from '../lib/film-storage.js'
import {request} from './transport.js'
const name=(s,id)=>s.players.find(p=>p.id===id)?.name
export function useAnswerPage(s,voice){
 const [page,set]=useState(0)
 const split=s.screen&&s.pool.length>6
 const current=split?pageOf(s.pool,voice?.reading):null
 useEffect(()=>{
  if(!split||s.paused)return
  if(current!==null){set(current);return}
  const timer=setInterval(()=>set(p=>1-p),(s.stage==='show'?6400:5600)/(s.speed||1))
  return ()=>clearInterval(timer)
 },[split,current,s.stage,s.paused,s.speed])
 return current??page
}
export function Modes({mode,change,disabled}){
 return <div className="gameModes"><div className="propShelf" role="group" aria-label="Режим игры">{Object.entries(modes).map(([k,label])=>
  <button key={k} aria-pressed={mode===k} disabled={disabled} onClick={()=>change(k)}>
   <Prop kind={k}/><b>{label}</b>{mode===k&&<Check className="pickedMode" strokeWidth={4}/>}
  </button>
 )}</div><small>{{odd:'У одного из вас другой вопрос. Вычислите его по ответам.',film:'Пять игр с фото из галереи. Снимки увидят все в комнате.',mix:'Шутки, рисунки, квиз и вопросы с подвохом',art:'Рисуйте друг друга и подписывайте чужие шедевры',fun:'Дуэли, стендап Деда Мороза, комиксы и мемы'}[mode]}</small></div>
}
function cue(s){
 if(s.stage==='lobby')return 'welcome'
 if(s.kind==='odd'||s.film)return null
 if(s.stage==='task'||s.stage==='bet')return s.voice
 if(s.stage==='final')return s.players.filter(p=>p.points===Math.max(...s.players.map(q=>q.points))).length===1?'nhost6':'tie'
 if(['sketch','redraw','describe','caption','guess'].includes(s.stage))return s.stage
 return null
}
export function Host({s,voice,hold=false}){
 const last=useRef('')
 const [finished,finish]=useState(null)
 const remaining=useRef(2500)
 useEffect(()=>{
  if(!finished||finished!==s.turn||s.stage!=='show'||hold||s.paused)return
  const start=performance.now()
  const timer=setTimeout(()=>voice.winnerDone?.(finished),remaining.current)
  return ()=>{
   clearTimeout(timer)
   remaining.current=Math.max(0,remaining.current-(performance.now()-start))
  }
 },[finished,s.turn,s.stage,hold,s.paused])
 useEffect(()=>()=>voice.stop(),[])
 useEffect(()=>{voice.pause(!!(hold||s.paused))},[hold,s.paused])
 useEffect(()=>{
  if(s.speechPending&&(!voice.enabled||!voice.questions||s.speed>2)){
   last.current=s.turn;voice.questionDone?.(s.turn);return
  }
  if(!voice.enabled||s.paused||hold||last.current===s.turn)return
  last.current=s.turn
  const result=voice.speak([cue(s)],publicLines(s),false,s)
  if(s.stage==='show')Promise.resolve(result).then(status=>{
   if(status==='winner-ended'){remaining.current=2500;finish(s.turn)}
  }).catch(()=>{})
  if(s.speechPending)Promise.resolve(result).catch(()=>{}).finally(()=>voice.questionDone?.(s.turn))
 },[s.turn,voice.enabled,voice.questions,hold,s.paused,s.speed,s.speechPending])
 return null
}
export function VoiceTest({voice}){
 return <button className="voiceTest" onClick={()=>{if(!voice.enabled)voice.toggle();else voice.listen()}}><Volume2 size={19}/>{voice.enabled?(voice.preview?'Остановить пример':'Послушать · '+voice.title):'Включить диктора'}</button>
}
// Fetch once per displayed round, not once for every answer card. Blob URLs never leave the browser.
export function useLevelPhoto(id,auth){
 const [state,set]=useState(null)
 const code=auth?.code,key=auth?.key
 useEffect(()=>{
  if(!isLevelPhotoRef(id)||!code||!key)return
  let active=true,object=null,timer
  const stop=new AbortController()
  async function load(attempt=0){
   try{
    const res=await request({action:'photo',code,key,id},stop.signal)
    if(!res.ok)throw Error('Фото недоступно')
    const blob=await res.blob()
    if(active){object=URL.createObjectURL(blob);set({id,url:object})}
   }catch{if(active&&attempt<2)timer=setTimeout(()=>load(attempt+1),900);else if(active)set({id,error:true})}
  }
  load()
  return ()=>{active=false;stop.abort();clearTimeout(timer);if(object)URL.revokeObjectURL(object)}
 },[id,code,key])
 return isLevelPhotoRef(id)?(state?.id===id?state:{id}):{id,url:picture(id)}
}
export function Meme({id,caption,image}){
 const src=image?.url||picture(id)
 return <div className={'snapshot '+(caption?'captioned':'')}>{src?<img alt={templates[id]?.name||"Фото для мема"} src={src}/>:<div className="lvPhotoPlaceholder">{image?.error?'Не удалось загрузить фото':'Загружаем фото…'}</div>}{caption&&<strong>{caption}</strong>}</div>
}
function HighlightMeme({id,caption,auth}){
 const image=useLevelPhoto(id,auth)
 return <Meme id={id} caption={caption} image={image}/>
}
export function Gallery({s}){
 const [i,go]=useState(0),n=s.gallery.length
 useEffect(()=>{
  if(!n||s.paused)return
  const id=setInterval(()=>go(i=>(i+1)%n),6000/(s.speed||1));return()=>clearInterval(id)
 },[n,s.paused,s.speed])
 if(!n)return <p>Все листы пустые. Похоже, рисовали снег.</p>
 return <><div className="rail">{s.gallery[i].map(({author,data},j)=><div key={i+'-'+j}><b>{j+1} · {name(s,author)}</b>{!data?<em>Не успел</em>:typeof data==='string'?<strong>{data}</strong>:<Pic data={data}/>}</div>)}</div>
 <div className="pager">{s.gallery.map((_,j)=><button key={j} aria-pressed={i===j} onClick={()=>go(j)}>{j+1}</button>)}</div></>
}
export function Highlights({s,auth}){
 if(!s.best)return null
 return <div className="highlights">{['wit','art'].map(k=>{
  const a=s.best[k]
  return a?<article key={k}><b>{k==='wit'?'Шутка вечера':'В музей!'} · {name(s,a.id)}</b>
  {a.photo?<HighlightMeme id={a.photo} caption={a.data} auth={auth}/>:<><small>{a.text}</small>{a.pic&&<Pic data={a.pic}/>}{typeof a.data==='string'?<strong>{a.data}</strong>:<Pic data={a.data}/>}</>}</article>:null
 })}</div>
}

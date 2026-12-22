import {media} from '../lib/media.js'
'use client'
import {useEffect,useState,useRef} from 'react'
import {Drama,Camera,Pencil,Shuffle,MessagesSquare,Volume2} from 'lucide-react'
import {Face} from './cast.jsx'
import {Pic} from './widgets.jsx'

import {modes} from '../lib/game.js'
const name=(s,id)=>s.players.find(p=>p.id===id)?.name
export function Modes({mode,change,disabled}){
 const icons={odd:Drama,film:Camera,mix:Shuffle,art:Pencil,fun:MessagesSquare}
 return <div className="gameModes"><div className="times" role="group" aria-label="Режим игры">{Object.entries(modes).map(([k,label])=>{
  const Icon=icons[k]
  return <button key={k} className={mode===k?'chosen':''} aria-pressed={mode===k} disabled={disabled} onClick={()=>change(k)}><Icon/><b>{label}</b></button>
 })}</div><small>{{odd:'У одного игрока другой вопрос. Найдите его по ответам! В наборе 72 пары.',film:'Пять игр со снимками из ваших галерей. Фото видны участникам комнаты и на ТВ.',mix:'Шутки, рисунки, суд, вопросы и загадки',art:'Рисунки, фотороботы и цепочки с подписями',fun:'Шутки, мемы, суд и дубляж без рисования'}[mode]}</small></div>
}
function cue(s){
 let st=s.stage
 if(st==='lobby')return 'welcome'
 if(s.kind==='odd'&&st!=='show')return null
 if(s.film&&!['show','vote'].includes(st))return null
 if(st==='task'||st==='bet')return s.voice
 if(st==='final')return s.players.filter(p=>p.points===Math.max(...s.players.map(q=>q.points))).length===1?'nhost6':'tie'
 if(st==='vote')return s.kind==='draw'?'nhost8':s.idx%4?'vote'+s.idx%4:'nhost7'
 if(st!=='show')return st
 if(s.kind==='chain')return 'gallery'
 if(s.kind==='court')return s.result?'guilty':'free'
 if(!s.players.some(p=>p.gain>0))return s.opts?'wrong':'blank'
 if(s.opts)return 'right'
 return s.comment||(s.kind==='portrait'?'detect':'nhost2')
}
export function Host({s,voice,hold=false}){
 const [late,setLate]=useState(false),last=useRef(''),key=cue(s),lines=voice.lines
 const leader=s.players.slice().sort((a,b)=>s.stage==='show'?b.gain-a.gain:b.points-a.points)[0]
 const pending=s.players.filter(p=>p.expected&&!p.ready)
 const top=s.stage==='show'&&leader?.gain>0&&!['court','chain','portrait','odd'].includes(s.kind)&&!s.opts&&s.pool?.[0]?.votes>s.pool?.[1]?.votes
 const salutation=late?pending[0]?.name:top||key==='nhost6'?leader?.name:null
 const liveName=top?[salutation,typeof s.pool[0].data==='string'?s.pool[0].data:''].join('. '):salutation
 useEffect(()=>{voice.pause(!!(hold||s.paused))},[hold,s.paused])
 useEffect(()=>{
  if(!voice.enabled||s.paused||hold||last.current===s.turn)return
  last.current=s.turn;setLate(false)
  const sound=s.stage==='final'?'roll':s.stage==='show'?(leader.gain>0?'rim':'boing'):null
  voice.speak([sound,s.stage==='task'&&s.double?'double':null,key],s.film&&s.stage==='upload'?s.question:s.levelTitle&&s.stage==='task'&&!s.artist?s.question:liveName)
 },[s.turn,voice.enabled,hold,s.paused])

 useEffect(()=>{
  if(s.stage!=='task'||s.paused||hold||pending.length!==1||s.artist||s.duration<30||late||!voice.enabled)return
  const remain=s.due-s.server
  if(remain<4000)return
  const id=setTimeout(()=>{if(!voice.talking.current){setLate(true);voice.speak(['wait'],pending[0].name)}},Math.max(0,remain-9900)/(s.speed||1))
  return ()=>clearTimeout(id)
 },[s.turn,s.paused,hold,pending.length,s.speed,voice.enabled,late])
 if(s.stage==='lobby'||!voice.enabled||!lines[key]||!['show','final'].includes(s.stage)&&!late)return null
 return <div className="quip"><span>{salutation&&<b>{salutation}! </b>}{lines[late?'wait':key]}</span></div>
}
export function VoiceTest({voice}){
 return <button className="voiceTest" onClick={()=>{if(!voice.enabled)voice.toggle();else voice.listen()}}><Volume2 size={19}/>{voice.enabled?(voice.preview?'Остановить пример':'Послушать · '+voice.title):'Включить диктора'}</button>
}
export function Meme({id,caption}){
 return <div className={'snapshot '+(caption?'captioned':'')}><img alt="Фото для мема" src={media+'photos/'+id+'.jpg'}/>{caption&&<strong>{caption}</strong>}</div>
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
export function Highlights({s}){
 if(!s.best)return null
 return <div className="highlights">{['wit','art'].map(k=>{
  const a=s.best[k]
  return a?<article key={k}><b>{k==='wit'?'Шутка вечера':'В музей!'} · {name(s,a.id)}</b>
  {a.photo?<Meme id={a.photo} caption={a.data}/>:<><small>{a.text}</small>{a.pic&&<Pic data={a.pic}/>}{typeof a.data==='string'?<strong>{a.data}</strong>:<Pic data={a.data}/>}</>}</article>:null
 })}</div>
}

'use client'
import {useEffect,useState,useRef} from 'react'
import {Square} from './square.jsx'
import {Check,Drama,Mail} from 'lucide-react'
import {opening,instructions} from './frost.js'
import {Host,useAnswerPage} from './show.jsx'

function Pen({s,busy,send,max,placeholder}){
 const [value,set]=useState('')
 if(s.sent)return <div className="accepted"><Check/>Принято<p>{s.mine}</p></div>
 return <form className="answer" onSubmit={e=>{e.preventDefault();if(!busy&&value.trim())send(value.trim())}}>
  <textarea aria-label={placeholder} placeholder={placeholder} maxLength={max} value={value} onChange={e=>set(e.target.value)}/>
  <small>{value.length} / {max}</small>
  <button className="primary" disabled={!value.trim()||busy}>Отправить</button>
 </form>
}
function Progress({s}){
 return <div className="readyline"><span>Готово · {s.players.filter(p=>p.ready).length} / {s.players.length}</span></div>
}
export function OddRound({s,voice,hold,send,busy}){
 const task=s.stage==='task',vote=s.stage==='vote',show=s.stage==='show',tv=s.screen
 const name=id=>s.players.find(p=>p.id===id)?.name
 const group=useAnswerPage(s,voice),pages=tv&&s.pool.length>6
 const oddAnswer=s.pool.find(p=>p.author===s.oddId)
 return <section className={'round oddRound '+(task?'':'compact')}>
  <div className="roundtop"><span>{s.idx+1} / {s.length}</span><b>Не тот вопрос</b><span>{task?'Ответы':vote?'Голосование':'Разгадка'}</span></div>
  {task&&<>
   {tv&&<div className="oddIcon"><Drama strokeWidth={2}/></div>}
   <h1>{tv?'Ты вообще на какой вопрос отвечал?':s.question}</h1>
   <p className="desc">{tv?'У одного из вас другой вопрос. Загляните в телефоны!':'У одного игрока другой вопрос. Отвечай как обычно, вслух не читай!'}</p>
   {!tv&&<Pen {...{s,busy,send}} max={96} placeholder="Твой ответ"/>}
  </>}
  {vote&&<>
   <h1>Кому достался другой вопрос?</h1>
   {!tv&&<div className="oddYours"><small>Твой вопрос</small>{s.question}</div>}
   <p className="desc">Выберите ответ. За точную догадку +200. За каждую ошибку остальных игрок с другим вопросом получает +100.</p>
  </>}
  {show&&<>
   <div className="oddPair">
    <article><b>У большинства</b>{s.question}</article>
    <article><b>Другой вопрос · {name(s.oddId)}</b>{s.other}<strong>{oddAnswer?'«'+oddAnswer.data+'»':'Нет ответа'}</strong></article>
   </div>
   <p className="desc">{s.contested?'Угадали · '+oddAnswer.votes+' из '+(s.players.length-1):'Не хватило ответов для голосования. Очки не меняются.'}</p>
  </>}
  {pages&&<span className="part">Ответы {group*6+1}–{Math.min(s.pool.length,group*6+6)} из {s.pool.length}</span>}
  {!task&&s.pool.length>0&&<div className={'pool '+(s.pool.length<5?'few':'')}>{(pages?s.pool.slice(group*6,group*6+6):s.pool).map(a=>
   <button key={a.num} data-reading={voice?.reading===a.num||undefined} disabled={!vote||s.sent||tv||busy||a.mine} className={show?(a.author===s.oddId?'winner':''):a.mine?'ours':s.mine===a.num?'picked':''} onClick={()=>send(a.num)}>
    <b>{a.num+1}</b><span>{a.data}</span>{show?<small>{name(a.author)} · голосов {a.votes}</small>:a.mine&&<small>Твой ответ</small>}
   </button>)}</div>}
  {vote&&s.sent&&<div className="accepted"><Check/>Голос принят</div>}
  {!show&&<Progress s={s}/>}
  {voice&&<Host {...{s,voice,hold}}/>}
 </section>
}

function Studio({elapsed,total,active,s,voice,spoken}){
 const hand=360-6*Math.max(0,Math.ceil(total-elapsed)-4)%360
 return <div className={'studio '+(active?'onAir':'')}>
  <Square {...{s,voice,elapsed,spoken}} freeze={!active}/>
  <div className="station"><i/> ПРЯМОЙ ЭФИР{active&&voice?.reading==="air"&&<span className="liveMeter" role="img" aria-label="Дед говорит"><i/><i/><i/></span>}</div>
  <svg className="towerClock" viewBox="0 0 110 110" aria-label="Новогодние часы">
   <circle cx="55" cy="55" r="52" stroke="#351637" strokeWidth="5" fill="#ffc149"/>
   <circle cx="55" cy="55" r="46" fill="#271856"/>
   {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+30*i+' 55 55)'} d="M55 12v8" strokeWidth="3" stroke="#ffedac"/>)}
   <path d="M55 55V31" stroke="#ffecb6" strokeWidth="7" strokeLinecap="round"/>
   <path d="M55 55V21" transform={'rotate('+hand+' 55 55)'} stroke="#ffbc35" strokeWidth="4" strokeLinecap="round"/>
   <circle cx="55" cy="55" r="5" fill="#fff5c3"/>
  </svg>

 </div>
}
function Air({s,voice,hold}){
 const [silent,setSilent]=useState(false),[,refresh]=useState(0)
 const freeze=!!hold||s.paused
 const sync=useRef({at:s.server,clock:Date.now()})
 if(sync.current.at!==s.server)sync.current={at:s.server,clock:Date.now()}
 const line=s.cue
 useEffect(()=>{
  if(freeze)return
  const id=setInterval(()=>refresh(x=>x+1),line.entrance?34:140)
  return ()=>clearInterval(id)
 },[freeze,line.entrance])
 const delta=freeze?0:(Date.now()-sync.current.clock)*(s.speed||1)
 const remaining=s.paused?s.left:s.due-s.server-delta
 const elapsed=Math.max(0,s.duration-remaining/1000)
 const bell=Math.ceil(remaining/1000),timeLeft=s.cueSecondsLeft-delta/1000
 const spoken=!line.entrance&&timeLeft>(line.closing?4:1.55)&&(!voice?.enabled||silent||s.speed>2)
 useEffect(()=>{
  if(!voice)return
  const restore=voice.startAir()
  return ()=>{voice.stop();voice.pause(false);restore()}
 },[])
 useEffect(()=>{voice?.pause(freeze)},[freeze])
 useEffect(()=>{
  if(!voice?.enabled||s.speed>2)return
  if(voice.short){
   if(line.closing)voice.speak([],null,false,s)
   return ()=>voice.stop()
  }
  if(line.answer&&!voice.names){voice.stop();return}
  const text=line.entrance?opening:line.answer||line.lead
  setSilent(!voice.readAddress(text,s.speed,()=>setSilent(true),line.closing?Math.max(1,timeLeft-3.5):timeLeft))
  return ()=>voice.stop()
 },[line.number,line.answer,voice?.enabled,voice?.actor,s.speed])
 useEffect(()=>{
  if(!freeze&&voice?.musicOn&&bell<=4&&bell>0)return voice.chime(voice.musicLevel)
 },[bell,freeze,voice?.musicOn])
 return <section className="round addressRound airShow">
  <div className="roundtop"><b>Новогоднее обращение</b>{!line.entrance&&<span>{line.number} / {s.totalParts}</span>}</div>
  <Studio {...{s,voice,elapsed,spoken}} total={s.duration} active={!freeze}/>
  {line.entrance?<div className="airLocation">Великий Устюг · праздничный выпуск</div>:<div className="teleprompter" aria-live="polite" key={line.number}>
   <div>{line.answer?line.lead:line.lead.replace(/\s*—$/u,"")}{!line.closing&&(line.answer?<> <strong className="revealPunch">{line.answer}</strong></>:<span className="airDots" aria-hidden="true">…</span>)}</div>
  </div>}
  {voice&&!voice.enabled?<button className="voiceTest" onClick={voice.toggle}>Включить голос Деда</button>:silent&&voice?.enabled&&!voice.short?<button className="voiceTest" onClick={()=>{voice.unlock();setSilent(!voice.readAddress(line.entrance?opening:line.answer||line.lead,s.speed,()=>setSilent(true),timeLeft))}}>Воспроизвести реплику</button>:s.speed>2?<small>Для озвучки выбери скорость ×1 или ×2.</small>:null}
 </section>
}
export function Address({s,send,busy,voice,hold}){
 useEffect(()=>{
  if(s.stage!=='compose'||!voice?.enabled)return
  if(voice.short){voice.speak([],null,false,s);return ()=>voice.stop()}
  voice.readAddress(instructions,1,null,9)
  voice.prepareAddress(opening)
  voice.prepareAddress()
  return ()=>voice.stop()
 },[s.stage,voice?.enabled,voice?.actor])
 useEffect(()=>{if(s.stage==='compose')voice?.pause(!!hold||s.paused)},[s.stage,hold,s.paused])
 if(s.stage==='air')return <Air {...{s,voice,hold}}/>
 return <section className="round addressRound">
  <div className="roundtop"><Mail/><b>Бонус без очков</b></div>
  <h1>Новогоднее обращение</h1>
  {voice&&!voice.enabled&&<button className="voiceTest" onClick={voice.toggle}>Включить голос Деда</button>}
  {s.screen?<><div className="mailSanta"><Mail size={72}/></div><p className="desc">У каждого на телефоне своё начало фразы. Допишите его втайне от остальных. Скоро увидим всё на экране!</p></>:<>
   <p className="desc">Тайно закончи фразу за Деда Мороза. Она попадёт в общую речь.</p>
   <div className="speechStart">{s.question?.replace(/\s*—$/u,"")}…</div>
   <Pen {...{s,send,busy}} max={80} placeholder="Только продолжение фразы"/>
  </>}
  <Progress s={s}/>
 </section>
}

import {createPortal} from 'react-dom'
import {useRef,useEffect,useState} from 'react'
import {Tv,Smartphone,Clock3,Plus,Check,Crown,Laugh,Hand,Drama,Skull,Clapperboard,Mic,Speech,Camera,Brush,Heart,Pause,Play} from 'lucide-react'
import {Face} from './cast.jsx'
import {QR,Pic} from './widgets.jsx'
import {Host,useLevelPhoto} from './show.jsx'
import {dedLine} from './ded-reader.js'

export function Timer({s,off}){
 const bar=useRef(),latest=useRef(),number=useRef()
 latest.current={s,at:performance.now()}
 useEffect(()=>{
  let frame,previous,until=0,anchor=0
  const step=now=>{
   if(!bar.current||!number.current)return
   const {s,at}=latest.current
   const ms=Math.max(0,s.paused?s.left:s.practice?s.due-s.server-(now-at)*s.speed:s.due-Date.now()-off.current)
   const sec=Math.min(s.duration,Math.ceil(ms/1000)),frac=Math.min(1,ms/(s.duration*1000))
   if(previous!==undefined&&Math.abs(previous-frac)>.025&&!until){anchor=previous;until=now+320}
   if(now>=until||s.paused)until=0
   previous=until?frac+(anchor-frac)*((until-now)/320)**2:frac
   bar.current.style.transform='scaleX('+previous+')'
   bar.current.style.backgroundColor=sec<=5?'#ff4766':frac<.32?'#ff9435':'#ffdb44'
   number.current.textContent=s.paused?'II':String(sec)
   number.current.classList.toggle('urgent',sec<=7)
   frame=requestAnimationFrame(step)
  }
  step(performance.now());return()=>cancelAnimationFrame(frame)
 },[])
 return <><div className="timer" ref={number}/><div className="strip smooth"><i ref={bar}/></div></>
}
export function CreateRoom({start}){
 return <div className="showForm"><h2>Кто ведёт игру?</h2>
 <button className="roleCard" onClick={()=>start(true)}><Tv/><span>Режим ведущего<small>На экране никто не играет. Старт и пауза здесь или на отдельном пульте.</small></span></button>
 <button className="roleCard" onClick={()=>start(false)}><Smartphone/><span>Играем все<small>Подключись с телефона по QR. Первый игрок тоже может управлять партией.</small></span></button></div>
}
export function LobbyTools({s,act,base}){
 const [open,set]=useState(false)
 const [now,time]=useState(Date.now())
 useEffect(()=>{if(!s.pairing)return;const i=setInterval(()=>time(Date.now()),1000);return()=>clearInterval(i)},[s.pairing?.ticket])
 const until=s.pairing?.until-now
 return <div className="lobbyTools">
 <button className="tape" onClick={()=>set(!open)}><Clock3 size={18}/>Темп и эффекты</button>
 {s.screen&&s.director&&<button className="tape" onClick={()=>act('pairing')}><Smartphone size={18}/>{s.paired?'Сменить пульт':'Подключить пульт'}</button>}
 {until>0&&<div className="pairing"><b>Только для ведущего</b><QR url={base+'?r='+s.code+'#pult='+s.pairing.ticket}/><small>Один вход · {Math.ceil(until/1000)} с</small></div>}
 {open&&createPortal(<div className="shade"><aside className="showForm"><h2>Темп игры</h2>
 {Object.entries({quiz:'Викторина',text:'Ответ текстом',draw:'Рисование',vote:'Голосование'}).map(([field,label])=><label key={field}>{label}<select value={s.settings[field]||0} onChange={e=>act('settings',{field,value:+e.target.value})}><option value="0">Как обычно</option>{[15,20,30,45,60,90].map(n=><option key={n} value={n}>{n} с</option>)}</select></label>)}
 <small>Около {Math.ceil(s.length*(Object.values({quiz:22,text:42,draw:55}).map((v,i)=>s.settings[['quiz','text','draw'][i]]||v).reduce((a,b)=>a+b,0)/3+(s.settings.vote||28)*.7+14)/60)+2} мин с финалом. Фото выбираем без таймера.</small>
 {['pairs','fx'].map(field=><label key={field}>{field==='pairs'?'Парные награды':'Реакции зрителей'}<input type="checkbox" checked={s.settings[field]} onChange={e=>act('settings',{field,value:e.target.checked})}/></label>)}
 <small>Парные награды могут раскрыть, кто за кого голосовал.</small><button className="primary" onClick={()=>set(false)}>Готово</button></aside></div>,document.body)}
 </div>
}
export function Desk({s,act}){
 const [ask,set]=useState('')
 return <div className="directorActions">
 {!s.film&&<button className="tape" onClick={()=>set('swap')}>Заменить вопрос</button>}
 <button className="tape" onClick={()=>set('remove')}>Убрать из партии</button>
 {ask&&createPortal(<div className="shade"><aside className="showForm"><h2>{ask==='swap'?'Дать другое задание?':'Убрать весь раунд?'}</h2><p>Ответы и ставки этого раунда будут отменены.</p>
 <button className="primary" onClick={()=>{act(ask);set('')}}>Подтвердить</button><button onClick={()=>set('')}>Отмена</button></aside></div>,document.body)}
 </div>
}
export function Remote({s,act,skip}){
 return <main className="wait showForm"><b>ПУЛЬТ · {s.code}</b><h2>Раунд {s.idx+1} из {s.length}</h2><p>{s.question||'Смотри на общий экран'}</p>
 <p>На связи · {s.players.filter(p=>!p.away&&!p.waiting).length} из {s.players.length}</p>
 {s.due>0&&<button className="primary" onClick={()=>act('pause')}>{s.paused?<Play/>:<Pause/>}{s.paused?'Продолжить':'Пауза'}</button>}
 {!s.paused&&<button className="secondary" onClick={skip}>Дальше</button>}</main>
}
const icons=[Laugh,Drama,Skull,Hand],labels=['Смешно','Не понял','Убило','Аплодисменты']
export function PartyTools({s,act,busy}){
 const [edit,set]=useState(false),[text,write]=useState(''),[cool,block]=useState(false),[now,update]=useState(0)
 useEffect(()=>{if(!s.canExtend||s.paused)return
  const h=setTimeout(()=>update(Date.now()),Math.max(0,s.due-s.server-9830)/(s.speed||1));return()=>clearTimeout(h)
 },[s.due,s.paused,s.canExtend,s.speed])
 if(s.screen||s.remote||s.away||s.waiting)return null
 const live=s.stage==='show'||s.sent&&['task','caption','write','sketch','describe','redraw'].includes(s.stage)
 return <div className="partyTools">
 {s.shortened&&s.editable&&<small>Все ответили. Скоро голосование</small>}
 {s.canExtend&&!!now&&!s.sent&&<button className="primary" disabled={busy} onClick={()=>act('extend')}><Plus/>10 секунд · осталось {s.boost}</button>}
 {s.editable&&!edit&&<button className="tape" onClick={()=>{set(true);write(s.mine)}}>Изменить ответ</button>}
 {edit&&<form className="answer" onSubmit={e=>{e.preventDefault();act('edit',{value:text});set(false)}}><textarea autoFocus maxLength={96} value={text} onChange={e=>write(e.target.value)}/><button className="primary" disabled={!text.trim()||busy}>Сохранить</button><button type="button" onClick={()=>set(false)}>Отмена</button></form>}
 {s.settings.fx&&live&&!edit&&<div className="reactions">{icons.map((Icon,n)=><button key={n} aria-label={labels[n]} title={labels[n]} disabled={busy||cool} onClick={()=>{block(true);act('react',{fx:n});setTimeout(()=>block(false),2050)}}><Icon size={30}/></button>)}</div>}
 </div>
}
export function Bursts({s,voice}){
 const last=useRef(0)
 useEffect(()=>{
  if(!s.burst?.length||s.server-last.current<1000)return
  last.current=s.server
  if(voice?.musicOn&&!voice.talking.current)voice.chime(.033*voice.musicLevel)
 },[s.burst])
 return <div className="bursts">{icons.map((Icon,n)=>{
  const group=s.burst?.filter(e=>e.n===n)||[]
  const e=group.at(-1)
  if(!e)return null
  const p=s.players.find(p=>p.id===e.id)
  return <div key={n+'-'+e.t} style={{left:(10+n*23)+'%'}}><Face n={p?.icon||0}/><Icon size={36}/>{group.length>1?'×'+group.length:p?.name}</div>
 })}</div>
}
export function Stage({s,auth,send,busy,voice,hold}){
 useEffect(()=>{
  if(!voice?.enabled||!voice.short||s.stage!=='show')return
  const line=dedLine(s)
  if(line)voice.prepareAddress(line.text)
 },[s.turn,voice?.enabled,voice?.short])
 const [picks,select]=useState([]),[phase,set]=useState(0)
 const image=useLevelPhoto(s.photo,auth),show=s.stage==='show',me=s.players.find(p=>p.id===s.id)
 const top=Math.max(...s.pool.map(a=>a.votes||0)),entries=s.pool.slice().sort((a,b)=>a.num-b.num)
 const cols=entries.length>9?4:entries.length>4?3:2
 const winners=entries.filter(a=>top&&a.votes===top)
 const count=s.players.filter(p=>p.ready).length
 const max=s.players.filter(p=>p.expected).length
 const [Icon,label]=({advice:[Mic,'Стендап'],dub:[Clapperboard,'Комикс'],joke:[Speech,'Дуэль'],artist:[Brush,'Подпиши шедевр'],draw:[Brush,'Кривые ручки'],meme:[Camera,'Мемодел']})[s.kind]
 const mine=entries.find(a=>a.mine)
 const windowMs=s.duration*1000-(s.paused?s.left:s.due-s.server)
 useEffect(()=>{
  if(!show||s.paused||hold)return
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const stop=windowMs<450&&voice?.musicOn&&voice?.roll?.()
  const ids=[450,1900,3100,4800].map((ms,i)=>setTimeout(()=>set(i+1),Math.max(0,(reduced?0:ms)-windowMs)/(s.speed||1)))
  return()=>{ids.forEach(clearTimeout);if(stop)stop()}
 },[show,s.paused,hold,s.speed,s.turn])
 const name=id=>s.players.find(p=>p.id===id)?.name
 const leaders=top&&phase===2?new Set(s.pool.slice(0,2).map(a=>a.num)):null
 return <section className={'round theatre '+s.kind+' beat'+phase} style={{'--cols':cols}}>
 <div className="bill"><b><Icon size={22}/> {s.idx+1} · {label}</b><strong>{show?phase<3?'Считаем голоса':!top?'Без голосов':winners.length>1?'Делим победу':'Выбор зала':s.double?'Очки ×2':count+' / '+max+' проголосовали'}</strong></div>
 <div className="cueCard">{s.photo&&<img src={image.url} alt="Фото для подписи"/>}{s.pic&&<Pic data={s.pic}/>}{s.kind==='dub'&&<Face n={s.face??2}/>}<h1>{s.question}</h1></div>
 {!show&&<p>{s.limit===2?'Выбери до двух работ':'Выбери одну работу'} · {s.sent?'Голос принят':s.screen?'на телефоне':picks.length+' из '+s.limit}</p>}
 <div className="slips">{entries.map(a=>{
  const winner=!!top&&a.votes===top
  return <button key={a.num} className={'slip '+(picks.includes(a.num)||s.mine?.includes?.(a.num)?'chosen ':'')+(winner&&phase>=3?'won ':'')+(leaders&&!leaders.has(a.num)&&!winner?'dim':'')} disabled={show||s.sent||!s.eligible||busy||a.mine} aria-pressed={picks.includes(a.num)} onClick={()=>select(picks.includes(a.num)?picks.filter(n=>n!==a.num):picks.length===s.limit?[...picks.slice(1),a.num]:[...picks,a.num])}>
  <b>{a.num+1}</b>{typeof a.data==='string'?<span>{a.data}</span>:<Pic data={a.data}/>}
  {!show&&a.mine&&<small>Твоя работа</small>}
  {show&&<small>{phase>=3&&(winner?<><Crown size={18}/>{name(a.author)}</>:name(a.author))}{phase>=1&&<> <Heart size={15} fill="currentColor"/>{a.votes}</>}</small>}
  </button>
 })}</div>
 {show&&phase===3&&winners.length===1&&<div className="spotlight"><div><Crown size={35}/><b>{name(winners[0].author)}</b>{typeof winners[0].data==='string'?<h2>{winners[0].data}</h2>:<Pic data={winners[0].data}/>}</div></div>}
 {!show&&!s.sent&&s.eligible&&<div className="ballotBar"><button className="tape" disabled={busy} onClick={()=>send([])}>{s.kind==='draw'?'Воздержаться':'Несмешно'}</button><button className="primary" disabled={!picks.length||busy} onClick={()=>send(picks)}>Выбрать {picks.map(i=>'№'+(i+1)).join(', ')}</button></div>}
 {phase>=3&&me&&<p>{mine&&'За тебя '+mine.votes+' из '+mine.possible+' · '}{me.gain>0?'+':''}{me.gain} за раунд</p>}
 {voice&&(!show||phase>=3)&&<Host s={{...s,server:s.server+Math.max(0,3100-windowMs)}} voice={voice} hold={hold}/>}
 </section>
}
export function Ceremony({s,close}){
 const [i,set]=useState(-1),list=s.prizes.filter(p=>p.rows.length<=4).slice(0,4)
 useEffect(()=>{const h=setTimeout(()=>i+1>=list.length?close():set(i+1),i<0?2300:3400);return()=>clearTimeout(h)},[i])
 const win=s.players.filter(p=>p.points===Math.max(...s.players.map(x=>x.points)))
 return <div className="shade awardShow"><div key={i}><Crown size={64}/><b>{i<0?'Золото партии':list[i].title}</b>
 <h2>{i<0?win.map(p=>p.name).join(' · '):list[i].rows.join(' / ')}</h2><button className="tape" onClick={close}>К итогам</button></div></div>
}

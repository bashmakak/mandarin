import {picture,templates} from '../lib/memes.js'
'use client'
import {useState,useRef,useEffect} from 'react'
import {Plus,Upload,Download,Play,Pencil,Trash2,ChevronUp,ChevronDown,Check,X,Copy,Bot,ArrowLeft,Layers} from 'lucide-react'
import {photos} from '../lib/prompts.js'
import {isQuiz,roundCount,validateLevel,levelKinds,maxRounds} from '../lib/levels.js'

const prefix='mandarin.level.v1.'
const fresh=()=>({kind:'joke',text:'',opts:['','','',''],correct:-1,why:'',photo:photos[0]})
const blank=()=>({title:'',rounds:[fresh()]})
const examples={
 joke:'Что говорят и при запуске фейерверка, и когда дед впервые отправляет голосовое?',
 dub:'Олень услышал, сколько стоит такси в новогоднюю ночь. Что он сказал?',
 advice:'Как убедить всех, что ты специально пришёл в одном коньке?',
 draw:'Олень пытается незаметно вернуть ёлку в лес',
 artist:'Пингвин впервые встал на лыжи',
 meme:'Что только что написали в общий чат?',
 quiz:'Какой фильм мы пересматриваем каждый декабрь?',
 puzzle:'Сколько месяцев в году имеют хотя бы 28 дней?',
 chain:'Придумай сцену, в которой друг опаздывает на праздник'
}
const example=()=>({title:'После курантов',rounds:[
 {kind:'joke',text:examples.joke},
 {kind:'draw',text:examples.draw},
 {kind:'meme',text:examples.meme,photo:photos[0]},
 {kind:'puzzle',text:examples.puzzle,opts:['Один','Два','Одиннадцать','Все двенадцать'],correct:3,why:'В каждом месяце есть 28-е число.'}
]})
function readShelf(){
 const saved=[]
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i)
  if(!key?.startsWith(prefix))continue
  try{
   const raw=localStorage.getItem(key),record=JSON.parse(raw)
   saved.push({key,raw,time:record.time,level:validateLevel(record.level)})
  }catch{}
 }
 return saved.sort((a,b)=>b.time-a.time)
}
function download(level){
 const url=URL.createObjectURL(new Blob([JSON.stringify({format:'mandarin-level',version:1,level},null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download=level.title.replace(/[^а-яёa-z0-9_-]+/gi,'-')+'.json'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
export default function Levels({room,close,launch,test,busy}){
 const [saved,setSaved]=useState([]),[draft,setDraft]=useState(null),[editing,setEditing]=useState(null),[idx,go]=useState(0)
 const [error,fail]=useState(''),[message,notify]=useState(''),[dirty,mark]=useState(false),[confirm,ask]=useState(null)
 const input=useRef(null),panel=useRef(null)
 const active=draft?.rounds[idx],quiz=isQuiz(active?.kind)
 const reload=()=>{try{setSaved(readShelf())}catch{fail('Браузер запретил доступ к локальному хранилищу.')}}
 useEffect(()=>{
  reload()
  const overflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  const el=panel.current
  el.focus()
  window.addEventListener('storage',reload)
  return ()=>{document.body.style.overflow=overflow;window.removeEventListener('storage',reload)}
 },[])
 function top(){if(panel.current)panel.current.scrollTop=0}
 function edit(level,record=null){
  setEditing(record);go(0);fail('');notify('');ask(null);mark(false)
  setDraft(level?{title:level.title,rounds:level.rounds.map(r=>({...fresh(),...r}))}:null);top()
 }
 function back(){
  if(busy)return
  if(confirm){ask(null);return}
  if(!draft){close();return}
  if(dirty){ask('discard');return}
  edit(null)
 }
 function change(patch){mark(true);fail('');setDraft(prev=>({...prev,...patch}))}
 function update(patch){change({rounds:draft.rounds.map((r,i)=>i===idx?{...r,...patch}:r)})}
 function select(i){go(i);fail('');top()}
 function arrange(action){
  const a=draft.rounds.slice()
  if(action==='plus'||action==='copy'){
   if(a.length>=maxRounds)return
   const pos=action==='plus'?a.length:idx+1
   a.splice(pos,0,action==='plus'?fresh():{...active});select(pos)
  }else if(action==='delete'){
   if(a.length<2)return
   a.splice(idx,1);select(Math.min(idx,a.length-1))
  }else{
   const pos=idx+action
   if(pos<0||pos>=a.length)return
   a.splice(pos,0,...a.splice(idx,1));go(pos)
  }
  change({rounds:a})
 }
 function commit(level,previous){
  try{
   const key=previous?.key||prefix+crypto.randomUUID()
   if(previous&&localStorage.getItem(key)!==previous.raw){
    setEditing(null);fail('Уровень изменился в другой вкладке. Сохрани эту версию отдельной копией.');return
   }
   localStorage.setItem(key,JSON.stringify({time:Date.now(),level}))
  }catch{fail('Нет места или браузер запретил сохранение. Скачай уровень файлом.');return}
  reload();edit(null);notify('Уровень «'+level.title+'» сохранён на этом устройстве.')
 }
 function save(asFile=false){
  try{
   const level=validateLevel(draft)
   if(asFile)download(level);else commit(level,editing)
  }catch(e){
   const n=Number(e.message.match(/^Раунд (\d+)/)?.[1])
   if(n)go(n-1)
   fail(e.message);top()
  }
 }
 async function importFile(file){
  if(!file)return
  fail('');notify('')
  try{
   if(file.size>100000)throw Error('Слишком большой файл уровня.')
   const raw=JSON.parse(await file.text())
   if(raw?.format!=='mandarin-level'||raw.version!==1)throw Error('Выбери JSON, скачанный из «Моих уровней».')
   commit(validateLevel(raw.level),null)
  }catch(e){fail(e instanceof SyntaxError?'Не удалось прочитать файл уровня.':e.message)}
 }
 function remove(item){
  ask(null)
  try{
   if(localStorage.getItem(item.key)!==item.raw){reload();fail('Список изменился. Выбери уровень ещё раз.');return}
   localStorage.removeItem(item.key);reload();notify('Уровень удалён с устройства.')
  }catch{fail('Не удалось удалить уровень.')}
 }
 function icon(label,Icon,click,disabled=false){
  return <button className="lvIcon" title={label} aria-label={label} onClick={click} disabled={disabled||busy}><Icon size={19}/></button>
 }
 return <div className="lvShade" onKeyDown={e=>{if(e.key==='Escape')back()}}>
 <section tabIndex={-1} className="lvPanel" ref={panel} role="dialog" aria-modal="true" aria-label="Мои уровни">
 <div className="lvTop">{draft&&icon('К списку',ArrowLeft,back)}<h2>{!draft?'Мои уровни':editing?'Изменить уровень':'Новый уровень'}</h2>
 {draft&&<button className="lvGo" onClick={()=>save()}><Check/>Сохранить</button>}
 {!draft&&icon('Закрыть',X,back)}</div>
 {error&&<p role="alert" className="lvError">{error}</p>}
 {message&&<p role="status" className="lvDone">{message}</p>}
 {!draft?<div className="lvLibrary">
 <p>Уровни хранятся в этом браузере. Для другого устройства скачай файл и открой его через «Импорт».</p>
 <div className="lvBar"><button className="lvGo" onClick={()=>edit(blank())}><Plus/>Создать уровень</button>
 <button className="lvSoft" onClick={()=>input.current.click()}><Upload/>Импорт</button>
 <input hidden ref={input} type="file" accept=".json,application/json" onChange={e=>{importFile(e.target.files?.[0]);e.target.value=''}}/></div>
 {!saved.length&&<div className="lvEmpty"><Layers size={44}/><h3>С чего начнём?</h3><p>Собери с нуля или переделай четыре готовых раунда под свою компанию.</p><button className="lvSoft" onClick={()=>edit(example())}>Открыть пример</button></div>}
 {saved.map(item=><article className="lvTile" key={item.key}>
 <div className="lvTitle"><h3>{item.level.title}</h3><small>{roundCount(item.level.rounds.length)}</small></div>
 <div className="lvBar">
 <button disabled={busy} className="lvGo" onClick={()=>launch(item.level)}><Play/>{room?'Выбрать для комнаты':'Создать комнату'}</button>
 {test&&<button className="lvSoft" disabled={busy} onClick={()=>test(item.level)}><Bot/>С ботами</button>}
 {icon('Изменить',Pencil,()=>edit(item.level,item))}
 {icon('Скачать уровень',Download,()=>download(item.level))}
 {icon('Удалить',Trash2,()=>ask(item))}
 </div></article>)}
 <small>Друзья заходят по QR-коду. Только выбранный уровень передаётся в игровую комнату. Очистка данных сайта удалит локальные копии.</small>
 </div>:<>
 <label className="lvField">Название уровня<input value={draft.title} maxLength={48} placeholder="Например, Новый год у нас" onChange={e=>change({title:e.target.value})}/></label>
 <div className="lvGrid">
 <section className="lvList">
 <b>Раунды · {draft.rounds.length} / {maxRounds}</b>
 <div className="lvSteps">{draft.rounds.map((r,i)=><button key={i} aria-pressed={i===idx} onClick={()=>select(i)}><b>{i+1}</b><span>{levelKinds[r.kind]}<small>{r.text||'Новое задание'}</small></span></button>)}</div>
 <button className="lvSoft" disabled={draft.rounds.length>=maxRounds} onClick={()=>arrange('plus')}><Plus/>Ещё раунд</button>
 </section>
 <div className="lvRound">
 <div className="lvBar"><b>Раунд {idx+1}</b>
 {icon('Поднять',ChevronUp,()=>arrange(-1),!idx)}
 {icon('Опустить',ChevronDown,()=>arrange(1),idx===draft.rounds.length-1)}
 {icon('Дублировать',Copy,()=>arrange('copy'),draft.rounds.length>=maxRounds)}
 {icon('Удалить раунд',Trash2,()=>arrange('delete'),draft.rounds.length===1)}</div>
 <label className="lvField">Тип раунда<select value={active.kind} onChange={e=>update({kind:e.target.value})}>{Object.entries(levelKinds).map(([key,title])=><option value={key} key={key}>{title}</option>)}</select></label>
 <label className="lvField">{quiz?'Вопрос':'Задание'}<textarea rows={3} maxLength={150} value={active.text} onChange={e=>update({text:e.target.value})} placeholder={examples[active.kind]}/></label>
 {quiz?<><small>Отметь верный вариант. В игре порядок ответов перемешается.</small>
 {active.opts.map((v,i)=><div className="lvOption" key={i}>
 <button aria-label={'Верный ответ '+(i+1)} aria-pressed={active.correct===i} onClick={()=>update({correct:i})}>{active.correct===i?<Check/>:'АБВГ'[i]}</button>
 <input value={v} aria-label={'Вариант '+(i+1)} maxLength={44} placeholder={'Вариант '+(i+1)} onChange={e=>update({opts:active.opts.map((a,j)=>j===i?e.target.value:a)})}/>
 </div>)}
 <label className="lvField">Пояснение · по желанию<input maxLength={100} value={active.why} onChange={e=>update({why:e.target.value})}/></label></>:<small>Вместо @ появится ник случайного игрока.</small>}
 {active.kind==='meme'&&<div className="lvPhotos">{(photos.includes(active.photo)?photos:[active.photo,...photos]).map((id,i)=><button aria-pressed={id===active.photo} aria-label={templates[id]?.name||'Фото из сохранённого уровня'} key={id} onClick={()=>update({photo:id})}><img src={picture(id)} loading="lazy" alt=""/></button>)}</div>}
 <div className="lvBar"><button className="lvSoft" disabled={draft.rounds.length>=maxRounds} onClick={()=>arrange('plus')}><Plus/>Добавить раунд</button>
 {icon('Скачать уровень',Download,()=>save(true))}</div>
 </div></div></>}
 {confirm&&<div className="lvConfirm"><section><h3>{confirm==='discard'?'Выйти без сохранения?':'Удалить «'+confirm.level.title+'»?'}</h3>
 <div className="lvBar"><button className="lvSoft" onClick={()=>ask(null)}>Отмена</button><button className="lvGo" onClick={()=>confirm==='discard'?edit(null):remove(confirm)}>{confirm==='discard'?'Выйти':'Удалить'}</button></div></section></div>}
 </section></div>
}

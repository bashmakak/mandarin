import {useEffect,useState,useRef} from 'react'
import {Mic,Play,Square,Download} from 'lucide-react'
import {state,watch,lookup,phrase,cancelSpeech,generate} from './ded3.js'

export function VoiceStudio({level,round,auto,setAuto}){
 const [job,refresh]=useState(state),[found,setFound]=useState(new Map()),[playing,setPlaying]=useState(false)
 const sound=useRef(),key=phrase(round)
 const requested=[...new Set(level.rounds.map(phrase).filter(Boolean))]
 const missing=requested.filter(text=>!found.has(text))
 const record=found.get(key)
 useEffect(()=>watch(()=>refresh(state())),[])
 useEffect(()=>{
  let alive=true
  Promise.all(requested.map(async text=>[text,await lookup(text)])).then(entries=>{
   if(alive)setFound(new Map(entries.filter(([,value])=>value)))
  })
  return ()=>{alive=false}
 },[level,job.current,job.error])
 useEffect(()=>{
  if(!auto||!key||record||job.error)return
  const timer=setTimeout(()=>generate([round]),1800)
  return ()=>clearTimeout(timer)
 },[auto,key,record,job.error,round])
 useEffect(()=>{
  setPlaying(false)
  if(!record)return
  const url=URL.createObjectURL(record),a=new Audio(url)
  sound.current=a
  a.onended=()=>setPlaying(false)
  return ()=>{a.pause();URL.revokeObjectURL(url);sound.current=null}
 },[record])
 function listen(){
  const a=sound.current
  if(!a)return
  if(playing){a.pause();a.currentTime=0;setPlaying(false)}
  else{setPlaying(true);a.play().catch(()=>setPlaying(false))}
 }
 function download(){
  const a=document.createElement('a')
  a.href=sound.current.src;a.download='ded-moroz-'+(level.rounds.indexOf(round)+1)+'.wav';a.click()
 }
 return <div className="lvVoice">
  <div className="lvVoiceTop"><b><Mic size={17}/> Голос Деда</b><small>{requested.length-missing.length} из {requested.length} готово</small></div>
  {!key&&<small>{round.kind==='artist'?'Секретное задание остаётся на телефоне.':round.text.includes('@')?'Для записи замени @ на конкретное имя.':'Напиши вопрос выше.'}</small>}
  {job.current&&<small role="status">{job.message}{job.waiting>0?' · В очереди ещё '+job.waiting:''}</small>}
  {job.error&&<small role="alert">{job.error}</small>}
  <div className="lvBar">
   {record?<><button className="lvSoft" onClick={listen}>{playing?<Square/>:<Play/>}{playing?'Стоп':'Послушать'}</button><button className="lvSoft" onClick={download}><Download/> WAV</button></>:
    <button className="lvSoft" disabled={!key||!!job.current} onClick={()=>generate([round])}>Озвучить вопрос</button>}
   {job.current?<button className="lvSoft" onClick={()=>{setAuto(false);cancelSpeech()}}>Отменить</button>:
    missing.length>0&&(missing.length>1||record||!key)?<button className="lvSoft" onClick={()=>generate(level.rounds)}>Озвучить всё</button>:null}
  </div>
  <label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Автоматически после ввода</label>
  <small>{record?'Запись войдёт в файл уровня. В игре выбери «Дедушка».':'Первая загрузка ≈ 1,1 ГБ. Лучше на компьютере по Wi-Fi. Текст остаётся в браузере.'}</small>
 </div>
}

export function VoiceProgress({setAuto}){
 const [job,refresh]=useState(state)
 useEffect(()=>watch(()=>refresh(state())),[])
 if(!job.current&&!job.error)return null
 return <div className="lvVoice">
  <div className="lvVoiceTop">
   <b><Mic size={17}/> Голос Деда</b>
   <button className="lvSoft" onClick={()=>{setAuto(false);cancelSpeech()}}>{job.current?'Отменить':'Закрыть'}</button>
  </div>
  {job.current&&<small role="status">{job.message} Осталось заданий — {job.waiting+1}. Перед скачиванием уровня дождись окончания записи.</small>}
  {job.error&&<small role="alert">{job.error}</small>}
 </div>
}

import {useEffect,useRef,useState} from 'react'
import {Mic,Play,Square} from 'lucide-react'
import {editorPhrase,lookupQuestion} from './question-voice.js'
export function VoiceStudio({level,round,voice,auto,setAuto}){
 const phrase=editorPhrase(round),[stored,ready]=useState(false),[state,setState]=useState(''),[working,work]=useState(false)
 const life=useRef(0),cancel=useRef(false)
 useEffect(()=>{
  let alive=true
  life.current++;cancel.current=true
  ready(false);setState('');work(false)
  lookupQuestion(phrase).then(blob=>{if(alive)ready(!!blob)})
  return ()=>{alive=false;voice.stop()}
 },[phrase])
 useEffect(()=>()=>{life.current++;cancel.current=true},[])
 async function prepare(all=false){
  if(working||!phrase)return
  const token=++life.current
  cancel.current=false;work(true);setState('Готовлю исходный голос Деда №3…')
  const requested=all?[...new Set(level.rounds.map(editorPhrase).filter(Boolean))]:[phrase]
  let count=0
  for(const text of requested){
   if(cancel.current||token!==life.current)break
   if(await voice.prepareQuestion(text))count++;else{setAuto(false);break}
   if(token===life.current)setState('Готово '+count+' из '+requested.length)
  }
  if(token!==life.current)return
  const blob=await lookupQuestion(phrase)
  if(token!==life.current)return
  ready(!!blob);work(false)
  setState(cancel.current?'Подготовка остановлена.':count===requested.length?'Запись готова.':'Не удалось сохранить часть записей. Повтори запись.')
 }
 useEffect(()=>{
  if(!auto||!phrase||stored||working)return
  const timer=setTimeout(()=>prepare(),1800)
  return ()=>clearTimeout(timer)
 },[auto,phrase,stored])
 return <div className="lvVoice">
  <div className="lvQuestionHead"><b><Mic size={17}/> Озвучка вопроса · Дед №3</b>{stored&&<small>Запись готова</small>}</div>
  {!phrase?<small>{round.kind==='artist'?'Секретное задание не озвучивается.':round.text.includes('@')?'Имя игрока подставится во время игры.':'Напиши вопрос выше.'}</small>:<>
   <div className="lvBar">
    <button className="lvSoft" disabled={!voice.enabled||!stored} onClick={()=>voice.preview?voice.stop():voice.previewQuestion(phrase)}>{voice.preview?<Square/>:<Play/>}{voice.preview?'Стоп':'Прослушать вопрос'}</button>
    <button className="lvSoft" disabled={working||stored} onClick={()=>prepare()}>Озвучить вопрос</button>
    {working?<button className="lvSoft" onClick={()=>{cancel.current=true;setAuto(false);voice.cancelQuestion()}}>Остановить очередь</button>:<button className="lvSoft" onClick={()=>prepare(true)}>Озвучить всё</button>}
   </div>
   <label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Автоматически после ввода</label>
   {(working&&voice.questionProgress||state)&&<small role="status">{working&&voice.questionProgress||state}</small>}
   {voice.error&&<small role="alert">{voice.error}</small>}
   {!voice.enabled&&<small>Диктор выключен в настройках звука.</small>}
   <small>{stored?'Запись переносится вместе с файлом уровня.':'Исходный Дед №3 (Qwen) работает локально, бесплатно. При первом запуске загрузится около 1,1 ГБ; лучше в Chrome на компьютере.'}</small>
  </>}
 </div>
}

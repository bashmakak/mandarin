import {useEffect,useRef,useState} from 'react'
import {Mic,Play,Square,Upload} from 'lucide-react'
import {editorPhrase,lookupQuestion} from './question-voice.js'
import {connectIvan,disconnectIvan,ivanConnected,ivanRemaining} from './ivan-voice.js'
export function VoiceStudio({level,round,voice,auto,setAuto}){
 const phrase=editorPhrase(round),[stored,ready]=useState(false),[state,setState]=useState(''),[working,work]=useState(false)
 const [connected,setConnected]=useState(ivanConnected),[code,setCode]=useState(''),[connecting,setConnecting]=useState(false)
 const life=useRef(0),cancel=useRef(false),fileInput=useRef(null)
 useEffect(()=>{
  let alive=true
  life.current++;cancel.current=true
  ready(false);setState('');work(false)
  lookupQuestion(phrase).then(blob=>{if(alive)ready(!!blob)})
  return ()=>{alive=false;voice.stop()}
 },[phrase])
 useEffect(()=>()=>{life.current++;cancel.current=true},[])
 async function connect(){
  setConnecting(true);setState('Проверяю доступ…')
  try{await connectIvan(code);setCode('');setConnected(true);setState('Иван Иванович подключён. Запись платная по тарифу ElevenLabs.')}
  catch(e){setState(e.message);setConnected(false)}
  finally{setConnecting(false)}
 }
 function disconnect(){disconnectIvan();setConnected(false);setAuto(false);cancel.current=true;setState('Запись отключена.')}
 async function prepare(all=false,automatic=false){
  if(working||!connected||(!all&&!phrase))return
  const token=++life.current
  cancel.current=false;work(true);setState('Проверяю готовые записи…')
  const requested=all?[...new Set(level.rounds.map(editorPhrase).filter(Boolean))]:[phrase]
  const missing=[]
  for(const text of requested){if(cancel.current||token!==life.current)return;if(!await lookupQuestion(text))missing.push(text)}
  if(cancel.current||token!==life.current)return
  if(!missing.length){ready(!!await lookupQuestion(phrase));work(false);setState('Все записи готовы.');return}
  const chars=missing.reduce((n,text)=>n+text.length,0)
  if(chars>ivanRemaining()){work(false);setState('Лимит этой сессии исчерпан. Подключись заново для дополнительной записи.');return}
  if(!automatic&&!window.confirm('Записать Иваном Ивановичем '+missing.length+' вопрос(ов)? '+chars+' символов будут отправлены в ElevenLabs. Сервис спишет кредиты по твоему тарифу.')){work(false);setState('Запись отменена.');return}
  let count=0
  setState('Готовлю озвучку…')
  for(const text of missing){
   if(cancel.current||token!==life.current)break
   if(await voice.prepareQuestion(text))count++;else{setAuto(false);break}
   if(token===life.current)setState('Готово '+count+' из '+missing.length)
  }
  if(token!==life.current)return
  const blob=await lookupQuestion(phrase)
  if(token!==life.current)return
  ready(!!blob);work(false)
  setState(cancel.current?'Подготовка остановлена.':count===missing.length?'Запись готова.':'Не удалось сохранить часть записей. Автозапись остановлена.')
 }
 useEffect(()=>{
  if(!auto||!connected||!phrase||stored||working)return
  const timer=setTimeout(()=>prepare(false,true),4000)
  return ()=>clearTimeout(timer)
 },[auto,connected,phrase,stored])
 async function attach(e){
  const file=e.target.files?.[0];e.target.value=''
  if(!file||!phrase||working)return
  if(!window.confirm('Это запись текущего вопроса голосом Ивана Ивановича? Она заменит ранее сохранённую запись.'))return
  const token=++life.current;work(true);setState('Сохраняю запись…')
  const ok=await voice.attachQuestion(phrase,file)
  if(token!==life.current)return
  work(false);ready(!!await lookupQuestion(phrase));setState(ok?'Запись готова.':'Не удалось загрузить запись.')
 }
 function autoChange(checked){
  if(checked&&!window.confirm('Автозапись будет отправлять новые тексты вопросов в ElevenLabs и расходовать кредиты. Включить до выхода из конструктора?'))return
  setAuto(checked)
 }
 return <div className="lvVoice">
  <div className="lvQuestionHead"><b><Mic size={17}/> Иван Иванович · озвучка вопроса</b>{stored&&<small>Запись готова</small>}</div>
  {!phrase?<small>{round.kind==='artist'?'Секретное задание не озвучивается.':round.text.includes('@')?'Вопрос с подстановкой имени останется на экране.':'Напиши вопрос выше.'}</small>:<>
   <div className="lvBar">
    <button className="lvSoft" disabled={!voice.enabled||!stored} onClick={()=>voice.preview?voice.stop():voice.previewQuestion(phrase)}>{voice.preview?<Square/>:<Play/>}{voice.preview?'Стоп':'Прослушать вопрос'}</button>
    <button className="lvSoft" disabled={!connected||working||stored} onClick={()=>prepare()}>Озвучить вопрос</button>
    {working?<button className="lvSoft" onClick={()=>{cancel.current=true;setAuto(false)}}>Остановить очередь</button>:<button className="lvSoft" disabled={!connected} onClick={()=>prepare(true)}>Озвучить всё</button>}
    <input ref={fileInput} hidden type="file" accept="audio/*,.wav,.mp3" onChange={attach}/>
    <button className="lvSoft" disabled={working} onClick={()=>fileInput.current?.click()}><Upload size={15}/> Загрузить запись</button>
   </div>
   {connected?<div className="lvBar"><label><input type="checkbox" checked={auto} onChange={e=>autoChange(e.target.checked)}/> Автоматически после ввода</label><button className="lvSoft" onClick={disconnect}>Отключить запись</button></div>:<details><summary>Подключить запись Иваном Ивановичем</summary><label className="lvField">Личный код доступа (не ключ ElevenLabs)<input type="password" autoComplete="off" value={code} onChange={e=>setCode(e.target.value)} placeholder="Код доступа к записи"/></label><button className="lvSoft" disabled={connecting||code.trim().length<32} onClick={connect}>{connecting?'Проверяю…':'Подключить'}</button><small>Платная запись работает только после подключения закрытого сервиса. Готовые записи можно загрузить бесплатно.</small></details>}
   {state&&<small role="status">{state}</small>}
   {voice.error&&<small role="alert">{voice.error}</small>}
   {!voice.enabled&&<small>Диктор выключен в настройках звука.</small>}
   <small>{stored?'Запись переносится вместе с файлом уровня.':'Старые записи другим голосом не используются. В игре вопрос без записи отображается без озвучки.'}</small>
  </>}
 </div>
}

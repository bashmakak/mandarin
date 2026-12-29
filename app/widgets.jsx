'use client'
import {Record} from './props.jsx'
import {Face,SantaBot} from './cast.jsx'
import {useVoice,narrators} from './sound.js'
import {useRef,useState,useEffect} from 'react'
import {Undo2,Trash2,Eraser,Check,Pause,Play,SkipForward,Volume2,Mic,Music2,AudioLines,CircleHelp,Trophy} from 'lucide-react'
import {createPlaylist,songs} from '../lib/playlist.js'

function AudioSwitch({name,on,toggle,icon,disabled=false}){
 return <button className="audioSwitch" type="button" role="switch" disabled={disabled} aria-label={name} aria-checked={on} onClick={toggle}>
  {icon}{name}<span aria-hidden="true">{on?'Вкл':'Выкл'}</span><i/>
 </button>
}
export function useMusic(active,warm){
 const player=useRef(null),[state,set]=useState({playing:false,volume:.1,enabled:false,index:0})
 const voice=useVoice(player)
 const [example,edit]=useState('Алло, это Дед Мороз. А вы точно заказали сорок килограммов горошка?')
 voice.musicOn=state.enabled&&state.volume>0
 voice.musicLevel=state.volume
 voice.startAir=()=>{const old=state.index;player.current?.select(4);return ()=>player.current?.select(old)}
 const {playing,index,volume,enabled,blocked,error}=state
 useEffect(()=>{
  let storage
  try{storage=window.localStorage}catch{}
  const instance=createPlaylist(new Audio(),storage,set)
  player.current=instance
  return ()=>{instance.destroy();player.current=null}
 },[])
 useEffect(()=>{
  const p=player.current
  const allowed=active&&!new URLSearchParams(location.search).has('r')
  p.active(allowed)
  if(!allowed){voice.stop();return}
  // Touch release covers iOS. The same handlers allow recovery after a call or interruption.
  function resume(e){
   if(e.target?.closest?.('[data-quiet]')||document.hidden)return
   if(!e.target?.closest?.('.soundPanel'))p.retry()
   voice.unlock()
  }
  const events=['pointerdown','pointerup','touchend','click','keydown','keyup','pageshow','focus']
  events.forEach(event=>window.addEventListener(event,resume,{capture:true,passive:true}))
  document.addEventListener('visibilitychange',resume)
  return ()=>{events.forEach(event=>window.removeEventListener(event,resume,true));document.removeEventListener('visibilitychange',resume)}
 },[active])
 useEffect(()=>{
  if(warm&&voice.enabled){
   if(voice.short&&voice.winners)voice.prepareWinner()
   if(voice.questions||(!voice.short&&voice.names))voice.prepareAddress()
  }
 },[warm,voice.enabled,voice.names,voice.short,voice.questions,voice.winners])
 function dialog(){
  return <div className="soundPanel">
   <h2>Звук</h2>
   <section className="turntable">
    <AudioSwitch name="Музыка" icon={<Music2/>} on={enabled} toggle={()=>player.current.enable(!enabled)}/>
    <div className="playlistRow"><Record playing={playing&&enabled&&volume>0}/>
     <select disabled={!enabled} aria-label="Трек" value={index} onChange={e=>player.current.select(+e.target.value)}>
      {songs.map((song,i)=><option value={i} key={song}>{song}</option>)}
     </select>
     <button className="circle" aria-label="Следующий трек" disabled={!enabled} onClick={()=>player.current.select((index+1)%songs.length)}><SkipForward size={18}/></button>
    </div>
    <label className="volumeRow"><Volume2 size={20}/><input aria-label="Громкость музыки" type="range" min="0" max="1" step=".01" disabled={!enabled} value={volume} onChange={e=>player.current.level(+e.target.value)}/><output>{Math.round(volume*100)}%</output></label>
    {enabled&&(error||blocked)&&<button className="audition" onClick={()=>player.current.retry()}>{error?'Повторить загрузку':'Запустить музыку'}</button>}
   </section>
   <section>
    <AudioSwitch name="Диктор" icon={<Mic/>} on={voice.enabled} toggle={voice.toggle}/>
    <div role="group" aria-label="Голос озвучки" className="actors">{narrators.map(n=>
     <button key={n.id} aria-pressed={voice.actor===n.id} onClick={()=>voice.select(n.id)}>
      <span aria-hidden="true">{n.id==="santa"?<SantaBot/>:<Face n={n.id==="grandpa"?0:6}/>}</span><b>{n.title}</b>{voice.actor===n.id&&<Check size={18}/>}
     </button>)}</div>
    <button className="audition" disabled={!voice.enabled} onClick={voice.listen}>{voice.preview?<Pause size={17}/>:<Play size={17}/>} {voice.preview?'Остановить пример':'Прослушать голос'}</button>
    <AudioSwitch name="Вопросы" icon={<CircleHelp/>} disabled={!voice.enabled} on={voice.questions} toggle={voice.toggleQuestions}/>
    {voice.short?<AudioSwitch name="Лучший ответ" icon={<Trophy/>} disabled={!voice.enabled} on={voice.winners} toggle={voice.toggleWinners}/>:<label className="reader"><input type="checkbox" disabled={!voice.enabled} checked={voice.names} onChange={voice.toggleNames}/> Читать ответы один раз, без имён</label>}
    {!voice.enabled&&<small>Включи диктора, чтобы настроить озвучку.</small>}
    {voice.enabled&&!voice.short&&<small>Для озвучки только лучшего ответа выбери голос «Дедушка».</small>}
    {!voice.short&&voice.enabled&&voice.names&&<details className="sampleText"><summary onClick={()=>voice.prepareAddress()}>Проверить на своей фразе</summary>
     <textarea aria-label="Фраза для диктора" value={example} maxLength={96} onChange={e=>edit(e.target.value)}/>
     <button className="audition" disabled={!example.trim()} onClick={()=>voice.tryLine(example.trim())}>{voice.preview?'Остановить':'Прочитать вслух'}</button>
     <small role="status">{voice.sampleState}</small>
    </details>}
    {voice.error&&<small role="alert">{voice.error}</small>}
   </section>
   <details><summary>Музыка и озвучка</summary><small>Kevin MacLeod · <a href="https://incompetech.com/music/royalty-free/" target="_blank" rel="noreferrer">incompetech.com</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Записи сжаты для сайта.<br/>Дедушка · ElevenLabs, Иван Иванович.<br/>Другие голоса · <a href="https://github.com/snakers4/silero-models">Silero v5_ru</a> · синтез, обработка тембра и громкости · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.</small></details>
  </div>
 }
 function settings(open){
  return <button className={'circle mixer'+(blocked?' soundLocked':'')} aria-label="Настройки звука" title={blocked?'Коснись экрана для звука':playing&&enabled&&volume?'Сейчас играет '+songs[index]:'Настройки звука'} onClick={open}>
   <AudioLines/>{playing&&enabled&&volume>0&&<i/>}
  </button>
 }
 return {settings,dialog,voice,blocked:blocked&&enabled&&volume>0}
}
export function QR({url}){
 const [path,put]=useState(null)
 useEffect(()=>{let off=false
 function render(){if(off||!window.QRCode)return
 const q=new window.QRCode(-1,0);q.addData(url);q.make();let size=q.getModuleCount(),d=''
 for(let i=0;i<size;i++)for(let j=0;j<size;j++)if(q.isDark(i,j))d+='M'+j+' '+i+'h1v1h-1Z'
 put({size:size+8,d})}
 if(window.QRCode)render()
 else{let scr=document.createElement('script');scr.onload=render;scr.src='./public/qr.js';document.head.appendChild(scr)}
 return ()=>{off=true}
 },[url])
 return <svg className="qr" viewBox={'-4 -4 '+(path?.size||1)+' '+(path?.size||1)} shapeRendering="crispEdges" role="img" aria-label={'Войти по QR-коду '+url}><path fill="#150e29" d={path?.d||''}/></svg>
}
const colors=['#241935','#f93a50','#ff9413','#ffdd32','#1cbb77','#2b85ff','#ae47ed','#ffffff']
function draw(ctx,[a,b,x,y,...rest]){
 ctx.fillStyle=ctx.strokeStyle=colors[a];ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=b;ctx.beginPath();ctx.arc(x,y,b/2,0,Math.PI*2);ctx.fill()
 ctx.beginPath();ctx.moveTo(x,y)
 for(let i=0;i<rest.length;i+=2)ctx.lineTo(rest[i],rest[i+1]);ctx.stroke()
}
export function Pic({data}){
 const ref=useRef()
 useEffect(()=>{let ctx=ref.current.getContext('2d');ctx.clearRect(0,0,480,320);data.forEach(s=>draw(ctx,s))},[data])
 return <canvas className="pic" ref={ref} width="480" height="320" aria-label="Рисунок участника"/>
}
export function Sketch({send,busy,turn}){
 const ref=useRef(),hist=useRef([]),live=useRef(null)
 const [confirm,ask]=useState(false),[eraser,erase]=useState(22)
 const cache='drawing:'+turn
 function persist(){
  try{if(hist.current.length)sessionStorage.setItem(cache,JSON.stringify(hist.current));else sessionStorage.removeItem(cache)}catch{}
 }
 useEffect(()=>{
  try{
   const saved=JSON.parse(sessionStorage.getItem(cache))
   if(Array.isArray(saved)&&saved.length){hist.current=saved;rewrite()}
   for(const key of Object.keys(sessionStorage))if(key.startsWith('drawing:')&&key!==cache)sessionStorage.removeItem(key)
  }catch{}
 },[turn])
 const [color,pick]=useState(0),[b,brush]=useState(11),[size,sz]=useState(0),[full,limit]=useState(false)
 function rewrite(){let ctx=ref.current.getContext('2d');ctx.clearRect(0,0,480,320);hist.current.forEach(s=>draw(ctx,s));sz(hist.current.length);limit(false);ask(false);persist()}
 function pos(e){let r=ref.current.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(480,(e.clientX-r.left)*480/r.width))),Math.round(Math.max(0,Math.min(320,(e.clientY-r.top)*320/r.height)))]}
 function finish(){live.current=null;sz(hist.current.length);persist()}
 return <div className="toolbox">
 <canvas ref={ref} className="pic paint" aria-label="Поле для рисования" width="480" height="320"
 onPointerDown={e=>{ask(false);if(live.current||hist.current.length>=158||JSON.stringify(hist.current).length>18850){limit(true);return}e.currentTarget.setPointerCapture(e.pointerId);let s=[color,color===7?eraser:b,...pos(e)];hist.current.push(s);live.current={id:e.pointerId,s};draw(ref.current.getContext('2d'),s)}}
 onPointerMove={e=>{if(!live.current||e.pointerId!==live.current.id)return;let s=live.current.s,[x,y]=pos(e),[px,py]=s.slice(-2);if(Math.hypot(x-px,y-py)<2)return;if(JSON.stringify(hist.current).length>18850){limit(true);finish();return}s.push(x,y);draw(ref.current.getContext('2d'),[s[0],s[1],px,py,x,y])}}
 onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}/>
 <div className="bar">{colors.map((col,i)=><button key={col} aria-label={['Чёрный','Красный','Оранжевый','Жёлтый','Зелёный','Синий','Фиолетовый','Ластик'][i]} style={{background:col}} className={i===color?'selected':''} onClick={()=>pick(i)}>{i===7?<Eraser/>:i===color?<Check color="white"/>:null}</button>)}</div>
 <div className="bar width">{[5,11,22].map(w=><button key={w} className={w===(color===7?eraser:b)?'selected':''} aria-label={'Кисть '+w} onClick={()=>(color===7?erase:brush)(w)}><i style={{width:w,height:w}}/></button>)}<button aria-label="Отменить" disabled={!size||busy} onClick={()=>{hist.current.pop();rewrite()}}><Undo2/></button><button aria-label="Очистить" disabled={!size||busy} onClick={()=>ask(!confirm)}><Trash2/></button></div>
 {confirm&&<div className="clearDraw"><button onClick={()=>ask(false)}>Оставить</button><button onClick={()=>{hist.current=[];rewrite()}}>Стереть всё</button></div>}
 {full&&<small>Холст заполнен. Можно отменить штрих или отправить рисунок.</small>}
 <button disabled={!size||busy} className="primary" onClick={()=>send(hist.current.map(stroke=>stroke.slice()))}>Отправить рисунок</button></div>
}

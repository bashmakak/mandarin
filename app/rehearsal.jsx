import {useEffect,useState} from 'react'
import {ChevronLeft,ChevronRight,Pause,Play,RotateCcw,Volume2,X} from 'lucide-react'
import {Performer,Footlights} from './ded.jsx'
import {DealArt} from './deal.jsx'
import {Scene} from './cast.jsx'
const acts=[
 ['Приветствие','hello',2.4,'Так, а кто мне сказал, что тут дресс-код?'],
 ['Вопрос залу','mic',5,'Кто из вас сказал «я на пять минут» и уже успел прописаться?'],
 ['Ждём последний ответ','nap',4.5,'Я не спал. Я просто очень медленно моргнул.'],
 ['Пять секунд','clock',5,'Пять секунд! Сейчас принимаю даже опечатки.'],
 ['Добавили время','rewind',2.1,'Кто-то выпросил ещё десять секунд. Ладно.'],
 ['Читаем ответы','inspect',2.8,'Так. С первого раза я прочитал совсем другое.'],
 ['Подсчёт голосов','drum',2.5,'Секунду, я тут на пальцах. А я в варежках.'],
 ['Победившая реплика','glasses',5,'Я сказал, что буду через пять минут. Я не говорил, с какого момента их считать.'],
 ['Единогласно','tumble',2.65,'Вот это вы сговорились!'],
 ['Рисовашка','paint',3,'Что это такое, я уже понял. А где у него голова?'],
 ['Фотоплёнка','camera',2.8,'Так, эту в семейный чат не отправляем.'],
 ['Реакция зала','laugh',1.8,'Дайте отдышаться. У меня борода съехала.'],
 ['Никто не угадал','stare',2.5,'Кстати, я тоже не угадал.'],
 ['Награждение','cheer',2.6,'Победителю достаётся право забрать салат вместе с миской.'],
 ['Обращение','letter',3.6,'Дорогие друзья! В этом году я желаю вам только одного.'],
 ['Тост','toast',4,'Чтобы первого января все фотографии остались у нас.'],
 ['Варианты ответов','deal',4,'Какой подарок я достану из мешка, если вы угадаете ответ?']
]
export default function Rehearsal({voice,exit}){
 const deal=new URLSearchParams(location.search).get('scene')==='deal'
 const [index,show]=useState(deal?acts.length-1:0),[auto,setAuto]=useState(()=>!deal&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [title,pose,seconds,line]=acts[index]
 const [take,restart]=useState(0),[error,warn]=useState('')
 function go(i,play=false){
  voice.stop();warn('');show((i+acts.length)%acts.length);restart(n=>n+1);setAuto(play)
 }
 useEffect(()=>{
  if(!auto)return
  const timer=setTimeout(()=>go(index+1,true),seconds*1000)
  return ()=>clearTimeout(timer)
 },[index,take,auto])
 useEffect(()=>()=>{voice.stop();voice.pause(false)},[])
 function sample(){
  setAuto(false)
  if(!voice.enabled){voice.toggle();return}
  warn('');voice.unlock();voice.pause(false)
  if(voice.talking.current){voice.stop();return}
  voice.readAddress(line,1,()=>warn('Голос не загрузился. Попробуй ещё раз.'),65)
  restart(n=>n+1)
 }
 return <div className="shell rehearsal">
  <Scene/>
  <header><span>МАНДАРИНОВЫЙ ЗАМЕС</span><button aria-label="К игре" className="circle" onClick={exit}><X/></button></header>
  <main>
   <div className="snowRing">{pose==='deal'?<DealArt key={take} voice={voice}/>:<svg viewBox="-52 -26 436 472" aria-label="Дед Мороз на сцене" role="img">
    <Footlights/><Performer key={take} pose={pose} voice={voice}/>
   </svg>}</div>
   <section><b>ДЕД МОРОЗ · {index+1} / {acts.length}</b><h1>{title}</h1>
   <div className="tryMoves"><button className="circle" aria-label="Назад" onClick={()=>go(index-1)}><ChevronLeft/></button>
   <button className="primary" onClick={()=>auto?setAuto(false):go(index,true)}>{auto?<Pause/>:<Play/>}{auto?'Вручную':'Автопоказ'}</button>
   <button className="circle" aria-label="Дальше" onClick={()=>go(index+1)}><ChevronRight/></button></div>
   <div className="replayRow"><button className="tape" onClick={sample}><Volume2 size={20}/>{!voice.enabled?'Включить голос':voice.reading?'Остановить':voice.talking.current?'Отменить':'Дать слово'}</button><button className="tape" onClick={()=>go(index)}><RotateCcw size={19}/>Повторить</button></div>
   <select aria-label="Выбрать сцену" value={index} onChange={e=>go(+e.target.value)}>{acts.map(([name],i)=><option key={i} value={i}>{name}</option>)}</select>
   {error&&<p role="status">{error}</p>}
   </section>
  </main>
 </div>
}

import {useState,useRef,useEffect} from 'react'
import {createPortal} from 'react-dom'
import {SlidersHorizontal,Minus,Plus,Check,X,Repeat2,MessageSquareQuote,Drama,LockKeyhole,ArrowRight,Trophy} from 'lucide-react'
import {allKinds,selection,specials} from '../lib/mix.js'
import {roundCount} from '../lib/levels.js'
import {Host} from './show.jsx'

const icons={switcheroo:MessageSquareQuote,hidden:LockKeyhole,echo:Repeat2,bluff:Drama}
const help={
 switcheroo:'Ответь честно. Другому игроку достанется твоя фраза, и он придумает к ней новый вопрос.',
 hidden:'Сначала все отвечают на простое задание. Настоящий вопрос откроется при голосовании.',
 echo:'Сыграем с удачной репликой из прошлого раунда. Если таких ещё нет, напишем заготовки вместе.',
 bluff:'Сочини правдоподобный ответ. Потом найди среди выдумок настоящий.'
}
export function MixButton({s,apply,busy}){
 const [open,set]=useState(false)
 const kinds=s.kinds||allKinds
 const mix=s.mode==='mix'
 return <><button className="mixPicker" disabled={busy} onClick={()=>set(true)}>
  <SlidersHorizontal size={19}/><span>{mix?(kinds.length===1?selection[kinds[0]]:'Типы раундов · '+kinds.length):'Длина игры'}</span><b>{roundCount(s.length)}</b>
 </button>{open&&createPortal(<MixSheet {...{mix,kinds,apply}} count={s.length} close={()=>set(false)}/>,document.body)}</>
}
function MixSheet({mix,kinds,count,apply,close}){
 const [length,setLength]=useState(count),[items,choose]=useState(kinds)
 const ref=useRef()
 useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[])
 const toggle=k=>choose(items.includes(k)?items.filter(t=>t!==k):[...items,k])
 const valid=length>=1&&length<=21&&Number.isInteger(length)&&(!mix||items.length)
 return <dialog ref={ref} className="mixSheet" aria-label="Настроить партию" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
  <div className="mixShell">
   <div className="mixHead"><h2>Настроить партию</h2><button className="circle" aria-label="Закрыть" onClick={close}><X/></button></div>
   <div className="mixScroll">
    <div className="mixCount"><b>Раунды <small>от 1 до 21</small></b><button aria-label="Уменьшить" disabled={length<=1} onClick={()=>setLength(Math.min(21,length-1))}><Minus/></button>
    <input type="number" min="1" max="21" step="1" inputMode="numeric" aria-label="Количество раундов" value={length} onFocus={e=>e.target.select()} onChange={e=>setLength(e.target.value===''?'':Number(e.target.value))}/>
    <button aria-label="Увеличить" disabled={length>=21} onClick={()=>setLength(Math.max(1,Number(length)+1))}><Plus/></button></div>
    {mix&&<>
     <div className="mixLinks"><b>В игре · {items.length}</b><button onClick={()=>choose(allKinds)}>Все</button><button onClick={()=>choose(Object.keys(specials))}>Только новые</button><button onClick={()=>choose([])}>Снять все</button></div>
     <div className="mixGrid">{allKinds.map(k=>{
      const Icon=icons[k],on=items.includes(k)
      return <button key={k} aria-pressed={on} onClick={()=>toggle(k)}><i>{on&&<Check size={16} strokeWidth={4}/>}</i><span>{Icon&&<Icon size={18}/>} {selection[k]}</span>{Icon&&<small>{help[k]}</small>}</button>
     })}</div>
    </>}
   </div>
   <div className="mixFoot"><small>{!valid?mix&&!items.length?'Оставь хотя бы один тип':'Введи целое число от 1 до 21':!mix?'После игры — общее обращение':items.length===1?'Вся партия в одном режиме':length<items.length?'Случайный выбор из отмеченных типов':'Сначала каждый тип по разу, затем новые задания'}</small>
   <button className="primary" disabled={!valid} onClick={()=>{apply({length,kinds:items});close()}}>Готово{valid?' · '+roundCount(length):''}</button></div>
  </div>
 </dialog>
}
const prompts={switcheroo:'Ответь как есть. Другой игрок подменит вопрос.',hidden:'Запиши первое, что пришло в голову. Подвох узнаешь потом.',bluff:'Придумай ложь, в которую поверят остальные.',echo:'Придумай продолжение шутки.'}
export function TwistRound({s,voice,hold,send,busy}){
 const [value,set]=useState('')
 const {stage,kind,pool,screen}=s,show=stage==='show',vote=stage==='vote',bluff=kind==='bluff',rewrite=stage==='rewrite'
 const Icon=icons[kind],name=id=>s.players.find(p=>p.id===id)?.name
 const total=s.players.filter(p=>p.expected).length,ready=s.players.filter(p=>p.ready).length
 const top=Math.max(0,...pool.map(e=>e.votes||0))
 const caption=show?(bluff?'Разоблачение':top?(pool.filter(e=>e.votes===top).length>1?'Ничья':'Выбор зала'):'Без голосов'):vote?(bluff?'Найди правду':'Выбери лучшее'):rewrite?'Подмени вопрос':stage==='seed'?'Разогрев':screen?'Пишем ответы':'Твой ход'
 const instruction=rewrite&&!screen&&!s.eligible?'На этот раз тебе не досталась фраза. Скоро голосование.':vote?(bluff?'За правду +500. За каждого, кто купился на твою версию, +250.':'За каждый голос +100 очков.') :rewrite?(screen?'На телефонах чужие ответы. К каждому нужен новый вопрос.':'Напиши вопрос, с которым этот ответ станет смешнее.') :stage==='seed'?'Одна случайная фраза попадёт в задание.':screen&&kind==='switcheroo'?'Отвечайте честно. Потом ваши ответы попадут к другим игрокам.':prompts[kind]
 return <section className={'round twist '+kind+(pool.length>8?' crowded':'')}>
  {voice&&<Host s={s} voice={voice} hold={hold}/>}
  <div className="twTop"><b><Icon size={20}/>{s.idx+1} · {specials[kind]}</b><span>{caption}{vote&&screen?' · '+ready+' / '+total:''}</span></div>
  {s.quote&&<div className="twQuote"><small>{s.from!=null?'Из раунда №'+(s.from+1):'Из вашего чата'}</small>«{s.quote}»</div>}
  {s.line&&<div className="twQuote"><small>Чужой ответ</small>«{s.line}»</div>}
  {show&&s.original&&<p className="twWas">{'Задание было'} · {s.original}</p>}
  <h1>{show&&kind==='switcheroo'?'А вот что спросили на самом деле':s.question}</h1>
  {show&&s.note&&<p className="twWas">{s.note} <a href={s.url} target="_blank" rel="noopener noreferrer">Источник</a></p>}
  {!show&&<p className="twInfo">{instruction}</p>}
  {pool.length>0&&<div className="twCards" style={{'--n':pool.length>9?4:pool.length>4?3:2}}>
   {pool.map(e=>{
    const win=show&&(bluff?e.truth:top>0&&e.votes===top)
    const picked=s.sent&&s.mine===e.num
    return <button key={e.num} className={(win?'twWin ':'')+(picked?'twPicked':'')} data-mine={!!e.mine&&!show} disabled={screen||!vote||s.sent||e.mine||!s.eligible||busy} onClick={()=>send(e.num)}>
     <span><i>{e.num+1}</i>{e.data}</span>
     {e.line&&<strong>«{e.line}»</strong>}
     {show&&e.original&&<small className="twOriginal">Было · {e.original}</small>}
     {show?<small>{win&&<Trophy size={16}/>}{e.truth?'Правда':e.authors.map(name).join(' и ')||'Блеф игры'}{e.owner?' · ответ — '+name(e.owner):''} · {bluff&&!e.truth?'Поверили · '+e.votes:e.votes+' '+(e.votes===1?'голос':e.votes>=2&&e.votes<=4?'голоса':'голосов')}{picked?' · Твой выбор':''}</small>:e.mine||picked?<small>{e.mine?'Твоё':'Твой выбор'}</small>:null}
    </button>
   })}
  </div>}
  {!screen&&!vote&&!show&&s.eligible&&!s.sent&&<form className="answer" onSubmit={e=>{e.preventDefault();if(!busy&&value.trim())send(value)}}>
   <textarea maxLength={s.limit} aria-label="Твой ответ" placeholder={rewrite?'Новый вопрос…':bluff?'Твоя версия…':'Твой ответ…'} value={value} onChange={e=>set(e.target.value)}/>
   <small>{value.length} / {s.limit}</small><button className="primary" disabled={busy||!value.trim()}>Отправить <ArrowRight size={20}/></button>
  </form>}
  {!screen&&!show&&s.sent&&<p className="twSent"><Check/>{vote?'Голос принят':'Принято · '+s.mine}</p>}
  {show&&!pool.length&&<p>Никто не успел. Идём дальше!</p>}
  {!show&&!(vote&&screen)&&<div className="readyline">{vote?'Голосов':'Готово'} · {ready} / {total}</div>}
  {show&&!screen&&<p className="twSent">+{s.players.find(p=>p.id===s.id)?.gain||0} за раунд</p>}
 </section>
}

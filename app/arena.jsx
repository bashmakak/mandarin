import {useState,useEffect,useRef} from 'react'
import {Crown,Heart,Check} from 'lucide-react'
import {Face} from './cast.jsx'
import {Performer} from './ded.jsx'
import {Host} from './show.jsx'

const letters='АБВ'
const title={stand:'Стендап',duel:'Дуэль',comic:'Комикс'}
const player=(s,id)=>s.players.find(p=>p.id===id)
const sign=n=>n>0?'+'+n:String(n)
function Master({voice,paused,speed}){
 return <svg className="emcee" viewBox="0 -6 345 416" aria-hidden="true">
 <ellipse cx="169" cy="391" rx="149" ry="14" fill="#360e3d66"/>
 <Performer voice={voice} paused={paused} pose="present" speaking={voice?.reading!=null} pace={speed||1}/>
 <g stroke="#211337" strokeWidth="6" strokeLinecap="round" fill="#a090c4">
 <path d="M288 393L267 202M262 391h53"/>
 <g transform="translate(254 161) rotate(-17)">
 <rect x="-20" y="12" width="40" height="45" rx="14"/><rect x="-31" y="-36" width="62" height="81" rx="25" fill="#eee7ff"/>
 <path d="M-13-15h26m-26 14h26m-26 14h26"/><circle cy="30" r="5" stroke="none" fill="#f34160"/>
 </g></g></svg>
}
// Change the set with the situation, keeping the speaking character independent of the author.
function Panel({s}){
 const k=s.question.toLowerCase(),drive=/такси|водител|вождени|дорог|маршрут|автобус/.test(k),
 food=/картош|ресторан|готовить|блюдо/.test(k),call=/телефон|камер|реакци|профил|банк|созвон/.test(k)
 const other=/другой дед/.test(k)?0:food?10:drive?6:call?9:3
 return <div className={'toon '+(drive?'road':food?'diner':call?'office':'party')} aria-hidden="true">
 <svg viewBox="0 0 1000 390" preserveAspectRatio="none" className="set">
 {drive?<g stroke="#241837" strokeWidth="8">
 <path fill="#60479b" d="M0 235V88h80v70h110V60h90v90h240V72h90v56h125V82h163v70h102v146H0Z"/>
 <path fill="#ffb132" d="M-20 440L15 124Q24 35 140 28H860Q976 35 985 124L1020 440H944L912 130Q908 87 853 87H132Q90 90 85 146L54 440Z"/>
 <path d="M0 366Q500 321 1000 366V420H0Z" fill="#f86e33"/>
 <path d="M470 86v38"/><rect x="404" y="122" width="133" height="44" rx="15" fill="#d2fffc"/>
 </g>:food?<g fill="#ffc047" stroke="#291334" strokeWidth="6">
 {[120,880].map(x=><g key={x}><path d={'M'+x+' 0v80'}/><circle cx={x} cy="115" r="26" fill="#fff5a4"/><path d={'M'+(x-65)+' 111q65-120 130 0Z'}/></g>)}
 <path d="M0 330Q530 267 1000 330V390H0Z" fill="#fb5469"/><ellipse cx="500" cy="351" rx="146" ry="19" fill="#fff9da"/>
 <path d="M490 349q-42-55 33-39q0 36-33 39" fill="#64d576"/></g>:call?<g fill="#544997" stroke="#211337" strokeWidth="8">
 <rect x="40" y="43" width="920" height="262" rx="28" fill="#392f62"/>
 {[0,1,2,3].map(i=><g key={i}><rect x={65+222*i} y="67" width="204" height="210" rx="15" fill={i%2?'#8265c4':'#4379a6'}/><circle cx={92+i*222} cy="95" r="12" fill={i===0?'#64ee85':'#ff5166'}/></g>)}
 <path d="M0 340H1000V400H0Z"/></g>:<g stroke="#251337" strokeWidth="7">
 <path d="M0 0Q492 194 1000 0" fill="none"/>
 {Array.from({length:13},(_,i)=><circle key={i} cx={i*80+20} cy={20+92*Math.sin((i+.25)*Math.PI/12.5)} r="15" fill={['#ffd252','#ff6883','#7fffd7'][i%3]}/>)}
 <path d="M0 310Q400 264 1000 332V410H0Z" fill="#fff8d8"/></g>}
 </svg>
 <Face n={s.face??2} cls="speaker"/><Face n={other} cls="listener"/>
 {drive&&<i className="wheel"/>}
 </div>
}
function Signature({s,entry,champ}){
 const p=player(s,entry.author)
 return <div className={'byline'+(champ?' gold':'')}><Face n={p.icon}/>{champ&&<Crown className="tiara" fill="#ffd52b"/>}<span>{p.name}</span><b>♥ {entry.votes}</b></div>
}
export function Arena({s,send,busy,voice,hold,Confetti}){
 const [text,set]=useState('')
 const {format,index,count,line}=s.arena,comic=format==='comic',stand=format==='stand',task=s.stage==='task',
 read=s.stage==='perform',vote=s.stage==='vote',done=s.stage==='show',open=done||s.stage==='reveal',freeze=!!(hold||s.paused),
 high=Math.max(0,...s.pool.map(e=>e.votes||0)),leaders=s.pool.filter(e=>e.votes===high),tie=leaders.length>1,solo=!count,
 mine=player(s,s.id),can=vote&&s.eligible&&!s.sent&&!busy
 const finalComic=comic&&done&&!solo
 const [page,flip]=useState(0)
 useEffect(()=>{
  if(!finalComic||freeze||!tie)return
  const handle=setInterval(()=>flip(n=>(n+1)%leaders.length),Math.max(900,5400/leaders.length)/(s.speed||1))
  return ()=>clearInterval(handle)
 },[freeze,finalComic,tie,s.speed])
 const pool=finalComic?[leaders[page]]:s.pool
 const intro=task?(comic?'Озвучь персонажа':stand?'Придумай реплику для Деда':'Придумай смешной ответ'):read?'Реплика со сцены':null
 const tag=count?(comic?'Дубль ':'Выход ')+(index+1)+' / '+count:''
 const result=solo?'Вне конкурса':!high?'Без голосов':tie?'Ничья!':comic?'Лучший дубль':count>1?'Победа в этой дуэли':'Есть победитель!'
 const help=s.screen?(comic?'Смешно или нет? Голосуй на телефоне':'Выбирай на телефоне'):!s.eligible?'Твой выход! Голосуют остальные':s.sent?(s.mine===-1?'Выбрано «Несмешно»':'Голос принят'):comic?'':'Нажми на лучшую реплику'
 const hint=intro||(vote?help:open?(comic&&!done?'Автор дубля':result):'')
 const big=stand&&(read||task),award=open&&count>0&&high>0&&(!comic||done)
 return <section className={['round','arena',format,s.stage,freeze?'frozen':'',big?'big':'',pool.length===3?'triple':''].join(' ')} style={{'--tempo':s.speed||1}}>
 {voice&&<Host s={s} voice={voice} hold={hold}/>}
 {!!award&&<Confetti/>}
 <div className="arenaTitle"><b>{s.idx+1} · {title[format]}</b>{s.double&&<b>×2</b>}<span>{s.finale?'ФИНАЛ · ':''}{finalComic?'Итоги':tag}</span></div>
 <h1>{s.question}</h1>
 <div className="floor">
 {stand&&<><i className="drape"/><i className="drape right"/><i className="footlights"/><Master voice={voice} paused={freeze} speed={s.speed}/></>}
 {comic&&<Panel s={s}/>}
 {task&&format==='duel'&&<Master voice={voice} paused={freeze} speed={s.speed}/>}
 {task?(format!=='duel'&&<div className="cueCloud">{stand?'Микрофон ваш!':'…'}</div>):!pool.length?<b className="noLine">Никто не успел!</b>:
 <div className={pool.length>1&&award&&!tie?'acts decisive':'acts'}>
 {pool.map((a,i)=>{
  const win=!!award&&a.votes===high
  const letter=letters[read?line:i]
  return <div key={a.num} className={'act '+(win?'champion':award&&format==='duel'?'runner':'')}>
   <button className={'balloon '+(s.sent&&vote&&s.mine===a.num?'picked ':'')+(a.data.length>56?'long':'')} disabled={comic||!can||a.mine} onClick={()=>send(a.num)} data-talk={voice?.reading===a.num||undefined}>
   <b>{comic?(finalComic?result:'Дубль '+(index+1)):read?'Реплика '+letter:letter}</b>
   {a.data}{vote&&a.mine&&!s.screen&&<small>Твоя реплика</small>}</button>
   {open&&<Signature s={s} entry={a} champ={win}/>}
  </div>
 })}
 {format==='duel'&&pool.length===2&&<b className="versus">VS</b>}
 </div>}
 </div>
 {task&&mine&&!s.sent&&<form className="answer" onSubmit={e=>{e.preventDefault();if(text.trim())send(text)}}>
 <textarea autoFocus={!s.practice} maxLength={96} aria-label="Твоя реплика" placeholder={intro+'…'} value={text} onChange={e=>set(e.target.value)}/>
 <button className="primary" disabled={!text.trim()||busy}>Отправить</button></form>}
 {vote&&comic&&s.eligible&&!s.sent&&<div className="likeLine"><button disabled={busy} onClick={()=>send(-1)}><svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M7 3h11l3 2-2 9h-6l1 4q0 3-3 3l-5-8V3Zm-5 0h4v10H2Z"/></svg> Несмешно</button><button disabled={busy} onClick={()=>send(pool[0].num)}><Heart fill="#ff365e"/> Смешно</button></div>}
 {(hint||task)&&<div className="applause">{task&&s.sent?<><Check/>Отправлено</>:hint}{task&&<b>{s.players.filter(p=>p.ready).length} / {s.players.length}</b>}{done&&mine&&<b>{sign(mine.gain)} за раунд</b>}</div>}
 </section>
}

// The shuffle assigns num once. Keep each card in place when scores arrive.
export function SharedLines({s,send,busy,voice,hold}){
 const duel=s.kind==='joke'
 const [choice,choose]=useState(null)
 const reveal=s.stage==='show',entries=s.pool.slice().sort((a,b)=>a.num-b.num)
 const top=Math.max(0,...entries.map(e=>e.votes||0))
 const count=s.players.filter(p=>p.ready).length
 const cols=entries.length>9?4:entries.length>4?3:2
 const remainder=entries.length%cols
 const result=!top?'Без голосов':entries.filter(e=>e.votes===top).length>1?'Ничья':'Выбор зала'
 const confirm=duel&&!reveal&&s.eligible&&!s.sent
 const hint=s.screen?'Выберите лучшую реплику на телефоне':s.sent?'Голос принят':duel?'Выбери чужой ответ и подтверди голос':'Выбери лучшую реплику'
 return <section className={'round standup '+(entries.length>6?'packed ':'')+(reveal?'revealed':'')}>
  {voice&&<Host s={s} voice={voice} hold={hold}/>}
  <div className="arenaTitle"><b>{s.idx+1} · {duel?title.duel:title.stand}</b>{s.double&&<b>×2</b>}
   <span>{s.finale?'ФИНАЛ · ':''}{reveal?result:count+' / '+s.players.length+' проголосовали'}</span>
  </div>
  <h1>{s.question}</h1>
  {(!reveal||!s.screen)&&<p className="desc" role="status">{reveal?sign(player(s,s.id).gain)+' за раунд':hint}</p>}
  <div className="standLines" style={{'--cols':cols}}>
   {entries.map((e,i)=>{
    const win=reveal&&top>0&&e.votes===top,picked=!reveal&&(s.sent?s.mine:choice)===e.num
    // Each card uses two tracks so the last row can be centred by half a card.
    const start=i===entries.length-remainder?cols-remainder+1:'auto'
    return <button key={e.num} style={{'--start':start}} className={'standLine'+(win?' best':'')+(picked?' picked':'')}
     disabled={reveal||!s.eligible||s.sent||busy||e.mine} data-talk={voice?.reading===e.num||undefined} onClick={()=>confirm?choose(e.num):send(e.num)}>
     <b>{e.num+1}</b><span>{e.data}</span>
     {reveal?<small>{win&&<Crown size={18} fill="#ffdb40"/>}{player(s,e.author).name}<Heart size={15} fill="currentColor"/>{e.votes}</small>:
       e.mine?<small>Твоя реплика</small>:picked?<small><Check size={16}/>Твой выбор</small>:null}
    </button>
   })}
  </div>
  {confirm&&choice!=null&&<button className="primary commitVote" disabled={busy} onClick={()=>send(choice)}>Проголосовать за № {choice+1}</button>}
 </section>
}

const raceMs=1350
function raceFrame(elapsed,passing,index,total){
 const t=Math.max(0,Math.min(1,(elapsed-220)/1080))
 const progress=t*t*(3-2*t)
 const lift=Math.sin(Math.PI*progress)
 const dir=Math.sign(passing)
 const x=-dir*lift*(2.2+1.6*index/total)
 const y=(1-progress)*passing*100
 const zoom=1+dir*lift*.038
 return {transform:'translate3d('+x+'%,'+y+'%,0) scale('+zoom+')',active:dir>0&&lift>.05,z:total*2+passing}
}
export function Ranking({s,hold}){
 const prior=s.players.slice().sort((a,b)=>b.previous-a.previous)
 const now=s.players.slice().sort((a,b)=>b.points-a.points)
 const [time,update]=useState(0),clock=useRef(0)
 useEffect(()=>{
  if(hold||s.paused||clock.current>=raceMs)return
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){update(raceMs);return}
  let frame,last=performance.now()
  function tick(t){
   clock.current+=Math.max(0,t-last)*(s.speed||1);last=t
   update(clock.current)
   if(clock.current<raceMs)frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  return ()=>cancelAnimationFrame(frame)
 },[s.paused,hold,s.speed])
 const ease=Math.min(1,Math.max(0,(time-140)/(raceMs-140)))
 const motion=(1-Math.cos(ease*Math.PI))/2
 
 return <div className={'race '+(now.length>7?'crowd':'')} style={{'--players':now.length}}>
 {now.map((p,i)=>{
  const from=prior.indexOf(p),oldRank=prior.findIndex(q=>q.previous===p.previous)+1,rank=now.findIndex(q=>q.points===p.points)+1
  const up=prior[0].previous===prior.at(-1).previous?0:oldRank-rank,passing=from-i,points=Math.round(p.previous+(p.points-p.previous)*motion)
  const frame=raceFrame(time,passing,i,now.length)
  return <div key={p.id} className={(p.id===s.id?'self ':'')+(frame.active?'passing ':'')+(rank===1&&motion===1?'leader':'')} style={{transform:frame.transform,zIndex:frame.z}}>
   <b>{motion<.5?oldRank:rank}</b><Face n={p.icon}/><span>{p.name}{p.award&&<small>{p.award}</small>}</span>
   {motion>.35&&up!==0&&<em className={up>0?'up':''}>{up>0?'▲':'▼'}{Math.abs(up)}</em>}<strong>{points}</strong>
  </div>
 })}
 </div>
}

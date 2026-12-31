'use client'
import {TwistRound,MixButton} from './twists.jsx'
import {specials} from '../lib/mix.js'
import {request,listen} from './transport.js'
const gamePath=new URL('./',location.href).pathname
import {useState,useEffect,useRef} from 'react'
import {Modes,Host,useAnswerPage,Meme,Gallery,Highlights,useLevelPhoto} from './show.jsx'
import {modes} from '../lib/game.js'
import {source} from '../lib/memes.js'
import {isLevelPhotoData} from '../lib/film-storage.js'
import {OddRound,Address} from './newyear.jsx'
import {AnswerDeal,DealClock} from './deal.jsx'
import {RoundDeal} from './deal.jsx'
import {Cameo} from './ded.jsx'
import Rehearsal from './rehearsal.jsx'
import Film from './film.jsx'
import {filmNames} from '../lib/film.js'
import Levels from './levels.jsx'
import {roundCount} from '../lib/levels.js'
import {Layers} from 'lucide-react'
import Practice from './practice.jsx'
import {Face,names,Scene,LevelCards,SantaBot} from './cast'
import {QR,Sketch,Pic,useMusic} from './widgets'
import {X,Pause,Play,Maximize,Minimize,CircleHelp,Tv as TV,Smartphone,LogOut,SkipForward,Check,Copy,Settings2,Crown} from 'lucide-react'
const types={...specials,odd:'Не тот вопрос',address:'Новогоднее обращение',...filmNames,meme:'Мемодел',portrait:'Фоторобот',chain:'Испорченный художник',joke:'Дуэль',quiz:'Квиз',puzzle:'С подвохом',artist:'Подпиши шедевр',draw:'Кривые ручки',dub:'Комикс',advice:'Стендап'}
const oddTimes=[[5,'Блиц','5–8 мин'],[10,'Замес','10–16 мин'],[15,'Марафон','16–23 мин']]
const filmTimes=[[5,'Блиц','6–10 мин'],[10,'Замес','12–20 мин'],[15,'Марафон','18–30 мин']]
const times=[[7,'Блиц','7–10 мин'],[14,'Замес','15–20 мин'],[21,'Марафон','25–30 мин']]
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),x=>x.toString(16).padStart(2,'0')).join('')
const roomCode=x=>x.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,5)
function read(k){try{return localStorage.getItem(k)}catch{}}
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
async function api(o){
 const res=await request(o,AbortSignal.timeout?.(o.level?.rounds?.some(r=>isLevelPhotoData(r.photo))?60000:o.value?.image?22000:9000))
 return await res.json()
}
function Confetti(){
 return <div aria-hidden="true" className="confetti">{Array.from({length:52},(_,i)=><i key={i} style={{left:((i*31)%100)+'%',animationDelay:(i%16)*.094+'s',animationDuration:2+(i%7)*.33+'s',background:['#ffc92e','#ff578a','#6df7ec','#a778ff','#fff9b8'][i%5]}}/>)}</div>
}
function Lineup({s,kick}){
 return <div className="lineup">{s.players.map(p=><div className="guest" key={p.id}>
 <Face n={p.icon}/><strong>{p.id===s.players[0].id&&<Crown size={18} color="#ffdc55"/>}{p.name}</strong>
 {s.screen&&<button className="kick" aria-label={'Убрать '+p.name} onClick={()=>kick(p)}><X size={17}/></button>}</div>)}
 {s.screen&&Array.from({length:Math.max(0,6-s.players.length)},(_,i)=><div key={i} className="empty">?</div>)}</div>
}
function Timer({s,off,voice,hold}){
 const [time,set]=useState(Date.now())
 useEffect(()=>{let id=setInterval(()=>set(Date.now()),200);return ()=>clearInterval(id)},[])
 if(s.speechPending&&s.opts)return <DealClock mouth={voice?.mouth} paused={s.paused||hold}/>
 let ms=s.speechPending?s.duration*1000:s.paused?s.left:s.practice?s.due-s.server:s.due-time-off.current,seconds=Math.ceil(Math.max(0,Math.min(s.duration*1000,ms))/1000)
 return <><div className={'timer '+(seconds<=7&&!s.speechPending?'urgent':'')} title={s.speechPending?'Дед читает вопрос':undefined} aria-label={s.speechPending?'Таймер начнётся после озвучки':undefined}>{s.paused?'II':seconds}</div><div className="strip"><i style={{width:Math.min(100,100*seconds/s.duration)+'%'}}/></div></>
}
import {Arena,Ranking,SharedLines} from './arena.jsx'
function Round(props){
 const {s,hold}=props
 if(s.stage==='standings')return <section className="round podiumBreak"><b>После {s.idx+1} раундов</b><h1>Кто впереди?</h1><Ranking s={s} hold={hold}/></section>
 if(s.twist)return <TwistRound {...props}/>
 if(s.arena)return <Arena {...props} Confetti={Confetti}/>
 if(['advice','joke'].includes(s.kind)&&(s.stage==='vote'||s.stage==='show'))return <SharedLines {...props}/>
 if(props.s.kind==='odd')return <OddRound {...props}/>
 if(props.s.kind==='address')return <Address {...props}/>
 return props.s.film?<Film {...props}/>:<StandardRound {...props}/>
}
function StandardRound({s,send,busy,voice,hold,auth}){
 const photoImage=useLevelPhoto(s.photo,auth)
 const [value,write]=useState(''),part=useAnswerPage(s,voice)
 const split=s.screen&&s.pool.length>6
 const {stage:st,kind,screen:tv,drawing:draw}=s,show=st==='show',vote=st==='vote',caption=st==='caption',bet=st==='bet',portrait=kind==='portrait',chain=kind==='chain'
 const player=id=>s.players.find(p=>p.id===id),art=player(s.artist),mine=player(s.id)
 const count=s.players.filter(p=>p.ready).length,total=s.players.filter(p=>p.expected).length
 const dealing=!!s.opts&&s.speechPending
 const can=!s.sent&&!tv&&!busy&&s.eligible
 const controls=bet?[0,25,50,100].map(n=>[n?n+'% · '+Math.floor((mine?.points||0)*n/100)+' очк.':'Без ставки',n]):st==='guess'?s.players.map(p=>[p.name,p.id]):null
 let title=art&&!s.pic&&!show&&!s.eligible?art.name+' рисует втайне от всех':caption?(s.eligible?'Придумай подпись к рисунку':'Как подписать этот шедевр?'):vote&&art?'Чья подпись смешнее?':s.question
 let desc=show?(s.opts?s.why:s.pool.length===0?'Никто не успел! Идём дальше.':s.pool.length===1?'Одна работа — вне конкурса':s.pool[0].votes?'За каждый голос +'+(s.double?200:100):'Никто не проголосовал'):vote?'Выбирайте лучшее. За себя нельзя':caption?'Подписи анонимны до конца голосования':s.opts?'Кто быстрее ответит верно?  +500 / +450 / +400  ·  дальше +300':draw?art?'Остальные скоро придумают подписи':'Нарисуйте на телефонах':kind==='advice'?'Дайте самый неудачный совет':kind==='dub'?'Напишите реплику персонажа':'Придумайте смешной ответ'
 let hint=kind==='meme'?'Подпись к фото…':'Твоя версия…'
 if(kind==='meme'&&st==='task')desc='Подпиши кадр одной фразой'
 if(bet)desc=(s.quizBet??(s.mode==='mix'))?'Верный ответ удвоит ставку. Ошибка или пропуск — потеря ставки.':'Хотя бы один голос удвоит ставку. Ноль голосов — потеря ставки. Без конкурса ставку вернём.'
 if(chain){
  title=({sketch:'Нарисуй, что тебе прислали',describe:'Что тут происходит?',redraw:'Нарисуй по описанию',show:'С чего начали и чем кончили'})[st]||title
  desc=show?'Каждый шаг цепочки даёт +50':'Идея → рисунок → описание → новый рисунок'
  hint=st==='task'?'Одна сцена, которую можно нарисовать':'Опиши чужой рисунок'
 }
 if(portrait){
  title=show?'Это '+player(s.target)?.name+'!':s.target?'Нарисуй игрока «'+player(s.target)?.name+'»':st==='task'?'Художники рисуют одного из вас':title
  desc=show?'Угадали · '+s.result+(s.result?' · +200 за узнаваемость':' · портреты засекречены'):st==='task'?(s.eligible?'Без букв и имён. Никому не показывай экран!':'Сыщики, не подглядывайте! Скоро угадывать.'):(s.eligible?'Выбери, кто на портретах':'Сыщики выбирают. За разгадку +200 сыщику и каждому художнику.')
 }
 const first=s.players.filter(p=>p.fast===1)
 const shared=kind==='dub'&&s.players.length>=7
 if(shared&&vote)desc='Один голос на все ответы. За себя нельзя.'
 const [choice,choose]=useState(null)
 const ballot=vote&&s.pool.length>6&&!tv&&!s.sent
 const poolVisible=vote||show||st==='guess'
 return <section className={'round '+(split?'split ':'')+(poolVisible?'compact':'')+(s.pool.length>8?' twelve':'')}>
 <div className="roundtop"><span>{s.idx+1} / {s.length}</span><b>{s.finale?'ФИНАЛ · ':''}{types[kind]}</b><span>{{show:'Итоги',bet:'Ставки',vote:'Голоса',caption:'Подписи',guess:'Сыщики',sketch:'2 / 4',describe:'3 / 4',redraw:'4 / 4'}[st]||'Задание'}</span></div>
 {s.double&&!show&&<div className="bonus">×2 · За голос 200 очков!</div>}
 {s.face!==undefined&&!vote&&!show&&<Face n={s.face} cls="actor"/>}
 <h1>{title}</h1>
 <p className="desc">{desc}</p>
 {show&&first.length>0&&<div className="bonus">⚡ {first.map(p=>p.name).join(' · ')} · +500 за скорость и ответ</div>}
 {s.stake>0&&<small>Твоя ставка · {s.stake}</small>}
 {s.photo&&!poolVisible&&<><Meme id={s.photo} image={photoImage}/>{source(s.photo)&&<a className="photoLink" href={source(s.photo)} target="_blank" rel="noreferrer">Источник кадра</a>}</>}
 {s.gallery&&<Gallery s={s}/>}
 {s.relay!==undefined&&(Array.isArray(s.relay)?<div className="bigpic thumb"><Pic data={s.relay}/></div>:<div className="plea">{s.relay||'Сосед не успел. Импровизируй!'}</div>)}
 {s.pic&&<div className={'bigpic '+(vote||show?'thumb':'')}><Pic data={s.pic}/></div>}
 {split&&<span className="part">Работы {part*6+1}–{Math.min(s.pool.length,part*6+6)} из {s.pool.length}</span>}
 {show&&art&&s.pic&&<p>Художник — {art.name} · +200</p>}
 {dealing?<AnswerDeal voice={voice} paused={s.paused||hold} pace={s.speed}/>:s.opts&&<div className={show?'opts':'opts dealt'}>{s.opts.map((v,i)=><button key={i} className={(show&&i===s.correct?'correct ':'')+(s.mine===i?'picked ':'')+(show&&s.mine===i&&i!==s.correct?'wrong':'')} disabled={!can||show} onClick={()=>send(i)}><b>{'АБВГ'[i]}</b>{v}{show&&i===s.correct&&<Check/>}</button>)}</div>}
 {poolVisible&&s.pool.length>0&&<div className={'pool '+(kind==='draw'||portrait?'pics ':'')+(s.photo?'memes ':'')+(s.pool.length<=4?'few':'')}>{(split?s.pool.slice(6*part,6*part+6):s.pool).map((a,i)=><button key={a.num} data-reading={voice?.reading===a.num||undefined} disabled={!vote||!can||a.mine} className={(vote&&a.mine?'ours ':'')+(vote&&(ballot?choice:s.mine)===a.num?'picked ':'')+(show&&a.votes&&a.votes===s.pool[0].votes?'winner':'')} onClick={()=>ballot?choose(a.num):send(a.num)}>
 <b>{a.num+1}</b>{s.photo?<Meme id={s.photo} caption={a.data} image={photoImage}/>:typeof a.data==='string'?<span>{a.data}</span>:<Pic data={a.data}/>}
 {a.mine&&vote&&<small>Твоя работа</small>}{show&&<small className="unmask" style={{animationDelay:i*.32+'s'}}>{player(a.author)?.name}{!portrait?' · ♥ '+a.votes:''}</small>}</button>)}</div>}
 {ballot&&choice!=null&&<button className="primary commitVote" disabled={busy} onClick={()=>send(choice)}>Проголосовать за № {choice+1}</button>}
 {controls&&s.eligible&&<div className="opts">{controls.map(([label,id])=><button key={id} disabled={!can} className={s.mine===id?'picked':''} onClick={()=>send(id)}>{label}</button>)}</div>}
 {!tv&&!show&&!vote&&!controls&&s.eligible&&!s.sent&&!s.opts&&(draw?<Sketch send={send} busy={busy} turn={s.turn}/>:<form className="answer" onSubmit={e=>{e.preventDefault();if(value.trim())send(value)}}><textarea autoFocus={!s.practice} maxLength={96} placeholder={caption?'Твоя подпись':kind==='dub'?'Что он скажет?':hint} value={value} onChange={e=>write(e.target.value)}/><small>{value.length} / 96</small><button className="primary" disabled={busy||!value.trim()}>Отправить</button></form>)}
 {!tv&&!show&&s.sent&&<div className="accepted"><Check/>{bet?'Ставка принята':vote?'Голос принят':draw?'Рисунок принят':'Ответ принят'}{!controls&&!vote&&typeof s.mine==='string'&&<p>{s.mine}</p>}</div>}
 {!tv&&!show&&!s.eligible&&art&&<p>{caption?'Ты художник. Сейчас твои друзья придумывают подписи.':'Дождись рисунка и придумай к нему подпись'}</p>}
 {!show&&!dealing&&<div className="readyline"><span>{vote?'Голосов':'Готово'} · {count} / {total}</span>{(tv||s.practice)&&!vote&&s.players.filter(p=>p.expected).map(p=><Face key={p.id} cls={p.ready?'':'pending'} n={p.icon}/>)}</div>}
 {voice&&<Host s={s} voice={voice} hold={hold}/>}
 {show&&<>{mine&&<p className="mine">{mine.gain?(mine.gain>0?'+':'')+mine.gain+' за раунд · ':''}У тебя {mine.points} очков</p>}</>}
 </section>
}
export default function Game(){
 const [practiceMode,setPracticeMode]=useState('mix')
 const [levelOpen,openLevels]=useState(false),[trial,setTrial]=useState(null),[trialResume,setTrialResume]=useState(null),[trialSingle,setTrialSingle]=useState(false)
 function openLibrary(){warn('');setTrialResume(null);openLevels(true)}
 function leaveTrial(){setTrial(null);setTrialSingle(false);page('home');warn('');openLevels(true);music.voice.stop();music.voice.pause(false)}
 const [s,set]=useState(null),[mode,page]=useState('home'),[code,enter]=useState(''),[name,nick]=useState(''),[icon,choose]=useState(0),[modal,pop]=useState(''),[error,warn]=useState(''),[offline,signal]=useState(false),[busy,wait]=useState(false),[full,expand]=useState(false)
 const ref=useRef(null),keys=useRef(null),off=useRef(0),music=useMusic(s?!!s.screen:mode!=='join'&&mode!=='ded',!!s?.screen,s||undefined),old=useRef(null),selecting=s?.stage==='upload',playing=!!s?.due||selecting
 function setRoom(v){ref.current=v;set(v)}
 function home(){
  openLevels(false);setTrial(null);setTrialResume(null);setTrialSingle(false);setPracticeMode('mix');keys.current=null;setRoom(null);page('home');enter('');pop('');warn('');signal(false);music.voice.stop();music.voice.pause(false);history.replaceState(null,'',gamePath)
 }
 function update(v,auth){
  if(auth!==keys.current||v.revision<ref.current?.revision)return
  if(v.server)off.current=v.server-Date.now()
  if(v.same||v.error)return
  if(ref.current?.turn!==v.turn){window.scrollTo(0,0);warn('');pop(m=>m==='music'?m:'')}
  setRoom(v)
 }
 // The audio callback is independent of ordinary UI actions and checks the
 // exact room, turn and screen key before each retry.
 async function releaseSpeech(turn,winner=false){
  const auth=keys.current
  for(let i=0;i<3;i++){
   const current=ref.current
   if(!auth||auth!==keys.current||!current?.screen||current.turn!==turn||(winner?(current.stage!=='show'||current.paused):!current.speechPending))return
   try{
    const v=await api({...auth,action:winner?'skip':'speechReady',turn})
    if(auth!==keys.current)return
    if(!v.error){update(v,auth);return}
   }catch{}
   await new Promise(resolve=>setTimeout(resolve,300))
  }
 }
 music.voice.questionDone=releaseSpeech
 music.voice.winnerDone=turn=>releaseSpeech(turn,true)
 async function perform(action,data={}){
  if(busy)return
  if(s?.screen&&!s.paused)music.voice.unlock()
  warn('');wait(true)
  let auth=keys.current
  if(action==='join'&&read('guest'+code)){
    try{let key=read('guest'+code);let oldroom=await api({action:'read',code,key});if(!oldroom.error&&oldroom.players.find(p=>p.id===oldroom.id)?.name===name.trim()){let restored=keys.current={code,key};history.replaceState(null,'',gamePath+'?r='+code);update(oldroom,restored);wait(false);return}}catch{}
  }
  if(['join','create'].includes(action)){
   let screen=action==='create'
   auth=keys.current={key:token(),code:screen?undefined:code}
   
   if(screen)music.voice.unlock()

  }
  try{
   const v=await api({...auth,action,turn:s?.turn,...data})
   if(keys.current!==auth)return
   if(v.error){warn(v.error);return}
   if(v.leftRoom){save('guest'+code,'');try{sessionStorage.removeItem('guest'+code)}catch{}home();return}
   if(action==='create'||action==='join'){
    auth.code=v.code;save((v.screen?'screen':'guest')+v.code,auth.key)
    if(!v.screen){try{sessionStorage.setItem('guest'+v.code,auth.key)}catch{}save('nickname',name);save('avatar',''+icon)}
    history.replaceState(null,'',gamePath+'?'+(v.screen?'tv=':'r=')+v.code);enter(v.code)
   }
   update(v,auth);pop('');if(data.level)openLevels(false)
  }catch{warn('Связь прервалась. Попробуй ещё раз.')}finally{wait(false)}
 }
 useEffect(()=>{
  let query=new URLSearchParams(location.search),tv=query.has('tv'),c=roomCode(query.get(tv?'tv':'r')||'')
  function screen(){expand(!!document.fullscreenElement)}
  document.addEventListener('fullscreenchange',screen)
  nick(read('nickname')||'');choose(Number(read('avatar'))||0)
  if(query.get('ded')==='1'&&!c&&!query.has('levels'))page('ded')
  else if(query.get('test')==='1'&&!c){if(['fun','film','odd','address'].includes(query.get('mode')))setPracticeMode(query.get('mode'));page('test')}
  if(query.get('levels')==='1'&&!c)openLevels(true)
  if(c){enter(c);page('join')
    let key=read((tv?'screen':'guest')+c);try{if(!tv)key=sessionStorage.getItem('guest'+c)||key}catch{}
    if(key){
     let auth=keys.current={code:c,key}
     page('load')
     api({...auth,action:'read'}).then(v=>{if(keys.current===auth){if(v.error){page('join');if(!tv){save('guest'+c,'');try{sessionStorage.removeItem('guest'+c)}catch{}}warn(v.error)}else update(v,auth)}}).catch(()=>{page('join');warn('Не удалось подключиться. Обнови страницу.')})
    }
  }
  return ()=>document.removeEventListener('fullscreenchange',screen)
 },[])
 useEffect(()=>{
  if(!s)return
  let done=false,id,auth=keys.current,live=false,running=false,queued=false
  function schedule(ms){
   if(done)return
   clearTimeout(id)
   if(running){queued=true;return}
   id=setTimeout(poll,ms)
  }
  async function poll(){
   if(done||!auth||auth!==keys.current)return
   running=true
   try{
    let v=await api({...auth,action:'read',revision:ref.current?.revision})
    if(done||auth!==keys.current)return
    if(v.gone){home();warn(v.error);return}
    signal(!!v.error);update(v,auth)
   }catch{if(!done)signal(true)}
   finally{
    running=false
    const state=ref.current
    let delay=live?8000:1100
    if(state?.due&&!state.paused){
     const due=state.stage==='air'?state.server+state.cueSecondsLeft*1000:state.due
     delay=Math.min(delay,Math.max(180,due-Date.now()-off.current+(state.screen?35:280)))
    }
    schedule(queued?70:delay);queued=false
   }
  }
  const wake=()=>schedule(50)
  const unlisten=listen(s.topic,revision=>{if(revision>ref.current?.revision)wake()},connected=>{live=connected;wake()})
  window.addEventListener('online',wake)
  document.addEventListener('visibilitychange',wake)
  schedule(720)
  return ()=>{done=true;clearTimeout(id);unlisten();window.removeEventListener('online',wake);document.removeEventListener('visibilitychange',wake)}
 },[s?.code,s?.topic,s?.due,s?.paused,s?.stage,s?.cue?.number,!!s?.cue?.answer])
 useEffect(()=>{if(!error)return;let id=setTimeout(()=>warn(''),5200);return()=>clearTimeout(id)},[error])
 useEffect(()=>{
  if(!s?.screen)return
  const node=document.querySelector('.tv .round,.tv .lobby,.tv .final')
  if(!node)return
  function fit(){
   node.style.zoom=''
   if(node.classList.contains('twist')&&node.querySelector('.twCards')){
    node.style.width=''
    if(innerWidth<=900)return
    // Keep the entire row width as the font shrinks, including long originals.
    const available=innerHeight-116
    for(let i=0;i<13;i++){
     const scale=1-i*.045
     node.style.width=(.935*innerWidth/scale)+'px'
     node.style.zoom=String(scale)
     if(node.getBoundingClientRect().height<=available)break
    }
    return
   }
   const h=node.getBoundingClientRect().height
   if(innerWidth>900&&h>innerHeight-121)node.style.zoom=String(Math.max(.54,(innerHeight-121)/h))
  }
  fit();window.addEventListener('resize',fit);let ob=new MutationObserver(fit);if(!node.classList.contains('podiumBreak'))ob.observe(node,{childList:true,subtree:true})
  return ()=>{ob.disconnect();window.removeEventListener('resize',fit)}
 },[s?.revision,s?.screen])
 const qr=s?location.origin+gamePath+'?r='+s.code:''
 const tv=!!s?.screen
 function back(){if(s){pop('exit')}else home()}
 function settings(){
  const pick=<button className="pickLevel" onClick={openLibrary} disabled={busy}><Layers size={20}/>Мои уровни</button>
  if(s.levelTitle)return <div className="chosenLevel"><small>Свой уровень · {roundCount(s.length)}</small><h2>{s.levelTitle}</h2><div>{pick}<button className="showlink" disabled={busy} onClick={()=>perform('mode',{mode:s.mode})}>Стандартные режимы</button></div></div>
  return <><Modes mode={s.mode} disabled={!s.host||busy} change={mode=>perform('mode',{mode})}/><div className="times">{(s.mode==='film'?filmTimes:s.mode==='odd'?oddTimes:times).map(([n,t,d])=><button key={n} className={n===s.length?'chosen':''} disabled={!s.host||busy} onClick={()=>perform('length',{length:n})}><b>{t}</b><small>{n} {n===21?'раунд':'раундов'}</small><small>{s.mode==='art'?({7:'10–15 мин',14:'20–28 мин',21:'30–40 мин'})[n]:d}</small></button>)}</div><MixButton key={s.mode} s={s} busy={busy} apply={data=>perform('configure',{mode:s.mode,...data})}/>{pick}</>}
 const begin=<button className="primary" disabled={busy||s?.players.length<3} onClick={()=>perform('start',{speechSync:true,mixStart:true})}>{s?.players.length<3?'Ждём игроков · '+(s?.players.length||0)+'/3':'Начать игру'}</button>
 if(mode==='ded')return <Rehearsal voice={music.voice} exit={home}/>
 if(mode==='test')return <div className="shell phone practice"><Scene/><Practice initialMode={practiceMode} level={trial} singleRound={trialSingle} returnToEditor={!!trialResume} name={name} icon={icon} exit={trial?leaveTrial:home} music={music} Round={Round} Ranking={Ranking} Timer={Timer} Confetti={Confetti} types={types}/></div>
 return <div className={'shell '+(s?(tv?'tv':'phone'):'landing')+(playing?' playing':'')}>
 <Scene/>{(s?.stage==="final"||(tv&&!s?.arena&&s?.stage==="show"&&s.players.some(p=>p.gain)))&&<Confetti key={s.turn}/>}
 <header>
 <div className="left">{s||mode!=='home'?<button className="circle" aria-label="Выйти" onClick={back}><LogOut size={21}/></button>:null}
 {s?<strong className="headercode">{s.code}</strong>:<span className="topline">НОВОГОДНЯЯ ИГРА</span>}</div>
 {playing&&!s.arena&&!['air','standings'].includes(s.stage)&&<Cameo s={s} voice={tv?music.voice:null} key={'host-'+ s.turn}/>}
 {playing&&!selecting&&<Timer s={s} voice={tv?music.voice:null} off={off} key={s.turn}/>}
 <div className="right">
 {playing&&!selecting&&s.host&&<button className="circle" aria-label={s.paused?'Продолжить':'Пауза'} onClick={()=>perform('pause')}>{s.paused?<Play/>:<Pause/>}</button>}
 {playing&&(tv||selecting&&s.host)&&!s.paused&&<button className="circle" aria-label={selecting?'Продолжить без остальных фото':'Пропустить этап'} onClick={()=>pop('skip')}><SkipForward/></button>}
 {((!s&&mode==='home')||tv)&&music.settings(()=>pop('music'))}
 {!playing&&<button className="circle" aria-label="Правила" onClick={()=>pop('rules')}><CircleHelp/></button>}
 {(!s||tv)&&<button className="circle fs" aria-label="На весь экран" onClick={()=>{try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>warn('Полный экран недоступен'))}catch{warn('Полный экран недоступен')}}}>{full?<Minimize/>:<Maximize/>}</button>}
 </div></header>
 {!s&&mode==='home'&&<main className="hero">
 <div className="cast"><Face n={0} cls="santa"/><Face n={1} cls="snow"/><Face n={2} cls="deer"/><Face n={3} cls="fruit"/></div>
 <div className="heroContent"><div className="logo"><div>МАНДАРИНОВЫЙ</div><h1>ЗАМЕС!</h1></div>
 <p>Шути, рисуй, голосуй за друзей</p>
 <div className="actions"><button disabled={busy} className="primary" onClick={()=>perform('create')}><TV/>Создать комнату</button>
 <button className="secondary" data-quiet onClick={()=>page('join')}><Smartphone/>Войти по коду</button></div>
 <div className="altModes"><button className="menuChoice" disabled={busy} onClick={openLibrary}><LevelCards/>Мои уровни</button><button className="menuChoice" disabled={busy} onClick={()=>{page('test');history.replaceState(null,'',gamePath+'?test=1')}}><SantaBot/>Игра с ботами</button></div>
 <small>{music.blocked?'Коснись экрана, чтобы заиграла музыка':'3–12 игроков  ·  5 режимов'}</small></div>
 </main>}
 {!s&&mode==='load'&&<main><h2>Подключаемся…</h2></main>}
 {!s&&mode==='join'&&<main className="join">
 <h1>Кто у нас тут?</h1>
 <form onSubmit={e=>{e.preventDefault();perform('join',{icon,name})}}>
 <label>Код комнаты<input value={code} placeholder="ABCDE" onChange={e=>enter(roomCode(e.target.value))} autoComplete="off" spellCheck={false} autoCapitalize="characters"/></label>
 <label>Ник<input placeholder="Как тебя зовут?" maxLength={16} value={name} autoComplete="off" onChange={e=>nick(e.target.value)}/></label>
 <div className="pick">{names.map((x,i)=><button key={i} type="button" className={i===icon?'selected':''} onClick={()=>choose(i)} aria-label={x} aria-pressed={i===icon}><Face n={i}/></button>)}</div>
 <button className="primary" disabled={busy||!name.trim()||code.length!==5}>Я в игре!</button></form></main>}
 {s?.stage==='lobby'&&(tv?<main className="lobby">
 <Host s={s} voice={music.voice}/><section className="invite"><Cameo s={s} voice={music.voice} spot="inviter"/><h2>Залетай в игру!</h2><p>Наведи камеру телефона</p><QR url={qr}/><button className="code" aria-label="Скопировать ссылку" onClick={async()=>{try{await navigator.clipboard.writeText(qr);warn('Ссылка скопирована')}catch{pop('link')}}}>{s.code} <Copy/></button><button className="showlink" onClick={()=>pop('link')}>Показать ссылку</button></section>
 <section className="board"><h2>В комнате · {s.players.length}/12</h2><Lineup s={s} kick={p=>{old.current=p;pop('kick')}}/>{settings()}{begin}</section>
 </main>:<main className="wait"><Cameo s={s} spot="welcomer"/>
 <h2>{s.host?'Все собрались?':'Ты в игре!'}</h2>
 <p>{s.host?'Ты первый в комнате. Выбирай режим и длину и запускай!':'Ждём старта. Первый игрок — '+s.players[0].name}</p>
 <Lineup s={s}/>{s.host?<>{settings()}{begin}</>:<b>{s.levelTitle||modes[s.mode]} · {roundCount(s.length)} · {s.players.length} из 12 игроков</b>}
 <button className="showlink" onClick={()=>pop('link')}>Позвать друзей</button></main>)}
 {playing&&<RoundDeal s={s} voice={tv?music.voice:null}/> }
 {playing&&<Round auth={keys.current} voice={tv?music.voice:null} s={s} busy={busy} send={value=>perform('send',{value})} key={s.turn}/>}
 {s?.stage==='final'&&<main className="final"><Cameo s={s} voice={tv?music.voice:null} spot="champion"/><div className="podium">{s.players.filter(p=>p.points===Math.max(...s.players.map(x=>x.points))).map(p=><Face n={p.icon} key={p.id}/>)}</div>
 <h1>{s.players.filter(p=>p.points===Math.max(...s.players.map(x=>x.points))).length>1?'Делим золото!':'Победитель — '+s.players.slice().sort((a,b)=>b.points-a.points)[0].name+'!'}</h1><Highlights s={s} auth={keys.current}/>{tv&&<Host s={s} voice={music.voice}/>}<Ranking s={s}/>{s.host?<>{s.canReplay&&<button className="roundselect" onClick={()=>perform('replay')}>Повторить обращение</button>}<button className="primary" onClick={()=>perform('again')}>Ещё партия</button></>:<p>Сделай скрин на память!</p>}</main>}
 {playing&&s.paused&&<div className="shade"><aside><h2>Пауза на мандарины</h2><Cameo s={s} spot="breakTime"/>{s.host?<button className="primary" onClick={()=>perform('pause')}>Продолжить</button>:<p>Скоро продолжим</p>}</aside></div>}
 {levelOpen&&(!s||s.stage==='lobby'&&s.host)&&<Levels voice={music.voice} busy={busy} room={s?.code} close={()=>{openLevels(false);if(!s)history.replaceState(null,'',gamePath)}} launch={level=>perform(s?'level':'create',{level})} Round={Round} resume={trialResume} consumeResume={()=>setTrialResume(null)} test={!s?(level,draft,single)=>{setTrial(level);setTrialResume(draft);setTrialSingle(!!single);openLevels(false);page('test')}:null}/>}
 {modal&&<div className="shade" onClick={e=>{if(e.target===e.currentTarget)pop('')}}><aside role="dialog"><button className="circle close" aria-label="Закрыть" onClick={()=>pop('')}><X/></button>
 {modal==='rules'&&<><h2>Как играть</h2><p>Открой игру на ТВ или ноутбуке и создай комнату. Все, включая тебя, сканируют QR телефоном. Можно зайти по коду.</p><p>Соберите от 3 до 12 человек. Первый игрок или ТВ запускает игру и может сделать паузу. Таймер переключает этапы сам.</p><p>Отвечай на вопросы, пиши шутки и рисуй. Иногда один рисует втайне, а остальные придумывают подписи. Голосуйте за чужие работы. В дуэли и стендапе выбирайте лучшую реплику. В комиксе ставьте сердечки за каждый удачный дубль. Авторов узнаете после голосования. Общий счёт появится через 3–4 раунда и в финале.</p><p>За первые три верных ответа +500, +450 и +400. Дальше +300. Считаем по приходу на сервер. За голос +100, в раунде ×2 вдвое больше. Художнику за рисунок к подписям +200.</p><p>В «Не тот вопрос» один игрок получает другой вопрос. По ответам угадай, кто это, и получи 200 очков. За каждый неверный голос остальных этот игрок получает 100. В конце партии вместе закончите новогоднюю речь Деда Мороза. Этот бонус не меняет счёт.</p><p>В «Фотоплёнке» выбирай фото без таймера. Игра продолжится, когда все, кто выбирает снимок, отправят его или пропустят ход. За фото для мема, истории или пикселей +100. За каждый голос в баттле, за подпись или выдумку +100. Если угадал правду, получишь 300. В «Чьей галерее?» за верную догадку +200, а за каждую ошибку или пропуск автору фото +100.</p><p>В финале обычной игры ставь от 0 до 100% очков. В финальном квизе нужен верный ответ, в творческом раунде хотя бы один голос. Если никто не успел составить конкуренцию, ставку за работу вернём.</p><button className="primary" onClick={()=>pop('')}>Понятно!</button></>}
 {modal==='music'&&music.dialog()}
 {modal==='link'&&<><h2>Ссылка на игру</h2><QR url={qr}/><p>{qr}</p><small>Отправь ссылку друзьям или покажи им QR-код.</small></>}
 {modal==='exit'&&<><h2>Выйти из комнаты?</h2><p>{tv?'Запомни адрес этой страницы, чтобы вернуться к экрану игры.':'Пока партия идёт, вернуться можно по QR в том же браузере.'}</p><button className="primary" onClick={()=>{if(!tv&&s.stage==='lobby')perform('leave');else home()}}>Выйти</button></>}
 {modal==='skip'&&<><h2>{selecting?'Завершить выбор фото?':s?.stage==='air'?'Показать следующую часть?':'Завершить этап?'}</h2><p>{selecting?'Уже загруженные фото останутся в игре. Если их нет, передадим ход или пропустим задание.':s?.stage==='air'?'Текущая реплика закончится сразу.':'Ответы, которые ещё не отправили, не засчитаются.'}</p><button className="primary" onClick={()=>perform('skip')}>Завершить</button></>}
 {modal==='kick'&&<><h2>Убрать игрока {old.current.name}?</h2><button className="primary" onClick={()=>perform('kick',{id:old.current.id})}>Убрать</button></>}
 </aside></div>}
 {(error||offline)&&<div role="alert" className="toast">{error||'Нет связи. Подключаемся снова…'}</div>}
 </div>
}

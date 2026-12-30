'use client'
import {useEffect,useState,useRef} from 'react'
import {RefreshCw,Pause,Play,LogOut,SkipForward,List,X} from 'lucide-react'
import {MixButton} from './twists.jsx'
import {allKinds} from '../lib/mix.js'
import {roundCount} from '../lib/levels.js'
import {useVoiceWarmup} from './sound.js'
import {practice} from '../lib/practice.js'
import {Host,Modes,VoiceTest,Highlights} from './show.jsx'
import {RoundDeal} from './deal.jsx'
import {Cameo} from './ded.jsx'
import {Prop} from './props.jsx'
import {Face} from './cast.jsx'

export default function Practice({initialMode='mix',level,singleRound=false,returnToEditor=false,name,icon,exit,music,Round,Ranking,Timer,Confetti,types}){
 const choices=useRef({mix:{length:14,kinds:allKinds}})
 const model=useRef(null)
 if(!model.current)model.current=practice(name,icon,initialMode==='address'?'odd':initialMode,level,undefined,true,level?null:choices.current[initialMode])
 const [v,set]=useState(()=>model.current.state())
 const [started,start]=useState(false),[panel,open]=useState(''),[error,warn]=useState('')
 useVoiceWarmup(music.voice,true,v)
 music.voice.questionDone=turn=>{
  const current=model.current.state()
  if(current.turn===turn&&current.speechPending)cmd('speechReady',turn)
 }
 music.voice.winnerDone=turn=>{
  const current=model.current.state()
  if(current.turn===turn&&current.stage==='show'&&!current.paused)cmd('skip')
 }
 const running=started&&!panel&&!v.paused&&v.stage!=='final'
 function cmd(action,data){
  try{warn('');set(model.current.command(action,data))}
  catch(e){warn(e.message)}
 }
 useEffect(()=>{
  if(!running)return
  let prev=performance.now()
  const id=setInterval(()=>{
   let now=performance.now()
   set(model.current.step(Math.min(500,now-prev)));prev=now
  },160)
  return ()=>clearInterval(id)
 },[running])
 useEffect(()=>{window.scrollTo(0,0);warn('')},[v.turn,started])
 function reset(mode=v.mode){
  model.current=practice(name,icon,mode,level,undefined,true,level?null:choices.current[mode])
  cmd('speed',v.speed)
 }
 function play(i){
   music.voice.unlock();cmd('jump',i);open('');start(true)

 }
 const final=v.stage==='final',playing=started&&!final
 const exitLabel=returnToEditor?'К редактору':level?'К уровням':'В главное меню'
 const speeds=<div className="speed" role="group" aria-label="Скорость таймера">{[1,2,5].map(n=><button key={n} aria-pressed={v.speed===n} onClick={()=>cmd('speed',n)}>×{n}</button>)}</div>
 const iconButton=(label,action,child)=><button className="circle" aria-label={label} title={label} onClick={action}>{child}</button>
 return <>
 <header>
  <div className="left">{iconButton(returnToEditor?'Вернуться к редактору':'Выйти из теста',()=>playing?open('exit'):exit(),<LogOut/>)}<strong className="testlabel">ТЕСТ</strong></div>
  {playing&&!v.arena&&!['air','standings'].includes(v.stage)&&<Cameo s={v} voice={music.voice} hold={!!panel} key={'host-'+ v.turn}/>}
  {playing&&v.stage!=='upload'&&<Timer s={v} voice={music.voice} hold={panel&&panel!=='music'} key={v.turn}/>}
  <div className="right">{playing&&v.stage!=='upload'&&iconButton(v.paused?'Продолжить':'Пауза',()=>cmd('pause'),v.paused?<Play/>:<Pause/>)}
   {music.settings(()=>open('music'))}</div>
 </header>
 {!started?<main className="practice-home">
 <h1>{level?.title||'Игра с ботами'}</h1>
 <p>Ты и четыре бота · {roundCount(v.length)}</p>
 {level?<small>{singleRound?'Проверка одного раунда без финальных ставок':'Пробная партия'} · ответы ботов условные</small>:<Modes mode={v.mode} change={mode=>reset(mode)}/>}
 {!level&&<MixButton s={v} apply={data=>{choices.current[v.mode]=data;reset()}}/>}
 {v.mode==='film'&&<small>В тесте фото остаются на устройстве. Боты используют примеры из игры. В одиночных заданиях можно передать ход боту.</small>}
 <div className="test-team">{v.players.map((p,i)=><div key={p.id}><Face n={p.icon}/><span>{i?p.name:'Ты'}</span></div>)}</div>
 <div className="testsettings"><span>Скорость таймера</span>{speeds}</div>
 {initialMode==='address'&&<button className="primary" onClick={()=>play(v.length)}><Play/>Начать обращение</button>}
 <div className="tryActions"><button className={initialMode==='address'?'roundselect':'primary'} onClick={()=>play(0)}><Play/>Начать тест</button>
 <button className="roundselect" onClick={()=>open('rounds')}><List/>Выбрать раунд</button></div>
 {initialMode!=='address'&&<button className="showlink" onClick={()=>play(v.length)}>Новогоднее обращение</button>}
 <VoiceTest voice={music.voice}/>{!level&&<a className="dedTestLink" href="?ded=1">Посмотреть сценки Деда</a>}
 </main>:final?<main className="final"><Confetti/><Cameo s={v} voice={music.voice} spot="champion"/><h1>Тест завершён!</h1><Host s={v} voice={music.voice}/><Highlights s={v}/><Ranking s={v}/>{v.canReplay&&<button className="roundselect" onClick={()=>cmd('replay')}>Повторить обращение</button>}<button className="roundselect" onClick={()=>{music.voice.stop();reset();start(false)}}>{level?'К началу теста':'Сменить режим'}</button>
 <button className="primary" onClick={()=>{reset();play(0)}}>Сыграть ещё раз</button>
 <button className="roundselect" onClick={()=>open('rounds')}>Выбрать раунд</button><button className="showlink" onClick={exit}>{exitLabel}</button></main>:
 <>
 <div className="testbar">
 <button onClick={()=>open('rounds')}><List/>Раунды</button>{speeds}
 <button onClick={()=>cmd('skip')} title="Перейти к следующему этапу">Дальше<SkipForward/></button></div>
 {!level&&!v.twist&&v.stage==='task'&&!v.finale&&!['artist','portrait'].includes(v.kind)&&<div className="reroll">
 {v.photo&&<button onClick={()=>cmd('refresh','photo')}><RefreshCw size={17}/>Другое фото</button>}
 <button onClick={()=>cmd('refresh','prompt')}><RefreshCw size={17}/>{v.kind==='odd'?'Другая пара':v.opts?'Другой вопрос':'Другое задание'}</button>
 </div>}
 {!v.arena&&v.stage==='show'&&v.players.some(p=>p.gain>0)&&<Confetti key={'confetti'+v.turn}/>}
 <RoundDeal s={v} voice={music.voice} hold={!!panel}/>
 <Round voice={music.voice} hold={panel&&panel!=='music'} key={v.turn} s={v} busy={false} send={value=>cmd('send',value)}/>
 {error&&<div className="toast" role="alert">{error}</div>}
 </>}
 {(panel||v.paused)&&<div className="shade" onClick={e=>{if(e.target===e.currentTarget)open('')}}><aside role="dialog" aria-modal="true">
 {panel&&<button className="circle close" aria-label="Закрыть" onClick={()=>open('')}><X/></button>}
 {panel==='music'?music.dialog():panel==='exit'?<><h2>Выйти из теста?</h2><p>Результаты пробной партии не сохранятся.</p><button className="primary" onClick={exit}>{exitLabel}</button><button className="roundselect" onClick={()=>open('')}>Остаться</button></>:panel==='rounds'?<>
 <h2>Выбери раунд</h2>{started&&<button className="roundselect" onClick={()=>{music.voice.stop();music.voice.pause(false);reset();start(false);open('')}}>{level?'К началу теста':'Сменить режим'}</button>}<small>{started?'Тест начнётся с выбранного раунда. Очки обнулятся.':'После него игра продолжится по порядку.'}</small>
 <div className="roundlist">{model.current.kinds.map((kind,i)=><button key={i} className={'track '+(started&&i===v.idx?'chosen':'')} onClick={()=>play(i)}><b>{i+1}</b><Prop kind={kind}/><span>{i===v.length-1&&!level&&!['odd','film'].includes(v.mode)?'Финал · ':''}{types[kind]}</span></button>)}<button className="track encore" onClick={()=>play(v.length)}><Face n={0}/>Новогоднее обращение</button></div>
 </>:<><h2>Пауза на мандарины</h2><Face n={3}/><button className="primary" onClick={()=>cmd('pause')}>Продолжить</button></>}
 </aside></div>}
 </>
}

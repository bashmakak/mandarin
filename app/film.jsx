'use client'
import {request} from './transport.js'
import {useEffect,useRef,useState} from 'react'
import {Camera,Check,Images,ImagePlus} from 'lucide-react'
import {filmNames} from '../lib/film.js'
import {Face} from './cast.jsx'
import {Host} from './show.jsx'

async function shrink(file){
 const url=URL.createObjectURL(file),img=new Image()
 try{
  img.src=url;await img.decode()
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  for(const [side,q] of [[1200,.82],[1024,.72],[864,.64],[720,.55],[560,.5]]){
   const k=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight))
   c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k))
   ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
   const src=c.toDataURL('image/jpeg',q)
   if(src.startsWith('data:image/jpeg;')&&src.length<228000)return src
  }
  throw Error()
 }finally{URL.revokeObjectURL(url)}
}
function Upload({s,send,busy}){
 const [image,set]=useState(''),[wait,loading]=useState(false),[error,warn]=useState(''),[truth,write]=useState(''),[target,choose]=useState('')
 const input=useRef(null),story=s.kind==='story',pixels=s.kind==='pixels'
 async function pick(e){
  const file=e.target.files?.[0]
  if(!file)return
  e.target.value='';loading(true);warn('');set('')
  try{set(await shrink(file))}catch{warn('Этот снимок не открылся. Выбери другой или сделай скриншот.')}finally{loading(false)}
 }
 return <div className="filmUpload">
  <input type="file" hidden accept="image/*" aria-label="Снимок из галереи" ref={input} onChange={pick}/>
  {image&&<img className="filmPreview" src={image} alt="Предпросмотр снимка"/>}
  <button className={image?'showlink':'secondary'} disabled={wait||busy} onClick={()=>input.current.click()}><ImagePlus size={18}/>{wait?'Готовим фото…':image?'Заменить снимок':'Выбрать фото'}</button>
  {error&&<p role="alert">{error}</p>}
  {story&&<textarea value={truth} onChange={e=>write(e.target.value)} placeholder="Что случилось на самом деле? До 96 символов" aria-label="Настоящая история" maxLength={96}/>}
  {pixels&&<><b>Кто на снимке?</b><div className="filmNames">{s.players.map(p=><button key={p.id} aria-pressed={p.id===target} onClick={()=>choose(p.id)}>{p.name}</button>)}</div></>}
  <small>{s.practice?'В тесте снимок остаётся на устройстве.':'Снимок увидят все в комнате и на ТВ. Выбирай фото с согласия тех, кто в кадре. Проверь, нет ли личных данных.'}</small>
  {image&&<button className="primary" disabled={busy||wait||story&&!truth.trim()||pixels&&!target} onClick={()=>send({image,truth,target})}>{busy?'Отправляем…':s.practice?'Выбрать для теста':'Отправить в игру'}</button>}
  <button className="showlink" disabled={busy||wait} onClick={()=>send(null)}>{s.by?'Передать ход':'Пропустить'}</button>
 </div>
}
function Frame({id,s,auth,pixel=false}){
 const [url,set]=useState(''),[error,warn]=useState(false),[attempt,retry]=useState(0),canvas=useRef(null)
 useEffect(()=>{
  if(s.practice){set(id);return}
  let active=true,object
  const controller=new AbortController()
  async function fetchImage(){
   try{
    const res=await request({...auth,action:'photo',id},controller.signal)
    if(!res.ok)throw Error()
    const blob=await res.blob()
    if(active){object=URL.createObjectURL(blob);set(object)}
   }catch{if(active)warn(true)}
  }
  fetchImage();return()=>{active=false;controller.abort();if(object)URL.revokeObjectURL(object)}
 },[id,attempt])
 useEffect(()=>{
  if(!url||!pixel)return
  const img=new Image(),c=canvas.current,started=Date.now()
  let last=0
  function paint(){
   if(!img.naturalWidth||!c)return
   const left=s.paused?s.left:s.due-s.server-(s.practice?0:Date.now()-started)
   const size=left>20000?7:left>16000?12:left>12000?20:left>8000?32:left>4000?64:240
   if(last===size)return
   last=size
   const ratio=img.naturalWidth/img.naturalHeight
   c.width=Math.max(1,Math.round(size*Math.min(1,ratio)));c.height=Math.max(1,Math.round(size/Math.max(1,ratio)))
   c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  }
  img.onload=paint;img.src=url
  const timer=setInterval(paint,200)
  return()=>{clearInterval(timer);img.onload=null}
 },[url,pixel,s.paused,s.due,s.server])
 if(error)return <span className="filmError" onClick={e=>{e.stopPropagation();warn(false);retry(x=>x+1)}}>Загрузить ещё раз</span>
 if(!url)return <div className="filmLoad"><Images/> Загружаем…</div>
 return pixel?<canvas ref={canvas} aria-label="Снимок постепенно проявляется"/>:<img src={url} alt="Фото из галереи" draggable={false}/>
}
const stageNames={upload:'Без таймера',identify:'Угадай',write:'Версии',vote:'Голосование',show:'Итоги',unmask:'Ответ'}
export default function Film({s,auth,busy,send,voice,hold,Ranking}){
 const [value,write]=useState(''),[page,flip]=useState(0)
 const {kind:k,stage:st,screen:tv}=s,battle=k==='battle',whose=k==='whose',story=k==='story',pixels=k==='pixels',remix=k==='remix'
 const upload=st==='upload',vote=st==='vote',show=st==='show',reveal=show||st==='unmask',guess=st==='identify',can=s.eligible&&!s.sent&&!busy
 const name=id=>s.players.find(p=>p.id===id)?.name
 const split=tv&&s.pool.length>6
 useEffect(()=>{
  if(!split||s.paused)return
  const timer=setInterval(()=>flip(x=>1-x),show?9000:7200)
  return()=>clearInterval(timer)
 },[split,s.paused,show])
 let title=s.question,desc=''
 if(upload){
  if(battle||whose)desc=whose?'Выберите по одному фото. Остальные угадают, кто его прислал.':'Ищите по одному снимку в галерее. За каждый голос +100.'
  else{
   title=s.eligible?(pixels?'Выбери фото одного из игроков':story?'Найди кадр с историей':'Выбери фото для мема'):name(s.by)+' выбирает фото'
   desc=pixels?'Отметь одного человека в кадре. Остальные угадают его по пикселям.':story?'Автор напишет правду, а остальные придумают свои версии.':s.question
   if(!s.eligible)desc=pixels?'Скоро начнём угадывать, кто на фото. Чем быстрее, тем больше очков!':desc
   else desc+=' За снимок +100.'
  }
 }
 if(st==='write'){
  if(story)title='Придумай правдоподобную версию'
  desc=!tv&&!s.eligible?'Твой снимок в игре! Друзья готовят ответы.':story?'За каждого, кто поверит в твою историю, +100.':'Одна подпись с каждого. За голос +100.'
 }
 if(vote)desc=story?(s.by===s.id?'Ты знаешь правду. Посмотрим, кто её угадает!':'Найди правду среди выдумок. За верный ответ +300.'):'Голосуйте за чужую работу. За каждый голос +100.'
 if(guess){
  if(whose)title='Кто прислал это фото?'
  desc=!tv&&!s.eligible?(whose?'Не выдавай себя! Тебе +100 за каждую ошибку или пропуск.':'Ты знаешь ответ. Не выдавай себя!'):whose?'Угадавшим +200. Автору +100 за каждую ошибку или пропуск.':'Одна попытка. За верный ответ +500, +450, +400, дальше +300.'
 }
 if(reveal){
  if(s.empty){title='Ни одного кадра!';desc='Переходим дальше.'}
  else if(whose||pixels){
   title=whose?'Фото прислал игрок «'+name(s.by)+'»':'В кадре — '+name(s.target)+'!'
   desc=s.right?.length?'Угадали · '+s.right.map(name).join(', '):'Никто не угадал'
   if(whose&&s.authorBonus!=null)desc+=' · Автору за фото +'+s.authorBonus
  }else if(story){title='Как всё было на самом деле';desc=name(s.by)+' · «'+s.truth+'»'}
  else desc=s.pool.length<2?'Вне конкурса':s.pool[0]?.votes?'За каждый голос +100':'Никто не проголосовал'
 }
 const sender=s.by&&name(s.by)
 return <section className={'round filmRound '+(battle?'filmBattle ':'')+(s.pool.length?'filmResults ':'')+(show?'filmShow':'')}>
  <div className="roundtop"><span>{s.idx+1} / {s.length}</span><b>{filmNames[k]}</b><span>{whose&&s.total?s.number+' из '+s.total:stageNames[st]}</span></div>
  <h1>{title}</h1><p className="desc">{desc}</p>
  {upload&&tv&&<div className="filmWait"><Camera size={62}/><b>{s.by?sender:'Снимки с телефонов'}</b><span>{s.by?'Ждём фото или передачу хода':s.answers+' из '+s.players.length+' готовы'}</span></div>}
  {upload&&!tv&&s.eligible&&!s.sent&&<Upload {...{s,send,busy}}/>}
  {s.frame&&<div className="filmFrame"><Frame id={s.frame} {...{auth,s}} pixel={pixels&&guess}/>{remix&&show&&s.pool[0]?.votes>0&&<strong>{s.pool[0].data}</strong>}</div>}
  {guess&&!tv&&s.eligible&&<div className="filmNames">{s.players.filter(p=>!whose||p.id!==s.id).map(p=><button key={p.id} disabled={!can} aria-pressed={s.mine===p.id} onClick={()=>send(p.id)}><Face n={p.icon}/>{p.name}</button>)}</div>}
  {st==='write'&&!tv&&!s.sent&&s.eligible&&<form className="answer" onSubmit={e=>{e.preventDefault();if(can&&value.trim())send(value)}}><textarea value={value} onChange={e=>write(e.target.value)} placeholder={story?'Что тут произошло?':'Твоя подпись…'} maxLength={96}/><small>{value.length} / 96</small><button className="primary" disabled={!can||!value.trim()}>Отправить</button></form>}
  {split&&<span className="part">{page*6+1}–{Math.min(s.pool.length,page*6+6)} из {s.pool.length}</span>}
  {!!s.pool.length&&<div className="pool filmPool">{(split?s.pool.slice(page*6,page*6+6):s.pool).map(a=><button key={a.num} data-reading={voice?.reading===a.num||undefined} disabled={!can||!vote||a.mine} className={vote?s.mine===a.num?'picked':a.mine?'ours':'':(story?a.author===s.by:a.votes&&a.votes===s.pool[0].votes)?'winner':''} onClick={()=>send(a.num)}>
   <b>{a.num+1}</b>{a.frame?<Frame id={a.frame} {...{s,auth}}/>:<span>{a.data}</span>}
   {vote&&a.mine&&<small>Твоя работа</small>}{show&&<small>{story&&a.author===s.by?'Правда · ':''}{name(a.author)} · {a.votes} ♥</small>}
  </button>)}</div>}
  {s.sent&&<div className="accepted"><Check/>{upload?s.mine?'Фото принято':'Ход пропущен':vote?'Голос принят':'Ответ принят'}</div>}
  {upload&&s.sent&&!s.due&&<small>Ждём остальных. Игра продолжится автоматически.</small>}
  {!reveal&&!(tv&&upload)&&<div className="readyline"><span>{vote?'Голосов':'Готово'} · {s.answers} / {s.players.filter(p=>p.expected).length||(whose?s.players.length-1:1)}</span></div>}
  {show&&<Ranking s={s}/>}
  {voice&&<Host s={s} voice={voice} hold={hold}/>}
 </section>
}


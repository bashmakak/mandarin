'use client'
import {followKeyboard} from './level-viewport.js'
import {VoiceStudio,VoiceProgress} from './voice-studio.jsx'
import {exportAudio,unpackAudio,importAudio,generate} from './ded3.js'
import {useState,useRef,useEffect,useMemo} from 'react'
import {Plus,Upload,Download,Play,Pencil,Trash2,ChevronUp,ChevronDown,Check,X,Copy,Bot,ArrowLeft,Layers,Share2,GripVertical,Search,Monitor,Smartphone,AlertCircle,ChevronLeft,ChevronRight,Undo2,List,MoreHorizontal,ImagePlus} from 'lucide-react'
import {photos} from '../lib/prompts.js'
import {picture,templates} from '../lib/memes.js'
import {isQuiz,roundCount,validateLevel,levelKinds,maxRounds} from '../lib/levels.js'
import {freshRound,editableRound,blankLevel,rules,bankRounds,templateLevel,roundIssues,levelIssues,levelWarnings,estimateMinutes,packLevel,packDraft,parseLevelFile,bulkRounds,readLibrary,persistDraft,commitDraft} from '../lib/level-editor.js'
import {create,act,view} from '../lib/game.js'
import {Scene,LevelCards} from './cast.jsx'
import {Prop} from './props.jsx'
import {isLevelPhotoData,checkLevelPhoto,maxLevelPhotoChars,maxLevelRequest} from '../lib/film-storage.js'
import {shrinkPhoto} from './photo-file.js'

const examples={joke:'Напиши ситуацию или вопрос, на который хочется ответить смешно.',dub:'Опиши ситуацию. Какую реплику должен произнести герой?',advice:'Какой плохой совет должны дать игроки?',draw:'Например, дед пытается собрать ёлку.',artist:'Что должен нарисовать один игрок?',meme:'Как подписать этот кадр?',quiz:'Напиши вопрос с одним верным ответом.',puzzle:'Напиши вопрос с подвохом.',chain:'Задай тему для забавной цепочки.'}
const titleOf=l=>l.title.trim()||'Без названия'
const dateOf=t=>new Date(t||Date.now()).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const finale=(level,i)=>i>0&&i===level.rounds.length-1&&!['chain','artist'].includes(level.rounds[i]?.kind)
const draftRecord=(level,target=null)=>({key:null,raw:null,target:target?.key||null,base:target?.raw||null,index:0,level:{title:level.title,rounds:level.rounds.map(editableRound)}})
const fileName=(level,draft)=>((titleOf(level).replace(/[^а-яёa-z0-9_-]+/gi,'-').replace(/^-+|-+$/g,'')||'Уровень')+(draft?'-черновик':'')+'.mandarin.json')
async function makeFile(level,draft){
 const payload=draft?packDraft(level):packLevel(level)
 const audio=await exportAudio(payload.level.rounds)
 if(audio.length)payload.ded3=audio
 return new File([JSON.stringify(payload,null,2)],fileName(level,draft),{type:'application/json'})
}
function downloadFile(file){
 const url=URL.createObjectURL(file),a=document.createElement('a')
 a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function IconButton({label,Icon,onClick,disabled=false}){return <button type="button" className="lvIcon" title={label} aria-label={label} disabled={disabled} onClick={onClick}><Icon size={18}/></button>}
function IssueText({issues,field}){const rows=issues.filter(x=>x.field===field);return rows.length?<span className="lvInlineError">{rows.map(x=>x.message).join(' ')}</span>:null}
function Preview({round,Round,idx,length,final,isOpen,onClose,onTest,testDisabled,hasTest}){
 const [device,setDevice]=useState('phone'),[result,setResult]=useState(false)
 useEffect(()=>setResult(false),[idx,round.kind])
 const state=useMemo(()=>{
  // Make a harmless sample of even incomplete fields locally, using the same game
  // state and Round component. Nothing goes to the room service or narrator.
  const quiz=isQuiz(round.kind)
  const r={...round,text:round.text.trim()||'Твоё задание появится здесь'}
  if(quiz){r.opts=r.opts.map((v,i)=>v.trim()||('Вариант '+'АБВГ'[i]));r.opts=r.opts.map((v,i)=>r.opts.indexOf(v)===i?v:(v.slice(0,40)+' '+(i+1)));r.correct=r.correct>=0?r.correct:0}
  if(r.kind==='meme'&&!r.photo)r.photo=photos[0]
  let valid
  try{valid=validateLevel({title:'Превью',rounds:[r]})}catch{
   valid=validateLevel({title:'Превью',rounds:[{...freshRound(r.kind),text:r.text.slice(0,150)||'Задание',opts:['А','Б','В','Г'],correct:0,photo:photos[0]}]})
  }
  const s=create('ПРЕВЬЮ','tv')
  for(const [i,name] of ['Ты','Снежка','Жора','Батон','Дед'].entries())act(s,{key:'p'+i,action:'join',name,icon:i},0)
  act(s,{key:'tv',turn:s.turn,action:'level',level:valid},0)
  act(s,{key:'tv',turn:s.turn,action:'start'},0)
  const current=s.deck[0]
  if(current.kind==='artist')current.artist=s.players[0].id
  // Keep the author's entered order in a static preview. Actual game shuffles.
  if(quiz){current.opts=valid.rounds[0].opts;current.correct=valid.rounds[0].correct;if(result&&round.correct>=0)s.stage='show'}
  if(!quiz)current.text=r.text.replaceAll('@','Жора')
  const v=view(s,device==='tv'?'tv':'p0',0)
  return {...v,idx,length,finale:final,practice:true,speed:1,paused:true}
 },[round,device,result,idx,length,final])
 return <section className={'lvPreviewCol '+(isOpen?'lvMobileOpen':'')}>
 <div className="lvSectionTitle"><b>Предпросмотр</b><button className="lvSoft lvPreviewClose" onClick={onClose}>Закрыть</button></div>
 <div className="lvTabs" role="group" aria-label="Экран превью"><button aria-pressed={device==='phone'} onClick={()=>setDevice('phone')}><Smartphone size={17}/> Телефон</button><button aria-pressed={device==='tv'} onClick={()=>setDevice('tv')}><Monitor size={17}/> ТВ</button></div>
 <button className="lvSoft lvWide" disabled={testDisabled} onClick={onTest}><Bot size={18}/> Проверить раунд с ботами</button>{!hasTest&&<small>Тест доступен до создания комнаты.</small>}
 <div className={'lvPreview '+(device==='tv'?'lvTv':'lvPhone')} inert aria-hidden="true"><div className={device==='tv'?'tv':'phone'}><Round s={state} busy send={()=>{}} hold={true} key={round.kind+device+String(result)}/></div></div>
 {round.kind==='meme'&&!round.photo&&<small>Показана временная картинка. Выбери мем или своё фото.</small>}
 {isQuiz(round.kind)&&<><small>В игре варианты перемешиваются.</small><button className="lvSoft" disabled={round.correct<0} onClick={()=>setResult(v=>!v)}>{result?'Показать вопрос':'Показать результат'}</button>{result&&round.correct>=0&&<small>Верный ответ: {round.opts[round.correct]||'—'}. {round.why}</small>}</>}
 <div className="lvPreviewInfo"><b>{levelKinds[round.kind]}</b><small>{rules[round.kind]}</small>{final&&<small>Финал: перед заданием игроки делают ставки.</small>}</div>

 </section>
}
export default function Levels({room,close,launch,test,busy,Round,resume,consumeResume}){
 const [autoVoice,setAutoVoice]=useState(false)
 const [library,setLibrary]=useState({saved:[],drafts:[]}),[record,setRecord]=useState(null),[notice,notify]=useState(''),[error,fail]=useState(''),[persisted,setPersisted]=useState(true)
 const [panel,setPanel]=useState(null),[kind,setKind]=useState('joke'),[query,setQuery]=useState(''),[photo,setPhoto]=useState(''),[bulk,setBulk]=useState(''),[bulkPreview,setBulkPreview]=useState(null),[incoming,setIncoming]=useState(null),[bankSelected,setBankSelected]=useState([]),[photoLoading,setPhotoLoading]=useState(false)
 const [position,setPosition]=useState(null),[undo,setUndo]=useState(null),[players,setPlayers]=useState(5),[previewOpen,setPreviewOpen]=useState(false),[roundsOpen,setRoundsOpen]=useState(false),[showCheck,setShowCheck]=useState(false),[confirm,ask]=useState(null)
 const input=useRef(null),ownPhotoInput=useRef(null),root=useRef(null),editor=useRef(null),titleInput=useRef(null),question=useRef(null),latest=useRef(null),drag=useRef(null)
 const active=record?.level.rounds[record.index],level=record?.level,index=record?.index||0
 const issues=useMemo(()=>level?levelIssues(level):[],[level])
 const warnings=useMemo(()=>level?levelWarnings(level):[],[level])
 const activeIssues=active?issues.filter(e=>e.idx===index):[]
 const validRounds=level?level.rounds.length-new Set(issues.flatMap(e=>e.idx===null?[]:[e.idx])).size:0
 const remaining=maxRounds-(level?.rounds.length||0)
 function reload(){try{setLibrary(readLibrary(localStorage))}catch{fail('Браузер запретил доступ к локальному хранилищу. Можно скачать файл.');setPersisted(false)}}
 function write(next,{quiet=false}={}){
  let saved=next
  try{saved=persistDraft(localStorage,next);setPersisted(true);if(saved.conflict)notify('Черновик изменился в другой вкладке. Сохранена отдельная копия.')}
  catch{setPersisted(false);if(!quiet)fail('Не удалось сохранить черновик. Скачай резервную копию перед выходом.')}
  latest.current=saved;setRecord(saved);return saved
 }
 function startEditing(l,target=null,draft=null){
  notify('');fail('');setUndo(null);setShowCheck(false);setRoundsOpen(false);setPreviewOpen(false);setPanel(null)
  const existing=target&&library.drafts.find(d=>d.target===target.key&&d.base===target.raw)
  write(draft||existing||draftRecord(l,target))
  editor.current?.scrollTo(0,0)
 }
 useEffect(()=>{
  reload();const overflow=document.body.style.overflow;document.body.style.overflow='hidden'
  root.current.focus({preventScroll:true})
  const unfollow=followKeyboard(root.current)
  if(resume){startEditing(resume.level,null,resume);consumeResume?.()}
  const dismissMenus=e=>root.current?.querySelectorAll('details[open]').forEach(menu=>{if(!menu.contains(e.target))menu.open=false})
  window.addEventListener('storage',reload);window.addEventListener('pointerdown',dismissMenus)
  return ()=>{document.body.style.overflow=overflow;window.removeEventListener('storage',reload);window.removeEventListener('pointerdown',dismissMenus);unfollow()}
 },[])
 useEffect(()=>{
  if(!record||persisted)return
  const stop=e=>{e.preventDefault();e.returnValue=''}
  window.addEventListener('beforeunload',stop);return()=>window.removeEventListener('beforeunload',stop)
 },[!!record,persisted])
 function shelf(force=false){
  if(record&&!persisted&&!force){ask({type:'exit'});return}
  latest.current=null;setRecord(null);setPanel(null);setUndo(null);setShowCheck(false);setRoundsOpen(false);setPreviewOpen(false);reload();root.current?.scrollTo(0,0)
 }
 function back(){
  if(busy)return
  const menu=root.current?.querySelector('details[open]');if(menu){menu.open=false;return}
  if(confirm){ask(null);return}
  if(panel){setPanel(null);return}
  if(previewOpen){setPreviewOpen(false);return}
  if(roundsOpen){setRoundsOpen(false);return}
  if(record){shelf();return}
  close()
 }
 function patch(p,index=latest.current.index){const r=latest.current;fail('');write({...r,index,level:{...r.level,...p}})}
 function update(p){const r=latest.current;patch({rounds:r.level.rounds.map((v,i)=>i===r.index?{...v,...p}:v)})}
 function scrollToRound(){
  if(!matchMedia('(max-width:700px)').matches)return
  requestAnimationFrame(()=>{
   const panel=root.current,round=editor.current
   if(panel&&round)panel.scrollTop+=round.getBoundingClientRect().top-panel.querySelector('.lvTop').getBoundingClientRect().bottom-9
  })
 }
 function select(i,scroll=true){
  const r=latest.current;if(i<0||i>=r.level.rounds.length)return
  write({...r,index:i},{quiet:true});setRoundsOpen(false);if(scroll)scrollToRound()
 }
 function addAt(i){setPosition(i);setKind('joke');setQuery('');setBulk('');setBulkPreview(null);setBankSelected([]);setPanel('add')}
 function insert(rounds){
  if(!rounds.length)return
  const r=latest.current,at=position??r.level.rounds.length
  if(rounds.length>maxRounds-r.level.rounds.length){fail('Не хватает свободных раундов.');return}
  const a=r.level.rounds.slice();a.splice(at,0,...rounds.map(editableRound));patch({rounds:a},at);setPanel(null);setRoundsOpen(false);scrollToRound()
 }
 function move(from,to){
  if(from===to||from<0||to<0||to>=level.rounds.length)return
  const a=level.rounds.slice(),current=a[index],item=a.splice(from,1)[0];a.splice(to,0,item);patch({rounds:a},a.indexOf(current))
 }
 function duplicate(){
  if(!remaining)return
  const a=level.rounds.slice();a.splice(index+1,0,editableRound(active));patch({rounds:a},index+1)
 }
 function deleteRound(){
  if(level.rounds.length<2)return
  const a=level.rounds.slice(),item=a.splice(index,1)[0];setUndo({item,index});patch({rounds:a},Math.min(index,a.length-1))
 }
 function undoDelete(){
  if(!undo||!remaining)return
  const a=level.rounds.slice(),at=Math.min(undo.index,a.length);a.splice(at,0,editableRound(undo.item));setUndo(null);patch({rounds:a},at)
 }
 function saveReady(play=false){
  const r=latest.current
  const errors=levelIssues(r.level)
  if(errors.length){setShowCheck(true);focusIssue(errors[0]);return}
  let saved
  try{saved=commitDraft(localStorage,r)}catch{fail('Не удалось сохранить уровень. Скачай файл уровня или освободи место.');return}
  if(autoVoice)generate(saved.level.rounds)
  shelf(true);notify(saved.conflict?'Исходный уровень изменился в другой вкладке. Сохранена отдельная копия.':'Уровень «'+saved.level.title+'» готов к игре.')
  if(play)launch(saved.level)
 }
 async function exportFile(l,asDraft=false,share=false){
  try{
   const file=await makeFile(l,asDraft)
   if(share&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],title:titleOf(l)});return}catch(e){if(e.name==='AbortError')return}
   }
   downloadFile(file);notify('Файл готов. Передай его на другое устройство и открой «Импортировать уровень».')
  }catch(e){fail(e.message||'Не получилось скачать файл.')}
 }
 async function importFile(file){
  if(!file)return
  fail('');notify('')
  try{
   if(file.size>maxLevelRequest+34000000)throw Error('Файл слишком большой.')
   const text=await file.text(),parsed=parseLevelFile(text),raw=JSON.parse(text)
   if(JSON.stringify(raw.level).length>maxLevelRequest+100000)throw Error('Файл слишком большой.')
   parsed.audio=unpackAudio(parsed.level.rounds,raw.ded3)
   setIncoming(parsed);setPanel('import')
  }catch(e){fail(e.message)}
 }
 async function acceptImport(){
  if(!incoming)return
  const parsed=incoming;setIncoming(null);setPanel(null)
  if(parsed.audio?.length)await importAudio(parsed.audio)
  if(parsed.draft){startEditing(parsed.level);notify('Черновик импортирован.');return}
  try{const item=commitDraft(localStorage,draftRecord(parsed.level));reload();notify('Уровень «'+item.level.title+'» импортирован.')}
  catch(e){startEditing(parsed.level);fail('Не удалось сохранить импорт. Скачай резервную копию.')}
 }
 function remove(item){
  ask(null)
  try{if(localStorage.getItem(item.key)!==item.raw){reload();fail('Запись изменилась в другой вкладке.');return}localStorage.removeItem(item.key);reload();notify('Запись удалена с устройства.')}
  catch{fail('Не удалось удалить запись.')}
 }
 function focusIssue(issue){
  if(issue.idx!==null){select(issue.idx);requestAnimationFrame(()=>document.getElementById('lv-field-'+(issue.field==='opts'?'opts0':issue.field))?.focus())}
  else if(issue.field==='title')titleInput.current?.focus()
 }
 function startTest(single){
  if(!test)return
  const r=latest.current
  try{
   const l=single?validateLevel({title:r.level.title.trim()||'Проверка раунда',rounds:[r.level.rounds[r.index]]}):validateLevel(r.level)
   test(l,r,single)
  }catch(e){fail(e.message);setShowCheck(true)}
 }
 function openPhotos(){setQuery('');setPhoto(isLevelPhotoData(active.photo)?'':active.photo);setPanel('photos')}
 async function pickOwnPhoto(e){
  const file=e.target.files?.[0];e.target.value=''
  if(!file||photoLoading)return
  const start=latest.current,target=start?.level.rounds[start.index]
  if(!target||target.kind!=='meme')return
  fail('');setPhotoLoading(true)
  try{
   const image=await shrinkPhoto(file,{maxChars:maxLevelPhotoChars,level:true});checkLevelPhoto(image)
   const now=latest.current
   if(!now||now.level.rounds[now.index]!==target){fail('Раунд изменился. Выбери фото ещё раз.');return}
   update({photo:image});setPanel(null)
  }catch{fail(file.size>25*1024*1024?'Фото больше 25 МБ.':'Не удалось открыть фото. Попробуй другой снимок или скриншот.')}
  finally{setPhotoLoading(false)}
 }
 function openBank(){fail('');setKind(active.kind);setQuery('');setPanel('replace')}
 function chooseType(v){update({kind:v});setPanel(null)}
 const rowLabel=(r,i)=>'Раунд '+(i+1)+' · '+levelKinds[r.kind]
 const currentIsDraft=issues.length>0
 const [mins,maxmins]=level?estimateMinutes(level.rounds,players):[0,0]
 const bank=useMemo(()=>['bank','replace'].includes(panel)?bankRounds(kind).map((r,i)=>({r,i})).filter(({r})=>r.text.toLowerCase().includes(query.toLowerCase())):[],[panel,kind,query])
 const savedCard=(item,draft)=> <article key={item.key} className="lvTile">
 <div className="lvTileMain"><div><h3>{titleOf(item.level)}</h3><div className="lvMeta"><span className={'lvBadge '+(draft?'draft':'ready')}>{draft?'Черновик':'Готов'}</span><span>{roundCount(item.level.rounds.length)}</span><span>{dateOf(item.time)}</span></div></div></div>
 <div className="lvTileActions">
 <button className="lvSoft lvPlay" disabled={busy} onClick={()=>draft?startEditing(item.level,null,item):launch(item.level)}>{draft?<Pencil/>:<Play/>}{draft?'Продолжить':room?'Выбрать':'Играть'}</button>
 {!draft&&<button className="lvSoft lvEditButton" onClick={()=>startEditing(item.level,item)}><Pencil/>Изменить</button>}
 <button className="lvSoft lvExportButton" onClick={()=>exportFile(item.level,draft)}><Download/>Скачать</button>
 <details className="lvMore"><summary aria-label="Действия с уровнем"><MoreHorizontal size={20}/></summary><div className="lvMenu" onClick={e=>{if(e.target.closest('button'))e.currentTarget.parentElement.open=false}}>
 <button onClick={()=>exportFile(item.level,draft,true)}><Share2/>Поделиться</button>
 {!draft&&test&&<button disabled={busy} onClick={()=>test(item.level,null,false)}><Bot/>С ботами</button>}
 <button onClick={()=>startEditing({...item.level,title:(titleOf(item.level).slice(0,39)+' — копия').slice(0,48)})}><Copy/>Создать копию</button>
 <button className="lvDanger" onClick={()=>ask({type:'remove',item})}><Trash2/>Удалить уровень</button>
 </div></details>
 </div></article>
 const confirmExit=()=>{ask(null);shelf(true)}
 return <div className="lvShade" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();back()}}}>
 <Scene/><div className="lvWindow"><section tabIndex={-1} ref={root} className={'lvPanel '+(record?'lvEditing':'lvShelf')} role="dialog" aria-modal="true" aria-label="Мои уровни">
 <div className="lvTop">
 <div className="lvTopStart"><IconButton label={record?'К списку уровней':'Закрыть'} Icon={record?ArrowLeft:X} onClick={back} disabled={busy}/>{record?<h2>Свой уровень</h2>:<h2 className="lvLibraryTopLabel">Мандариновый замес</h2>}</div>
 {record?<div className="lvTopActions"><span className={'lvSaveState '+(persisted?'':'bad')}>{persisted?'Сохранено':'Не сохранено'}</span><button className="lvGo" disabled={busy} onClick={()=>saveReady()}>Готово</button></div>:null}
 </div>
 {error&&<div role="alert" className="lvError"><span>{error}</span><IconButton label="Закрыть сообщение" Icon={X} onClick={()=>fail('')}/></div>}
 {notice&&<div role="status" className="lvDone"><span>{notice}</span><IconButton label="Закрыть сообщение" Icon={X} onClick={()=>notify('')}/></div>}
 <input ref={input} hidden type="file" accept=".json,application/json" onChange={e=>{importFile(e.target.files?.[0]);e.target.value=''}}/>
 {!record?<div className="lvLibrary">
  <div className="lvLibraryHero"><LevelCards/><h1>Мои уровни</h1></div>
  <VoiceProgress setAuto={setAutoVoice}/>
  <div className="lvLibraryHead"><button className="lvGo" onClick={()=>startEditing(blankLevel())}><Plus/>Создать с нуля</button><button className="lvSoft lvImport" onClick={()=>input.current.click()}><Upload/>Импорт</button></div>
  <div className="lvSectionTitle"><b>Сохранённые</b><small>{library.saved.length+library.drafts.length} на этом устройстве</small></div>
  {library.drafts.map(item=>savedCard(item,true))}
  {library.saved.map(item=>savedCard(item,false))}
  {!library.saved.length&&!library.drafts.length&&<div className="lvEmpty"><p>Пока нет своих уровней</p></div>}
  <div className="lvSectionTitle lvTemplateTitle"><b>Начать с шаблона</b><small>Все задания редактируются</small></div>
  <div className="lvTemplates">{[[7,'Блиц'],[14,'Вечеринка'],[21,'Марафон']].map(([n,name])=><button key={n} onClick={()=>startEditing(templateLevel(n))}><b>{name}</b><small>{roundCount(n)}</small></button>)}</div>
  <p className="lvTransfer">Чтобы перенести уровень, скачай его и импортируй файл на другом устройстве.</p>
 </div>:<>
 <div className="lvOverview">
  <div className="lvTitleBlock">
   <label className="lvField lvTitleField"><span className="lvTitleLabel">Название уровня</span><input id="lv-field-title" ref={titleInput} maxLength={48} value={level.title} placeholder="Название уровня" onChange={e=>patch({title:e.target.value})}/><IssueText issues={issues.filter(e=>e.idx===null)} field="title"/></label>
   <div className="lvLevelMeta"><span className={validRounds===level.rounds.length?'lvReadyText':''}>{validRounds}/{level.rounds.length} готовы</span><span>·</span><span>~{mins}–{maxmins} мин</span><select aria-label="Сколько игроков для расчёта времени" value={players} onChange={e=>setPlayers(+e.target.value)}>{Array.from({length:10},(_,i)=><option key={i+3} value={i+3}>{i+3} игроков</option>)}</select></div>
  </div>
  <div className="lvOverviewActions"><button className="lvSoft" onClick={()=>exportFile(level,currentIsDraft)}><Download/>Скачать{currentIsDraft?' черновик':''}</button><button className="lvIcon lvShare" aria-label="Поделиться" title="Поделиться" onClick={()=>exportFile(level,currentIsDraft,true)}><Share2 size={18}/></button></div>
 </div>
 {showCheck&&<div className="lvChecklist"><div className="lvSectionTitle"><b>{issues.length?'Проверь перед запуском: '+issues.length:'Всё готово к игре!'}</b><IconButton label="Скрыть проверку" Icon={X} onClick={()=>setShowCheck(false)}/></div>{issues.map((e,i)=><button key={i} onClick={()=>focusIssue(e)}>{e.idx===null?'Уровень':'Раунд '+(e.idx+1)} · {e.message}</button>)}{warnings.map(w=><small key={w}>Совет: {w}</small>)}</div>}
 <div className="lvMobileNav"><button className="lvSoft" onClick={()=>setRoundsOpen(true)}><List/>Раунды {index+1}/{level.rounds.length}</button><button className="lvSoft" onClick={()=>setPreviewOpen(true)}><Monitor/>Превью</button><button className="lvSoft lvCheckButton" onClick={()=>{setShowCheck(v=>!v);if(issues.length)focusIssue(issues[0])}}><Check/>Проверка</button></div>
 <div className="lvGrid">
  <section className={'lvList '+(roundsOpen?'lvMobileOpen':'')}>
   <div className="lvSectionTitle"><b>Раунды</b><button className="lvSoft lvMobileOnly" onClick={()=>setRoundsOpen(false)}>Закрыть</button><small>{level.rounds.length}/21</small></div>
   <div className="lvSteps">{level.rounds.map((r,i)=>{
    const ok=!issues.some(e=>e.idx===i)
    return <div className="lvStepWrap" key={i} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag.current!==null)move(drag.current,i);drag.current=null}}>
     <button className="lvInsert" aria-label={'Вставить перед раундом '+(i+1)} title={'Вставить перед раундом '+(i+1)} disabled={!remaining} onClick={()=>addAt(i)}><Plus size={13}/></button>
     <div className={'lvStep '+(i===index?'selectedRound':'')}><span draggable onDragStart={e=>{drag.current=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move'}} onDragEnd={()=>{drag.current=null}} title="Перетащи раунд" className="lvHandle"><GripVertical size={16}/></span><button aria-pressed={i===index} onClick={()=>select(i)}><span className="lvRoundNo">{i+1}</span><Prop kind={r.kind}/><span><b>{levelKinds[r.kind]}{finale(level,i)?' · Финал':''}</b><small>{r.text||'Новое задание'}</small></span><span className={ok?'lvOk':'lvNotReady'} aria-label={ok?'Готов':'Нужно заполнить'}>{ok?<Check size={17}/>:<AlertCircle size={17}/>}</span></button></div>
    </div>
   })}</div>
   <button className="lvSoft lvWide lvAddButton" disabled={!remaining} onClick={()=>addAt(level.rounds.length)}><Plus/>Добавить раунд</button>
   <button className="lvSoft lvWide" disabled={!remaining} onClick={()=>{setPosition(level.rounds.length);setKind('joke');setBulk('');setBulkPreview(null);setPanel('bulk')}}>Вставить список заданий</button>
  </section>
  <section ref={editor} className="lvRound">
   <div className="lvRoundTop"><div><span className="lvEyebrow">Раунд {index+1} из {level.rounds.length}</span><button aria-label="Сменить тип" className="lvTypeSelect" onClick={()=>setPanel('type')}><Prop kind={active.kind}/><span>{levelKinds[active.kind]}</span><ChevronDown size={18}/></button></div><details className="lvMore lvRoundMenu"><summary aria-label="Действия с раундом"><MoreHorizontal size={22}/></summary><div className="lvMenu" onClick={e=>{if(e.target.closest('button'))e.currentTarget.parentElement.open=false}}><button disabled={!index} onClick={()=>move(index,index-1)}><ChevronUp/>Поднять раунд</button><button disabled={index===level.rounds.length-1} onClick={()=>move(index,index+1)}><ChevronDown/>Опустить раунд</button><button disabled={!remaining} onClick={duplicate}><Copy/>Дублировать раунд</button><button className="lvDanger" disabled={level.rounds.length<2} onClick={deleteRound}><Trash2/>Удалить раунд</button></div></details></div>
   {undo&&<div className="lvUndo"><span>Раунд удалён.</span><button className="lvSoft" disabled={!remaining} onClick={undoDelete}><Undo2 size={16}/> Отменить</button></div>}
   {!isQuiz(active.kind)&&<p className="lvRule">{rules[active.kind]}</p>}
   <div className="lvField lvQuestion"><div className="lvQuestionHead"><label htmlFor="lv-field-text">{isQuiz(active.kind)?'Вопрос':'Задание'}</label><button className="lvSoft" onClick={openBank}><Layers/>Из банка игры</button></div><textarea id="lv-field-text" ref={question} value={active.text} maxLength={150} rows={4} placeholder={examples[active.kind]} aria-invalid={activeIssues.some(e=>e.field==='text')} onChange={e=>update({text:e.target.value})}/><span className="lvFieldFoot"><IssueText issues={activeIssues} field="text"/><small>{active.text.length}/150</small></span></div>
   {!isQuiz(active.kind)&&<div className="lvBar"><button className="lvSoft" disabled={active.text.length>=150} onClick={()=>{
    const el=question.current,start=el?.selectionStart??active.text.length,end=el?.selectionEnd??start
    const text=active.text.slice(0,start)+'@'+active.text.slice(end);if(text.length>150)return;update({text});requestAnimationFrame(()=>{el?.focus();el?.setSelectionRange(start+1,start+1)})
   }}>+ Имя игрока</button><small>@ в тексте = ник одного игрока.</small></div>}
   {isQuiz(active.kind)&&<div className="lvQuizFields"><b>Варианты ответа</b><small>Выбери правильный ответ. В игре варианты перемешаются.</small>
   {active.opts.map((v,i)=><div className={'lvOption lvAnswer-'+i+(active.correct===i?' lvCorrect':'')} key={i}><button id={i===0?'lv-field-correct':undefined} aria-label={'Верный ответ '+(i+1)} aria-pressed={active.correct===i} onClick={()=>update({correct:i})}>{active.correct===i?<Check/>:'АБВГ'[i]}</button><label><input id={'lv-field-opts'+i} value={v} maxLength={44} placeholder={'Вариант '+'АБВГ'[i]} aria-label={'Вариант '+(i+1)} onChange={e=>update({opts:active.opts.map((a,j)=>j===i?e.target.value:a)})}/><span className="lvFieldFoot"><IssueText issues={activeIssues} field={'opts'+i}/><small>{v.length}/44</small></span></label></div>)}
   <IssueText issues={activeIssues} field="opts"/><IssueText issues={activeIssues} field="correct"/>
   <label className="lvField">Пояснение (необязательно)<textarea rows={2} id="lv-field-why" maxLength={100} value={active.why} placeholder="Появится после ответа" onChange={e=>update({why:e.target.value})}/><span className="lvFieldFoot"><IssueText issues={activeIssues} field="why"/><small>{active.why.length}/100</small></span></label></div>}
   <VoiceStudio level={level} round={active} auto={autoVoice} setAuto={setAutoVoice}/>
   {active.kind==='meme'&&<div className="lvMemeField"><b>Изображение</b>{active.photo&&<img src={picture(active.photo)} alt={isLevelPhotoData(active.photo)?'Своё фото':templates[active.photo]?.name||'Мем'}/>}
   <input type="file" ref={ownPhotoInput} hidden accept="image/*" aria-label="Своё фото из галереи" onChange={pickOwnPhoto}/>
   <div className="lvPhotoChoices"><button id="lv-field-photo" className="lvSoft" onClick={openPhotos}><Layers/>Выбрать мем</button><button className="lvSoft lvOwnPhoto" disabled={photoLoading||busy} onClick={()=>ownPhotoInput.current?.click()}><ImagePlus/>{photoLoading?'Готовим фото…':isLevelPhotoData(active.photo)?'Заменить фото':'Своё фото'}</button></div>
   {active.photo&&<button className="lvSoft lvRemovePhoto" onClick={()=>update({photo:''})}><Trash2/>Убрать изображение</button>}
   <small>Свои фото сохраняются в файле уровня. Во время игры снимок смогут увидеть участники комнаты.</small>
   <IssueText issues={activeIssues} field="photo"/></div>}
   {finale(level,index)&&<div className="lvFinalHint"><b>Финальный раунд</b><small>По текущим правилам игры перед ним игроки делают ставки. Последний раунд можно изменить перестановкой.</small></div>}
   <div className="lvRoundBottom"><button className="lvSoft" disabled={!index} onClick={()=>select(index-1)}><ChevronLeft/>Назад</button><button className="lvSoft" disabled={!remaining} onClick={()=>addAt(index+1)}><Plus/>Раунд</button><button className="lvSoft" onClick={()=>index===level.rounds.length-1?saveReady():select(index+1)}>{index===level.rounds.length-1?'Готово':'Далее'}<ChevronRight/></button></div>
  </section>
  {Round&&<Preview round={active} Round={Round} idx={index} length={level.rounds.length} final={finale(level,index)} isOpen={previewOpen} onClose={()=>setPreviewOpen(false)} onTest={()=>startTest(true)} hasTest={!!test} testDisabled={!test||activeIssues.length>0||busy}/>}
 </div>
 <div className="lvFooter"><div className="lvFooterStatus"><span className={issues.length?'lvBadge draft':'lvBadge ready'}>{issues.length?'Не все раунды готовы':'Готов к игре'}</span><small>{persisted?'Сохранено':'Скачай резервную копию'}</small></div><div className="lvBar">{test&&<button className="lvSoft" disabled={!!issues.length||busy} onClick={()=>startTest(false)}><Bot/>Тест партии</button>}<button className="lvGo" disabled={busy} onClick={()=>saveReady(true)}><Play/>{room?'Выбрать для комнаты':'Играть'}</button></div></div>
 </>}
 {panel&&<div className="lvOverlay"><section className={'lvDialog '+(panel==='photos'?'lvGalleryDialog':'')} role="dialog" aria-modal="true" aria-label="Настройка уровня">
 <div className="lvSectionTitle"><h3>{{add:'Добавить раунд',source:'Откуда взять задание?',type:'Тип раунда',bank:'Выбрать задания',replace:'Заменить задание из банка',photos:'Выбрать мем',bulk:'Вставить список',import:'Импорт уровня'}[panel]}</h3><IconButton label="Закрыть выбор" Icon={X} onClick={()=>setPanel(null)}/></div>
 {['add','type'].includes(panel)&&<><div className="lvTypeGrid">{Object.keys(levelKinds).map(k=><button className="lvKindCard" key={k} onClick={()=>panel==='type'?chooseType(k):(setKind(k),setPanel('source'))}><Prop kind={k}/><span><b>{levelKinds[k]}</b><small>{rules[k]}</small></span><ChevronRight size={17}/></button>)}</div>{panel==='add'&&<button className="lvSoft" onClick={()=>{setKind('joke');setBulkPreview(null);setPanel('bulk')}}>Вставить сразу несколько заданий</button>}</>}
 {panel==='source'&&<><b>{levelKinds[kind]}</b><p>{rules[kind]}</p><button className="lvGo" onClick={()=>insert([freshRound(kind)])}><Plus/>Своё задание</button><button className="lvSoft" onClick={()=>{setQuery('');setBankSelected([]);setPanel('bank')}}><Layers/>Выбрать из банка игры</button><button className="lvSoft" onClick={()=>{setBulk('');setBulkPreview(null);setPanel('bulk')}}>Вставить список</button></>}
 {['bank','replace'].includes(panel)&&<><div className="lvSearch"><Search size={18}/><input aria-label="Поиск заданий" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти по тексту"/></div><small>{levelKinds[kind]} · {bank.length} заданий</small><div className="lvBank">{bank.map(({r,i})=><button key={i} aria-pressed={panel==='bank'?bankSelected.includes(i):undefined} className="lvBankItem" onClick={()=>panel==='replace'?(update(editableRound(r)),setPanel(null)):setBankSelected(a=>a.includes(i)?a.filter(x=>x!==i):[...a,i])}>{r.photo&&<img src={picture(r.photo)} alt=""/>}<span>{r.text}{isQuiz(r.kind)&&<small>Верный: {r.opts[r.correct]}</small>}</span>{bankSelected.includes(i)?<Check size={17}/>:<Plus size={17}/>}</button>)}</div>{!bank.length&&<p>Ничего не найдено.</p>}{panel==='bank'&&<div className="lvBankActions"><button className="lvGo lvWide" disabled={!bankSelected.length||bankSelected.length>remaining} onClick={()=>{const all=bankRounds(kind);insert(bankSelected.map(i=>all[i]))}}>Добавить выбранные ({bankSelected.length}/{remaining})</button></div>}</>}
 {panel==='photos'&&<><button className="lvGo" disabled={photoLoading} onClick={()=>ownPhotoInput.current?.click()}><ImagePlus/>{photoLoading?'Готовим фото…':'Загрузить своё фото'}</button><div className="lvSearch"><Search size={18}/><input value={query} aria-label="Поиск мемов" onChange={e=>setQuery(e.target.value)} placeholder="Поиск по названию"/></div><div className="lvGallery">{(active.photo&&!isLevelPhotoData(active.photo)&&!photos.includes(active.photo)?[active.photo,...photos]:photos).filter(id=>(templates[id]?.name||'Фото из сохранённого уровня').toLowerCase().includes(query.toLowerCase())).map(id=><button key={id} aria-pressed={id===photo} onClick={()=>setPhoto(id)}><img src={picture(id)} loading="lazy" alt=""/><small>{templates[id]?.name||'Фото из сохранённого уровня'}</small></button>)}</div>{photo&&<div className="lvChosenPhoto"><img src={picture(photo)} alt={templates[photo]?.name||'Мем'}/><button className="lvGo" onClick={()=>{update({photo});setPanel(null)}}><Check/>Выбрать этот мем</button></div>}</>}
 {panel==='bulk'&&<><label className="lvField">Тип задания<select value={kind} onChange={e=>{setKind(e.target.value);setBulkPreview(null)}}>{Object.keys(levelKinds).map(k=><option key={k} value={k}>{levelKinds[k]}</option>)}</select></label><small>{isQuiz(kind)?'Один вопрос в блоке: вопрос, четыре строки A) … B) … C) … D) …, Ответ: B; необязательное пояснение. Между вопросами пустая строка.':'Одно задание в строке. Перед добавлением можно проверить весь список.'} Доступно {remaining} мест.</small><textarea rows={7} maxLength={40000} aria-label="Список заданий" value={bulk} placeholder={isQuiz(kind)?'Вопрос?\nA) ...\nB) ...\nC) ...\nD) ...\nОтвет: B':'Первое задание\nВторое задание'} onChange={e=>{setBulk(e.target.value);setBulkPreview(null)}}/><button className="lvSoft" disabled={!bulk.trim()} onClick={()=>{try{const rows=bulkRounds(kind,bulk);if(rows.length>maxRounds)throw Error('Не больше 21 задания за раз.');setBulkPreview(rows.map(r=>({r,checked:true})))}catch(e){fail(e.message);notify('')}}}>Проверить список</button>
 {bulkPreview&&<><div className="lvBank">{bulkPreview.map((row,i)=><label className="lvBulkRow" key={i}><input type="checkbox" checked={row.checked} onChange={e=>setBulkPreview(a=>a.map((x,j)=>j===i?{...x,checked:e.target.checked}:x))}/><span>{row.r.text}</span></label>)}</div><button className="lvGo" disabled={!bulkPreview.some(x=>x.checked)||bulkPreview.filter(x=>x.checked).length>remaining} onClick={()=>insert(bulkPreview.filter(x=>x.checked).map(x=>x.r))}>Добавить выбранные ({bulkPreview.filter(x=>x.checked).length})</button></>}</>}
 {panel==='import'&&incoming&&<><h3>{titleOf(incoming.level)}</h3><p>{roundCount(incoming.level.rounds.length)} · {incoming.draft?'Черновик':'Готовый уровень'}</p>{incoming.audio?.length>0&&<p>Записей Деда в файле — {incoming.audio.length}</p>}<small>Импорт создаст новую копию и не заменит существующие уровни.</small><div className="lvBar"><button className="lvSoft" onClick={()=>setPanel(null)}>Отмена</button><button className="lvGo" onClick={acceptImport}><Upload/>Импортировать</button></div></>}
 {error&&<p role="alert" className="lvInlineError">{error}</p>}
 </section></div>}
 {confirm&&<div className="lvOverlay"><section className="lvDialog" role="dialog" aria-modal="true"><h3>{confirm.type==='exit'?'Черновик не сохранён':'Удалить «'+titleOf(confirm.item.level)+'»?'}</h3>{confirm.type==='exit'&&<><p>Хранилище недоступно. Скачай копию, чтобы не потерять работу.</p><button className="lvSoft" onClick={()=>exportFile(level,true)}><Download/>Скачать черновик</button></>}<div className="lvBar"><button className="lvSoft" onClick={()=>ask(null)}>Отмена</button><button className="lvGo" onClick={()=>confirm.type==='exit'?confirmExit():remove(confirm.item)}>{confirm.type==='exit'?'Выйти':'Удалить'}</button></div></section></div>}
 </section></div></div>
}

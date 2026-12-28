import {levelKinds,maxRounds,isQuiz,validateLevel} from './levels.js'
import {isLevelPhotoData,checkLevelPhoto} from './film-storage.js'
import {jokes,dubbing,advice,sketches,memeTasks,relayTasks,quiz,puzzles,photos,legacyPhotos} from './prompts.js'

export const savedPrefix='mandarin.level.v1.'
export const draftPrefix='mandarin.level.draft.v1.'
export const freshRound=(kind='joke')=>({kind,text:'',opts:['','','',''],correct:-1,why:'',photo:''})
export const editableRound=r=>({...freshRound(r.kind),...r,opts:isQuiz(r.kind)?[...r.opts]:[...(r.opts||['','','',''])]})
export const blankLevel=()=>({title:'',rounds:[freshRound()]})
export const rules={
 joke:'Все придумывают реплики, затем голосуют в дуэлях.',
 dub:'Все пишут реплику персонажа, остальные оценивают каждый дубль.',
 advice:'Конкурс плохих советов со стендап-выступлениями.',
 draw:'Все рисуют задание и выбирают лучшую работу.',
 artist:'Один рисует, остальные придумывают смешные подписи.',
 chain:'Идея → рисунок → описание → новый рисунок.',
 meme:'Все придумывают подпись к одному мему.',
 quiz:'Четыре варианта, один правильный; порядок перемешивается.',
 puzzle:'Каверзный вопрос: четыре варианта, один правильный.'
}
const banks={joke:jokes,dub:dubbing,advice,draw:sketches,artist:sketches,chain:relayTasks,meme:memeTasks,quiz,puzzle:puzzles}
export function bankRounds(kind){
 return (banks[kind]||[]).flatMap((v,i)=>{
  let r=freshRound(kind)
  if(isQuiz(kind)){const [text,answer,b,c,d,why]=v;Object.assign(r,{text,opts:[answer,b,c,d],correct:0,why})}
  else if(kind==='dub')r.text=v[1]
  else r.text=v
  if(kind==='meme')r.photo=photos[i%photos.length]
  try{return [editableRound(validateLevel({title:'Задание',rounds:[r]}).rounds[0])]}catch{return []}
 })
}
export function templateLevel(n){
 if(![7,14,21].includes(n))throw Error('Выбери 7, 14 или 21 раунд.')
 const order=['joke','puzzle','meme','draw','dub','advice','artist','chain','quiz','meme','dub','draw','joke','quiz','advice','artist','puzzle','chain','dub','meme','quiz']
 const kinds=[...order.slice(0,n-1),'quiz'],seen={}
 const rounds=kinds.map(kind=>{const bank=bankRounds(kind),i=seen[kind]||0;seen[kind]=i+1;return editableRound(bank[i%bank.length])})
 return {title:({7:'Быстрая партия',14:'Вечеринка',21:'Марафон'})[n],rounds}
}
const normalized=s=>s.trim().replace(/\s+/g,' ').toLowerCase().replaceAll('ё','е')
export function roundIssues(r){
 const issues=[]
 const add=(field,message)=>issues.push({field,message})
 if(!Object.hasOwn(levelKinds,r.kind))add('kind','Выбери тип задания.')
 if(typeof r.text!=='string'||!r.text.trim())add('text','Напиши задание.')
 else if(r.text.length>150)add('text','Задание длиннее 150 символов.')
 if(isQuiz(r.kind)){
  for(let i=0;i<4;i++){const o=r.opts?.[i];if(typeof o!=='string'||!o.trim())add('opts'+i,'Заполни вариант '+ 'АБВГ'[i]+'.');else if(o.length>44)add('opts'+i,'До 44 символов.')}
  const valid=(r.opts||[]).filter(o=>typeof o==='string'&&o.trim()).map(normalized)
  if(new Set(valid).size<valid.length)add('opts','Варианты ответа должны отличаться.')
  if(!Number.isInteger(r.correct)||r.correct<0||r.correct>3)add('correct','Отметь правильный вариант.')
  if(typeof r.why!=='string'||r.why.length>100)add('why','Пояснение до 100 символов.')
 }
 if(r.kind==='meme'&&!photos.includes(r.photo)&&!legacyPhotos.includes(r.photo)&&!isLevelPhotoData(r.photo))add('photo','Выбери мем или загрузи фото.')
 return issues
}
export function levelIssues(level){
 const result=[]
 if(typeof level.title!=='string'||!level.title.trim())result.push({idx:null,field:'title',message:'Дай уровню название.'})
 else if(level.title.length>48)result.push({idx:null,field:'title',message:'Название до 48 символов.'})
 if(!level.rounds.length||level.rounds.length>maxRounds)result.push({idx:null,field:'rounds',message:'Нужно от 1 до 21 раунда.'})
 level.rounds.forEach((r,idx)=>roundIssues(r).forEach(issue=>result.push({...issue,idx})))
 if(!result.length){try{validateLevel(level)}catch(e){result.push({idx:null,field:'size',message:e.message})}}
 return result
}
export function levelWarnings(level){
 const texts=new Set(),messages=[]
 let streak=0,previous
 level.rounds.forEach((r,i)=>{
  const t=normalized(r.text)
  if(t&&texts.has(t))messages.push('Раунд '+(i+1)+': задание повторяется.')
  if(t)texts.add(t)
  streak=r.kind===previous?streak+1:1;previous=r.kind
  if(streak===3)messages.push('Раунды '+(i-1)+'–'+(i+1)+': три одинаковые механики подряд.')
  if(!isQuiz(r.kind)&&r.text.split('@').length>2)messages.push('Раунд '+(i+1)+': все @ заменятся одним именем.')
 })
 return messages
}
// Estimate from current phase times; longer entertainment formats depend on group size.
export function estimateMinutes(rounds,players=5){
 const times={joke:[55,80+Math.ceil(players/2)*15],dub:[60,50+players*18],advice:[55,70+players*16],draw:[65,100],artist:[65,115],chain:[95,135+players*6],meme:[45,85],quiz:[22,31],puzzle:[25,34]}
 const [a,b]=rounds.reduce(([lo,hi],r)=>{const [x,y]=times[r.kind]||[30,60];return [lo+x,hi+y]},[120,270])
 return [Math.max(1,Math.round(a/60)),Math.max(2,Math.ceil(b/60))]
}
// Only the current validated v1 format is sent to rooms or exported for old clients.
const fileVersion=level=>level.rounds.some(r=>isLevelPhotoData(r.photo))?2:1
export function packLevel(level){const valid=validateLevel(level);return {format:'mandarin-level',version:fileVersion(valid),level:valid}}
// Drafts use a separate envelope. Validate structure and size, but allow unfinished fields.
export function unpackDraft(raw){
 if(!raw||typeof raw.title!=='string'||raw.title.length>48||!Array.isArray(raw.rounds)||raw.rounds.length<1||raw.rounds.length>maxRounds)throw Error('Некорректный черновик.')
 return {title:raw.title,rounds:raw.rounds.map((v,i)=>{
  const fail=()=>{throw Error('Раунд '+(i+1)+': некорректный черновик.')}
  if(!v||typeof v.kind!=='string'||!Object.hasOwn(levelKinds,v.kind)||typeof v.text!=='string'||v.text.length>150)fail()
  let r=freshRound(v.kind);r.text=v.text
  if(v.opts!==undefined){if(!Array.isArray(v.opts)||v.opts.length!==4||!v.opts.every(s=>typeof s==='string'&&s.length<=44))fail();r.opts=v.opts.slice()}
  if(v.correct!==undefined){if(!Number.isInteger(v.correct)||v.correct< -1||v.correct>3)fail();r.correct=v.correct}
  if(v.why!==undefined){if(typeof v.why!=='string'||v.why.length>100)fail();r.why=v.why}
  if(v.photo!==undefined){if(isLevelPhotoData(v.photo)){try{checkLevelPhoto(v.photo)}catch{fail()}}else if(v.photo!==''&&!photos.includes(v.photo)&&!legacyPhotos.includes(v.photo))fail();r.photo=v.photo}
  return r
 })}
}
export function packDraft(level){const valid=unpackDraft(level);return {format:'mandarin-draft',version:fileVersion(valid),level:valid}}
export function parseLevelFile(text){
 let raw
 try{raw=JSON.parse(text)}catch{throw Error('Не удалось прочитать файл JSON.')}
 if(![1,2,3].includes(raw?.version))throw Error('Эта версия файла не поддерживается.')
 if(raw.format==='mandarin-draft')return {draft:true,level:unpackDraft(raw.level)}
 if(raw.format==='mandarin-level')return {draft:false,level:validateLevel(raw.level)}
 throw Error('Выбери файл уровня, скачанный из игры.')
}
export function bulkRounds(kind,text){
 if(!Object.hasOwn(levelKinds,kind))throw Error('Выбери тип раунда.')
 if(isQuiz(kind)){
  return text.trim().split(/\n\s*\n/).filter(Boolean).map(block=>{
   const lines=block.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),r=freshRound(kind)
   if(lines.length<6||lines.length>7)throw Error('Каждый вопрос: текст, A/B/C/D, строка «Ответ: B», необязательное пояснение.')
   r.text=lines[0].replace(/^Вопрос:\s*/i,'')
   r.opts=lines.slice(1,5).map((line,i)=>{
    const m=line.match(/^([ABCDАБВГ])[.)\s:-]+(.+)$/i),letters=['AА','BБ','CВ','DГ']
    if(!m||!letters[i].includes(m[1].toUpperCase()))throw Error('Варианты должны идти по порядку A, B, C, D.')
    return m[2].trim()
   })
   const m=lines[5].match(/^(?:Ответ|Answer):\s*([ABCDАБВГ])\s*$/i)
   if(!m)throw Error('Укажи правильную букву в строке «Ответ: B».')
   r.correct=['AА','BБ','CВ','DГ'].findIndex(s=>s.includes(m[1].toUpperCase()))
   if(lines[6])r.why=lines[6].replace(/^Пояснение:\s*/i,'')
   const issues=roundIssues(r);if(issues.length)throw Error(issues[0].message)
   return r
  })
 }
 return text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(text=>{
  if(text.length>150)throw Error('Одна из строк длиннее 150 символов: '+text.slice(0,40)+'…')
  return {...freshRound(kind),text}
 })
}
export function readLibrary(storage){
 const saved=[],drafts=[]
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i)
  if(!key?.startsWith(savedPrefix)&&!key?.startsWith(draftPrefix))continue
  try{
   const raw=storage.getItem(key),record=JSON.parse(raw)
   if(key.startsWith(savedPrefix))saved.push({key,raw,time:record.time,level:validateLevel(record.level)})
   else {
    const level=unpackDraft(record.level),target=typeof record.target==='string'&&record.target.startsWith(savedPrefix)?record.target:null
    drafts.push({key,raw,time:record.time,level,target,base:target&&typeof record.base==='string'?record.base:null,index:Math.min(Math.max(0,Number(record.index)||0),level.rounds.length-1)})
   }
  }catch{}
 }
 const newest=(a,b)=>b.time-a.time
 return {saved:saved.sort(newest),drafts:drafts.sort(newest)}
}
// Save on every change (small local record), never overwrite another tab's draft.
export function persistDraft(storage,record,newKey=()=>draftPrefix+crypto.randomUUID()){
 let key=record.key||newKey(),conflict=!!record.key&&storage.getItem(key)!==record.raw
 if(conflict)key=newKey()
 const time=Date.now(),raw=JSON.stringify({time,level:unpackDraft(record.level),target:record.target,base:record.base,index:record.index})
 storage.setItem(key,raw)
 return {...record,key,time,raw,conflict}
}
export function commitDraft(storage,record,newKey=()=>savedPrefix+crypto.randomUUID()){
 const level=validateLevel(record.level)
 const conflict=!!record.target&&storage.getItem(record.target)!==record.base
 const key=record.target&&!conflict?record.target:newKey(),time=Date.now(),raw=JSON.stringify({time,level})
 storage.setItem(key,raw)
 // Delete only our own draft; never remove a draft modified by another tab.
 if(record.key&&storage.getItem(record.key)===record.raw)storage.removeItem(record.key)
 return {key,time,raw,level,conflict}
}

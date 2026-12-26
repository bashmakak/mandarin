import {photos,legacyPhotos} from './prompts.js'
import {isLevelPhotoData,isLevelPhotoRef,checkLevelPhoto} from './film-storage.js'

export const levelKinds={joke:'Дуэль',dub:'Комикс',draw:'Рисовашка',quiz:'Викторина',meme:'Подпись к фото',puzzle:'С подвохом',advice:'Стендап · плохие советы',artist:'Подпиши рисунок',chain:'Испорченный художник'}
export const maxRounds=21
export const isQuiz=k=>k==='quiz'||k==='puzzle'
export function roundCount(n){return n+' '+(n===1||n===21?'раунд':n>=2&&n<=4?'раунда':'раундов')}
const clean=(v,n,msg,optional=false)=>{
 if(typeof v!=='string'||v.length>n||(!optional&&!v.trim()))throw Error(msg)
 return v.replace(/\s+/g,' ').trim()
}
export function validateLevel(raw,{stored=false}={}){
 const title=clean(raw?.title,48,'Дай уровню название до 48 символов.')
 if(!Array.isArray(raw.rounds)||!raw.rounds.length||raw.rounds.length>maxRounds)throw Error('Уровень должен содержать от 1 до 21 раунда.')
 const rounds=raw.rounds.map((v,i)=>{
  const kind=v?.kind,label='Раунд '+(i+1)+'. '
  if(typeof kind!=='string'||!Object.hasOwn(levelKinds,kind))throw Error(label+'Выбери тип задания.')
  const r={kind,text:clean(v.text,150,label+'Напиши задание до 150 символов.')}
  if(isQuiz(kind)){
   if(!Array.isArray(v.opts)||v.opts.length!==4)throw Error(label+'Нужны четыре варианта.')
   r.opts=v.opts.map(o=>clean(o,44,label+'Заполни все варианты ответа, каждый до 44 символов.'))
   if(new Set(r.opts.map(o=>o.toLowerCase().replaceAll('ё','е'))).size!==4)throw Error(label+'Ответы должны отличаться.')
   if(!Number.isInteger(v.correct)||v.correct<0||v.correct>3)throw Error(label+'Отметь правильный ответ.')
   r.correct=v.correct
   r.why=clean(v.why??'',100,label+'Сократи пояснение до 100 символов.',true)
  }
  if(kind==='meme'){
   if(isLevelPhotoData(v.photo)){try{checkLevelPhoto(v.photo)}catch{throw Error(label+'Фото повреждено или слишком большое. Выбери другой снимок.')}}
   else if(!(stored&&isLevelPhotoRef(v.photo))&&!photos.includes(v.photo)&&!legacyPhotos.includes(v.photo))throw Error(label+'Выбери картинку.')
   r.photo=v.photo
  }
  return r
 })
 const level={title,rounds}
 const textOnly={title,rounds:rounds.map(r=>isLevelPhotoData(r.photo)?{...r,photo:'own'}:r)}
 if(new TextEncoder().encode(JSON.stringify(textOnly)).length>22600)throw Error('Слишком много текста. Сократи задания или раздели уровень на два.')
 return level
}
export function customDeck(s,shuffle){
 const people=shuffle(s.players)
 return s.custom.rounds.map((input,i)=>{
  const r={...input,finale:i>0&&i===s.length-1&&!['chain','artist'].includes(input.kind)}
  if(!r.opts)r.text=r.text.replaceAll('@',()=>people[i%people.length].name)
  if(r.kind==='artist'){r.artist=people[i%people.length].id;r.voice='artist'}
  if(r.opts){
   const answer=r.opts[r.correct]
   r.opts=shuffle(r.opts)
   r.correct=r.opts.indexOf(answer)
  }
  return r
 })
}


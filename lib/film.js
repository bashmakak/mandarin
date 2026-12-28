export const filmNames={battle:'Фотобаттл',whose:'Чья это галерея?',remix:'Мем из своих',story:'Что здесь произошло?',pixels:'Угадай по пикселям'}
const prompts={
 battle:['Последний кадр перед фразой «А слабо ещё раз?»','Обложка дебютного альбома рэпера из твоего района','Фото, которое ты зачем-то перенёс уже на третий телефон','Снимок, после которого мама сразу перезванивает','Фото с отчётливым запахом','Наглядное пособие к фразе «Я тут всё починил»','Самое нелепое, ради чего ты доставал камеру','Фото, которое лучше всего описывает остаток денег после праздников','Вот почему мы больше не ездим туда всей компанией','Кадр из рекламы тура «Всё включено, кроме здравого смысла»'],
 whose:['Странное фото без людей. Чьё оно?','Найди скриншот, который можно показать всем','Сфоткал, чтобы запомнить. А что именно?','Кадр, который ты отправлял со словами «Ты только глянь»','Фото еды, которое точно не попало бы в меню','Что ты сохранил в три часа ночи?','Самый загадочный предмет в твоей галерее'],
 remix:['Придумай заголовок для местных новостей','Подпиши фото как отзыв на одну звезду','Как бы мама подписала это в семейном чате?','Как называется эта картина в Третьяковке?','Напиши кликбейтное название ролика из 2017 года','Придумай этому товару название для маркетплейса','Какое сообщение отправили за секунду до этого фото?','Какую фразу тут вырезали из рекламы?'],
 story:['Что здесь произошло?'],pixels:['Кто из игроков на фото?']
}
export function filmDeck(s,choose,shuffle){
 const order=shuffle(s.players.map(p=>p.id)),kinds=Object.keys(filmNames)
 let i=0
 return Array.from({length:s.length},(_,j)=>{
  const kind=kinds[j%5],items=prompts[kind]
  const iPrompt=choose('film'+kind,items)
  return {kind,text:items[iPrompt],bank:'film'+kind+iPrompt,single:j%5>=2,owner:j%5>=2?order[i++%order.length]:null}
 })
}
const round=s=>s.deck[s.idx]
const enterStage=(s,st,t,seconds=0)=>{
 s.stage=st;s.turn=crypto.randomUUID();s.duration=seconds;s.due=seconds?t+seconds*1000:0;s.paused=false;s.ans={};s.times={}
}
export function startFilm(s,t){
 const r=round(s)
 s.film={by:r.owner,passed:[],photos:{},queue:[],n:0}
 enterStage(s,'upload',t)
}
export function canFilm(s,id){
 if(s.party&&s.players.some(p=>p.id===id&&(p.waiting||p.offline||p.away)))return false
 const r=round(s),f=s.film
 if(s.stage==='upload')return !r.single||id===f.by
 if(s.stage==='write'||s.stage==='identify')return id!==f.by
 if(s.stage==='vote')return r.kind!=='story'||id!==f.by
 return false
}
function requireValue(ok,msg='Действие недоступно'){if(!ok)throw Error(msg)}
export function filmSend(s,p,v,t,received,asset){
 const {id}=p,r=round(s),f=s.film
 requireValue(canFilm(s,id)&&s.ans[id]===undefined,'Ход уже завершён')
 if(s.stage==='upload'){
  if(v===null){
   if(r.single)return pass(s,t)
  }else{
   requireValue(asset,'Выбери фотографию')
   if(r.kind==='story'){
    requireValue(typeof v?.truth==='string'&&v.truth.trim()&&v.truth.length<=96,'Напиши настоящую историю')
    f.truth=v.truth.trim()
   }
   if(r.kind==='pixels'){
    requireValue(s.players.some(x=>x.id===v?.target),'Выбери, кто на фото')
    f.target=v.target
   }
   f.photos[id]=asset
   v=true
  }
 }else if(s.stage==='write'){
  requireValue(typeof v==='string'&&v.trim()&&v.length<=96,'Ответ от 1 до 96 символов')
  v=v.trim()
  if(r.kind==='story'){
   const normalize=x=>x.toLowerCase().replace(/[^а-яёa-z0-9]/gi,'')
   requireValue(normalize(v)&&![f.truth,...Object.values(s.ans)].some(x=>normalize(x)===normalize(v)),'Похожая версия уже есть. Придумай другую!')
  }
 }else if(s.stage==='vote'){
  requireValue(s.pool.some(x=>x.num===v&&x.id!==id),'За себя нельзя')
 }else{
  requireValue(s.players.some(x=>x.id===v)&&(r.kind!=='whose'||v!==id),'Выбери игрока')
  s.times[id]=received
 }
 s.ans[id]=v
 if(s.players.every(x=>!canFilm(s,x.id)||s.ans[x.id]!==undefined))s.due=s.due?Math.min(s.due,t+1600):t+1600
}
function add(s,id,points){
 const p=s.players.find(x=>x.id===id)
 p.points+=points;s.gains[id]=(s.gains[id]||0)+points
 if(points)p.stats.wins=(p.stats.wins||0)+1
}
function pass(s,t){
 const f=s.film
 f.passed.push(f.by)
 const start=s.players.findIndex(p=>p.id===f.by)+1
 const next=[...s.players.slice(start),...s.players.slice(0,start)].find(p=>!p.waiting&&!p.away&&!p.offline&&!f.passed.includes(p.id))
 if(!next||f.passed.length>=3)return empty(s,t)
 f.by=next.id;enterStage(s,'upload',t)
}
function empty(s,t){s.film.empty=true;enterStage(s,'show',t,5)}
export function advanceFilm(s,t,shuffle){
 const f=s.film,r=round(s),k=r.kind
 if(s.stage==='upload'){
  const incoming=Object.keys(f.photos)
  if(!incoming.length)return r.single?pass(s,t):empty(s,t)
  if(k==='whose'){
   f.queue=shuffle(incoming);f.by=f.queue[0]
   return enterStage(s,'identify',t,14)
  }
  if(k==='pixels')return enterStage(s,'identify',t,24)
  if(k!=='battle')return enterStage(s,'write',t,k==='story'?45:37)
 }
 if(s.stage==='unmask'){
  f.by=f.queue[++f.n]
  return enterStage(s,'identify',t,14)
 }
 if(s.stage==='identify'){
  const correct=k==='pixels'?f.target:f.by
  const right=Object.keys(s.ans).filter(id=>s.ans[id]===correct).sort((a,b)=>s.times[a]-s.times[b])
  right.forEach((id,i)=>add(s,id,k==='pixels'?([500,450,400][i]||300):200))
  f.right=right
  if(k==='whose'){
   f.authorBonus=s.players.filter(p=>!p.waiting&&p.id!==f.by&&s.ans[p.id]!==correct).length*100
   if(f.authorBonus)add(s,f.by,f.authorBonus)
  }
  if(k==='pixels')add(s,f.by,100)
  return enterStage(s,k==='whose'&&f.n+1<f.queue.length?'unmask':'show',t,k==='whose'&&f.n+1<f.queue.length?6:14)
 }
 if(s.stage==='vote'){
  for(const a of s.pool){
   a.vote=Object.values(s.ans).filter(n=>n===a.num).length
   if(k==='story'&&a.id===f.by){
    for(const [id,v] of Object.entries(s.ans))if(v===a.num)add(s,id,300)
   }else if(a.vote)add(s,a.id,a.vote*100)
  }
  s.pool.sort((a,b)=>b.vote-a.vote)
  return enterStage(s,'show',t,s.pool.length>6?21:16)
 }
 if(r.single)add(s,f.by,100)
 const entries=k==='battle'?Object.keys(f.photos).map(id=>[id,null]):Object.entries(s.ans)
 if(k==='story')entries.push([f.by,f.truth])
 s.pool=shuffle(entries).map(([id,data],num)=>({id,data,num,vote:0}))
 if(s.pool.length<2)return enterStage(s,'show',t,10)
 enterStage(s,'vote',t,s.pool.length>6?39:26)
}
export function filmView(s,out,pl){
 const f=s.film,r=round(s),id=pl?.id,st=s.stage,show=st==='show',reveal=show||st==='unmask',voting=st==='vote'
 const whose=r.kind==='whose',eligible=!!id&&canFilm(s,id),sent=eligible&&s.ans[id]!==undefined
 // No readiness or excluded-player hints when everyone is guessing the uploader.
 const players=out.players.map(p=>({...p,expected:whose&&st==='identify'?false:canFilm(s,p.id),ready:!(whose&&st==='identify')&&canFilm(s,p.id)&&s.ans[p.id]!==undefined}))
 return {...out,players,film:true,kind:r.kind,eligible,sent,mine:sent?s.ans[id]:undefined,question:r.text,
 by:!f.empty&&(!whose||reveal)?f.by:undefined,frame:st!=='upload'?f.photos[f.by]:undefined,empty:f.empty,
 number:f.n+1,total:f.queue.length,answers:Object.keys(s.ans).length,
 target:reveal&&r.kind==='pixels'?f.target:undefined,right:reveal?f.right:undefined,authorBonus:whose&&reveal?f.authorBonus:undefined,
 truth:show&&r.kind==='story'?f.truth:undefined,
 pool:voting||show?s.pool.map(x=>({num:x.num,data:x.data,frame:r.kind==='battle'?f.photos[x.id]:undefined,mine:x.id===id,author:show?x.id:undefined,votes:show?x.vote:undefined})):[]}
}


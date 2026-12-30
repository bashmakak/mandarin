import {facts,hidden,original,again,callbacks} from './twist-bank.js'
const banks={hidden,switcheroo:original,bluff:facts,echo:again}
export function twistRound(kind,next,name){
 const index=next('twist:'+kind,banks[kind])
 const line=banks[kind][index]
 const text=kind==='hidden'?line[0]:kind==='bluff'?line.q:line
 return {kind,index,text,...(kind==='hidden'?{secret:line[1].replace('@',()=>name)}:{})}
}
const normalize=t=>t.toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{N}]/gu,'')
export function keepLine(s){
 const r=s.deck[s.idx]
 if(!s.kinds?.includes('echo')||!['joke','advice','dub','meme','hidden','switcheroo','echo'].includes(r.kind))return
 const top=s.pool[0]
 if(!top?.vote||typeof top.data!=='string')return
 const text=top.line||top.data
 const saved=s.quotes??=[]
 if(!saved.some(a=>normalize(a.text)===normalize(text)))saved.push({text,idx:s.idx,votes:top.vote})
}
export function startTwist(s,r,t,phase){
 s.twist={}
 const m=s.twist
 if(r.kind==='switcheroo'){
  // Private prompts: the rewriter must not know what the quote was about.
  m.questions=Object.fromEntries(s.players.map((p,i)=>[p.id,original[(r.index+i)%original.length]]))
 }
 if(r.kind==='echo'){
  const choices=(s.quotes||[]).filter(a=>!a.used&&a.idx<s.idx)
  const older=choices.filter(a=>a.idx<s.idx-1)
  const best=(older.length?older:choices).sort((a,b)=>b.votes-a.votes)[0]
  if(best){best.used=true;m.quote=best.text;m.from=best.idx}
  else return phase(s,'seed',t,23)
 }
 phase(s,'task',t,r.kind==='bluff'?28:36)
}
export function allowed(s,id){
 if(s.stage==='rewrite')return !!s.twist.pairs[id]
 return ['seed','task','vote'].includes(s.stage)
}
export function sendTwist(s,r,id,v){
 if(s.stage==='vote'){
  if(!s.pool.some(e=>e.num===v&&!e.ids.includes(id)))throw Error('Выбери чужой вариант')
  s.votes[id]=v
 }else{
  const cap=limit(s,r)
  if(typeof v!=='string'||!v.trim()||v.trim().length>cap||!normalize(v))throw Error('Напиши от 1 до '+cap+' знаков словами или цифрами')
  s.ans[id]=v.trim().replace(/\s+/g,' ')
 }
}
const limit=(s,r)=>s.stage==='seed'?36:r.kind==='bluff'?42:r.kind==='switcheroo'&&s.stage==='task'?52:s.stage==='rewrite'?70:84
const seed='Придумай странное название для чата нашей компании.'
export function advanceTwist(s,r,t,phase,shuffle){
 const m=s.twist
 if(s.stage==='seed'){
  m.quote=shuffle(Object.values(s.ans))[0]||'Пятеро в одном такси'
  s.ans={}
  return phase(s,'task',t,39)
 }
 if(r.kind==='switcheroo'&&s.stage==='task'&&Object.keys(s.ans).length){
  // A cyclic shift gives every answer exactly one different writer.
  const ids=shuffle(s.players.map(p=>p.id))
  m.pairs={}
  ids.forEach((id,i)=>{
   if(s.ans[id])m.pairs[ids[(i+1)%ids.length]]={id,line:s.ans[id]}
  })
  s.ans={}
  return phase(s,'rewrite',t,40)
 }
 if(s.stage!=='vote'){
  if(r.kind==='bluff'){
   const f=facts[r.index]
   const groups=new Map([[normalize(f.a),{data:f.a,truth:true,ids:[]}]])
   for(const [id,data] of shuffle(Object.entries(s.ans))){
    const k=normalize(data)
    if(!groups.has(k))groups.set(k,{data,ids:[]})
    const e=groups.get(k)
    if(!e.truth)e.ids.push(id)
   }
   for(const data of shuffle(f.decoys)){
    if(groups.size>=4)break
    if(!groups.has(normalize(data)))groups.set(normalize(data),{data,ids:[]})
   }
   s.pool=shuffle([...groups.values()])
  }else{
   s.pool=shuffle(Object.entries(s.ans)).map(([id,data])=>({data,id,ids:[id],line:m.pairs?.[id]?.line,owner:m.pairs?.[id]?.id}))
  }
  s.pool.forEach((e,num)=>{e.num=num;e.vote=0})
  if(s.pool.length>=2)return phase(s,'vote',t,(r.kind==='switcheroo'?16:10)+s.pool.length*(r.kind==='switcheroo'?3:2))
 }
 const bluff=r.kind==='bluff'
 for(const e of s.pool)e.vote=Object.values(s.votes).filter(n=>n===e.num).length
 const truth=s.pool.find(e=>e.truth)
 for(const p of s.players){
  const entry=s.pool.find(e=>e.ids.includes(p.id))
  const right=bluff&&truth&&s.votes[p.id]===truth.num
  const hits=entry?.vote||0
  const gain=(right?500:0)+hits*(bluff?250:100)
  s.gains[p.id]=gain;p.points+=gain
  if(right)p.stats.brain=(p.stats.brain||0)+1
  if(hits)p.stats.wit=(p.stats.wit||0)+hits
  if(gain)p.stats.wins=(p.stats.wins||0)+1
 }
 s.pool.sort((a,b)=>Number(!!b.truth)-Number(!!a.truth)||b.vote-a.vote)
 keepLine(s)
 if(!bluff&&s.pool[0]?.vote>(s.best.wit?.votes||0)){
  const e=s.pool[0]
  s.best.wit={id:e.id,votes:e.vote,text:e.line?e.data:r.secret||((m.quote?'«'+m.quote+'» ':'')+r.text),data:e.line||e.data}
 }
 phase(s,'show',t,s.pool.length<2?4:r.kind==='switcheroo'||bluff?12:8)
}
export function twistView(s,r,base,pl){
 const m=s.twist,show=s.stage==='show',open=show||s.stage==='vote'
 const f=r.kind==='bluff'&&show?facts[r.index]:null
 const swapping=r.kind==='switcheroo'
 const question=swapping&&s.stage==='task'?(m.questions[pl?.id]||'У каждого на телефоне свой вопрос'):s.stage==='seed'?seed:s.stage==='rewrite'?'Придумай другой вопрос к этой реплике':open&&r.kind==='hidden'?r.secret:open&&r.kind==='switcheroo'?'Какая подмена смешнее?':r.text
 return {...base,twist:true,question,limit:limit(s,r),quote:m.quote,from:m.from,
  line:s.stage==='rewrite'?m.pairs[pl?.id]?.line:undefined,
  original:show&&r.kind==='hidden'?r.text:undefined,
  note:f?.note,url:f?.url,
  pool:s.pool.map(e=>({num:e.num,data:e.data,line:e.line,mine:e.ids.includes(pl?.id),
   ...(show?{votes:e.vote,truth:e.truth,author:e.ids[0],authors:e.ids,owner:e.owner,original:m.questions?.[e.owner]}:{})}))}
}
export function botTwist(s,r,v,i,pick){
 if(v.stage==='vote'){
  const choices=s.pool.filter(e=>!e.ids.includes(v.id))
  return (r.kind==='bluff'&&Math.random()<.38?choices.find(e=>e.truth):pick(choices)).num
 }
 if(v.stage==='seed')return ['Ключи у таксиста','Кто заказал баяниста','Салат на вынос','Бабушка в сети'][i]
 if(v.stage==='rewrite'){
  const questions=['Как ты проходишь собеседования?','Что ты делаешь, если в лифте камера?','Как ты понимаешь, что свидание удалось?','Тебе дали микрофон на свадьбе. Что дальше?','Как ты проверяешь, спелое ли авокадо?','Тебе доверили салют. Твои действия?','Как ты флиртуешь в очереди за шаурмой?','Что делать, если курьер оказался бывшим одноклассником?','Как ты выбираешь пароль от Госуслуг?','Как ты встречаешь гостей в шесть утра?','Ты один в караоке. С чего начнёшь?','Как ты вызываешь Деда Мороза?']
  return questions[(r.index+i)%questions.length]
 }
 if(r.kind==='bluff')return facts[r.index].decoys[i]
 if(r.kind==='hidden')return hidden[r.index][2].split('|')[i]
 if(r.kind==='echo')return callbacks[r.index].split('|')[i]
 return ['Устраиваю концерт для вытяжки','Пытался открыть их дверь своей ногой','Мне начинают стелить на полу','А вы с какой целью?','Разблокировать телефон лицом','Ещё одну, и я домой','Смотрю на цифры с огромным интересом','Влезу ли я в халат','Пишу маме, что люблю её','А второй комплект есть?','Стучу и делаю умное лицо','Уже ищу парковку','Выбираю позу победителя','Присматривать за моей чёлкой','Проверяю карманы на наличие мандаринов','Тогда с вас пять звёзд','Проверить, остался ли второй кусок','Репетирую слово «алло»','Знакомлю его с кем-нибудь ещё','Я тебя сейчас из розетки выдерну','Уверенно перехожу на бэк-вокал',"Мне теперь два кармана застёгивать.","Давай с собой, я уже пуговицу расстегнул.","Если что-то смотрит на тебя, не трогай.","Ты сначала отойди."][original.indexOf(v.question)]
}

import {setup,albumAction} from '../lib/party.js'
import {create,act,tick,view,presence} from '../lib/game.js'
import {assets,pathOf,readPhoto,visiblePhoto,isLevelPhotoData,checkLevelPhoto,maxLevelRequest} from '../lib/film-storage.js'
import {validateLevel} from '../lib/levels.js'
const ttl=8*3600000
const codegen=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type, apikey','Access-Control-Max-Age':'3600','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const reply=(o,status=200)=>Response.json(o,{status,headers:cors})
async function boundedBody(req){
 const reader=req.body?.getReader(),decoder=new TextDecoder()
 if(!reader)return ''
 let result='',size=0
 try{
  while(true){const {done,value}=await reader.read();if(done)break
   size+=value.length;if(size>maxLevelRequest){await reader.cancel();throw Error('Слишком большой запрос')}
   result+=decoder.decode(value,{stream:true})
  }
  return result+decoder.decode()
 }finally{reader.releaseLock()}
}
// The JSON file stays portable on the device. Only private storage references enter room state.
async function prepareLevel(level,db,pending){
 const clean=validateLevel(level),known=new Map()
 for(const r of clean.rounds){
  if(!isLevelPhotoData(r.photo))continue
  const data=r.photo
  if(!known.has(data)){
   const id='level:'+crypto.randomUUID()
   pending.push(id)
   await db.put(pathOf(id),checkLevelPhoto(data))
   known.set(data,id)
  }
  r.photo=known.get(data)
 }
 return clean
}
export async function game(req,db,publicKey){
 const received=Date.now()
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
 if(req.method!=='POST'||!publicKey||req.headers.get('apikey')!==publicKey)return reply({error:'Нет доступа'},403)
 let pending=null,levelPending=[],prepared=null
 try{
  if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>maxLevelRequest)return reply({error:'Слишком большой запрос'},400)
  let raw;try{raw=await boundedBody(req)}catch{return reply({error:'Слишком большой запрос'},400)}
  let o
  try{o=JSON.parse(raw)}catch{return reply({error:'Некорректный запрос'},400)}
  const {key,code,action}=o||{}
  if(typeof key!=='string'||!/^[a-f0-9]{40}$/.test(key))return reply({error:'Обнови страницу'},400)
  const levelAction=(action==='create'||action==='level')&&!!o.level
  if(!levelAction&&(raw.length>240000||raw.length>23000&&!(action==='send'&&typeof o.value?.image==='string')))return reply({error:'Слишком большой запрос'},400)
  if(action==='create'){
   const first=create('',key);if(o.party===true)setup(first,o)
   if(o.level){
    try{validateLevel(o.level)}catch(e){return reply({error:e.message},400)}
    try{prepared=await prepareLevel(o.level,db,levelPending);act(first,{key,turn:first.turn,action:'level',level:prepared},Date.now())}
    catch(e){return reply({error:e.message},400)}
   }
   await db.cleanup(received).catch(()=>console.warn('cleanup pending'))
   for(let i=0;i<4;i++){
    const t=Date.now(),s={...first,code:codegen()}
    const topic=crypto.randomUUID()
    if(await db.create({code:s.code,revision:1,topic,data:s,expires:t+ttl})){levelPending=[];return reply({...view(s,key,t),revision:1,topic})}
   }
   return reply({error:'Не вышло создать комнату. Попробуй ещё раз.'},503)
  }
  if(typeof code!=='string'||!/^[A-Z2-9]{5}$/.test(code))return reply({error:'Введи пять символов кода'},400)
  for(let i=0;i<16;i++){
   const row=await db.read(code,Date.now())
   if(!row)return reply({error:'Комната не найдена. Проверь код или создай новую.',gone:true},404)
   const {topic}=row
   let s=row.data
   let rev=row.revision,t=Date.now()
   if(['album','consent','approve','albumPhoto'].includes(action)){
    let result
    const previous=s.albums?.find(a=>a.id===o.album)?.request?.until
    try{result=albumAction(s,o,t)}catch(e){return reply({error:e.message},403)}
    if(action==='albumPhoto'){
     if(!result.cards.some(c=>c.photo===o.photo&&c.photo&&c.own!==undefined&&(c.own||c.shared))||
       !assets(s).includes(o.photo))return reply({error:'Фото недоступно'},403)
     const body=await db.get(pathOf(o.photo))
     return body?new Response(body,{headers:{...cors,'Content-Type':'image/jpeg'}}):reply({error:'Фото удалено'},404)
    }
    if(action!=='album'||result.pending&&!(previous>t)){
     if(!await db.update(code,rev,{data:s,revision:rev+1}))continue
    }
    return reply(result)
   }
   const member=s.screen===key||s.remote===key||s.players.some(p=>p.key===key)
   if(!member&&action!=='join'&&action!=='pair')return reply({gone:true,error:'Войди в комнату заново'},403)
   if(action==='photo'){
    if(!visiblePhoto(view(s,key,t),o.id))return reply({error:'Фото недоступно'},403)
    const photo=await db.get(pathOf(o.id))
    if(!photo)return reply({error:'Фото уже удалено'},404)
    return new Response(photo,{headers:{...cors,'Content-Type':'image/jpeg'}})
   }
   const before=assets(s)
   let dirty=member&&presence(s,key,t),error;dirty=tick(s,t)||dirty
   if(action==='send'&&s.film&&s.stage==='upload'&&o.turn===s.turn&&o.value!==null&&!pending){
    const p=s.players.find(x=>x.key===key)
    if(!p||s.paused||s.ans[p.id]!==undefined||s.film.by&&s.film.by!==p.id)return reply({error:'Сейчас не твой ход'},400)
    let bytes
    try{bytes=readPhoto(o.value?.image)}catch{return reply({error:'Не получилось отправить фото. Выбери другой снимок.'},400)}
    pending=crypto.randomUUID()
    await db.put(pathOf(pending),bytes)
   }
   if(action==='level'&&s.stage==='lobby'&&o.turn===s.turn&&(s.screen===key||!s.director&&s.players[0]?.key===key)&&!prepared){
    try{validateLevel(o.level)}catch(e){return reply({error:e.message},400)}
    prepared=await prepareLevel(o.level,db,levelPending)
   }
   if(action==='level'&&!prepared)return reply({error:'Уровни выбирают на общем экране'},400)
   if(action!=='read'){
    const draft=structuredClone(s)
    try{act(draft,action==='level'&&prepared?{...o,level:prepared}:o,t,received,pending);dirty=true}
    catch(e){error=e.message}
    if(!error)s=draft
   }
   if(dirty){
    if(!await db.update(code,rev,{data:s,revision:rev+1,expires:t+ttl}))continue
    if(pending&&assets(s).includes(pending))pending=null
    if(levelPending.length)levelPending=levelPending.filter(id=>!assets(s).includes(id))
    if(before.length)await db.remove(before.filter(x=>!assets(s).includes(x)).map(pathOf)).catch(()=>console.warn('photo cleanup pending'))
    rev++
   }
   if(error)return reply({error},400)
   if(action==='leave')return reply({leftRoom:true})
   if(action==='read'&&o.revision===rev)return reply({same:true,server:t})
   try{return reply({...view(s,key,t),revision:rev,topic})}catch{return reply({gone:true,error:'Войди в комнату заново'},403)}
  }
  return reply({error:'Много ответов сразу. Повтори отправку.'},409)
 }catch(e){console.error('game request failed',e.name);return reply({error:'Сервер не ответил. Попробуй ещё раз.'},503)}
 finally{const unused=[...(pending?[pending]:[]),...levelPending];if(unused.length)await db.remove(unused.map(pathOf)).catch(()=>{})}
}

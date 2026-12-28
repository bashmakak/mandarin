import {isLevelPhotoRef} from './film-storage.js'
export const creative=r=>['joke','advice','dub','artist','meme','draw'].includes(r?.kind)
export const available=p=>!p.away&&!p.offline&&!p.waiting
export const durationType=(stage,r)=>stage==='vote'?'vote':['sketch','redraw'].includes(stage)?'draw':['describe','caption','write'].includes(stage)?'text':stage==='task'?(r.opts?'quiz':['portrait','artist','draw'].includes(r.kind)?'draw':'text'):null
export function setup(s,options={}){
 s.party=true;s.director=options.director===true;s.settings={pairs:true,fx:true}
 s.history=Array.isArray(options.history)?options.history.filter(x=>typeof x==='string'&&/^[a-zA-Z]+\d{1,5}$/.test(x)).slice(-550):[]
 s.albums=[];s.levelOwner='screen'
 return s
}
export const ballotSize=s=>s.jury?.length>=7?2:1
export const support=(s,a)=>s.jury.filter(id=>a.id!==id).length
export const pointsFor=(s,a)=>support(s,a)?Math.round(800*a.vote/support(s,a)):0
export const canWrite=s=>['task','caption','describe'].includes(s.stage)&&!s.deck[s.idx].opts&&durationType(s.stage,s.deck[s.idx])==='text'
export function keepRound(s,t){
 const r=s.deck[s.idx]
 if(!r||s.recap.some(e=>e.n===s.idx))return
 const e={n:s.idx,kind:r.kind,q:r.text,items:[],votes:[],twins:[]}
 if(r.opts){
  const fast=s.players.filter(p=>s.ans[p.id]===r.correct).map(p=>[p.id,Math.max(0,s.times[p.id]-s.started)])
  e.fast=fast
 }
 if(creative(r)){
  const best=Math.max(0,...s.pool.map(a=>a.vote))
  const words=new Map()
  for(const a of s.pool){
   if(a.vote===best&&best)e.items.push({id:a.id,data:a.data,photo:r.photo,pic:s.pic,count:a.vote,owner:isLevelPhotoRef(r.photo)?s.levelOwner:null})
   if(typeof a.data==='string'){
    const word=a.data.toLowerCase().replace(/[^а-яёa-z0-9]/gi,'')
    if(word){
     const ids=words.get(word)||[]
     for(const id of ids)e.twins.push([id,a.id].sort())
     words.set(word,[...ids,a.id])
    }
   }
   if(s.settings.pairs)for(const id of s.jury||[])if(id!==a.id)e.votes.push([id,a.id,!!s.votes[id]?.includes(a.num)])
  }
 }
 if(s.film&&!s.film.empty){
  for(const [owner,photo] of Object.entries(s.film.photos)){
   const winner=r.kind==='remix'&&s.pool[0]?.vote?s.pool[0]:null
   e.items.push({id:winner?.id||owner,data:winner?.data,owner,photo})
  }
 }
 s.recap.push(e)
}
export function prizes(s){
 const awards=[],names=id=>s.players.find(p=>p.id===id)?.name||'Гость'
 const wit={},art={},pairs={},both={},chances={},fast={}
 const plus=(map,id,n=1)=>map[id]=(map[id]||0)+n
 for(const e of s.recap){
  for(const a of e.items)if(e.kind==='draw')plus(art,a.id)
  for(const [id,n] of e.fast||[])fast[id]=Math.min(fast[id]??Infinity,n)
  for(const [a,b,yes] of e.votes){plus(chances,a+','+b);if(yes)plus(pairs,a+','+b)}
  for(const [a,b] of e.twins)plus(both,a+','+b)
 }
 for(const p of s.players)if(p.stats.wit)wit[p.id]=p.stats.wit
 function best(title,map,format,min=1,low=false){
  const value=Math[low?'min':'max'](...Object.values(map))
  if(!Number.isFinite(value)||value<min)return
  const rows=Object.keys(map).filter(k=>map[k]===value).map(k=>format(...k.split(',').map(names),value))
  awards.push({title,rows})
 }
 best('Главный юморист',wit,(a,n)=>a+' · голосов за шутки — '+n)
 best('Художник от Бога',art,(a,n)=>a+' · побед в рисовашках — '+n)
 best('Человек с кнопкой',fast,(a,n)=>a+' · '+(n/1000).toFixed(2).replace('.',',')+' с',0,true)
 if(s.settings.pairs){
  best('Фан-клуб',pairs,(a,b,n)=>a+' за '+b+' · '+n+' раз',2)
  best('Безответная любовь',Object.fromEntries(Object.entries(pairs).filter(([k])=>{
   const reverse=k.split(',').reverse().join(',')
   return chances[reverse]&&!pairs[reverse]
  })),(a,b,n)=>a+' за '+b+' · '+n+' раз, в ответ — 0',3)
 }
 best('Одна извилина на двоих',both,(a,b,n)=>a+' и '+b+' · совпадений — '+n,2)
 return awards
}
export function seal(s,t){
 if(!s.party||s.albumId)return
 s.albumId=crypto.randomUUID()
 const members=s.players.filter(p=>!p.waiting)
 const table=members.map(({id,points,name,icon})=>({id,name,icon,points})).sort((a,b)=>b.points-a.points)
 const cards=s.recap.flatMap(e=>e.items.map(a=>({...a,q:e.q,n:e.n})))
 s.albums.push({id:s.albumId,expires:t+28800000,keys:[s.screen,...members.map(p=>p.key),s.remote].filter(Boolean),
  owners:{screen:s.screen,...Object.fromEntries(members.map(p=>[p.id,p.key]))},allowed:[],table,cards,prizes:prizes(s),
  speech:(s.script||[]).filter(c=>c.answer||c.closing).map(c=>[c.lead,c.answer].filter(Boolean).join(' '))})
 s.recap=[]
}
export function albumAction(s,o,t){
 const a=s.albums?.find(a=>a.id===o.album&&a.expires>t)
 if(!a)throw Error('Срок доступа к альбому истёк')
 const host=o.key===s.screen||o.key===s.remote
 if(!a.keys.includes(o.key)&&!host){
  if(o.action!=='album')throw Error('Нет доступа')
  if(!a.request||a.request.until<t)a.request={key:o.key,until:t+60000,code:crypto.randomUUID().slice(0,6).toUpperCase()}
  return {pending:a.request.key===o.key?a.request.code:'Подожди минуту'}
 }
 if(o.action==='approve'){
  if(!host||!a.request||a.request.until<t||a.request.code!==o.ticket)throw Error('Проверь код с нового устройства')
  a.keys.push(a.request.key);delete a.request
 }
 if(o.action==='consent'){
  if(!a.cards.some(c=>c.owner&&c.photo===o.photo&&a.owners[c.owner]===o.key))throw Error('Только автор снимка может изменить доступ')
  a.allowed=a.allowed.filter(x=>x!==o.photo)
  if(o.on===true)a.allowed.push(o.photo)
 }
 const cards=a.cards.filter(c=>!c.owner||a.allowed.includes(c.photo)||a.owners[c.owner]===o.key).map(({owner,...c})=>({...c,own:!!owner&&a.owners[owner]===o.key,shared:!owner||a.allowed.includes(c.photo)}))
 return {id:a.id,host,expires:a.expires,table:a.table,prizes:a.prizes,speech:a.speech,cards}
}

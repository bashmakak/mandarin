import {create,act,tick,view} from '../lib/game.js'
import {practice} from '../lib/practice.js'
import {visiblePhoto,assets,readPhoto} from '../lib/film-storage.js'
import assert from 'node:assert/strict'
for(const n of [3,5,12])for(const length of [5,10,15]){
 let t=500
 const s=create('ABCDE','tv')
 function call(key,action,params={},asset=null){act(s,{key,turn:s.turn,action,...params},t,t,asset)}
 for(let i=0;i<n;i++)call('p'+i,'join',{name:'Друг '+i,icon:i})
 call('p0','mode',{mode:'film'});assert.equal(s.length,5)
 call('tv','length',{length});call('tv','start')
 assert.equal(s.deck.length,length)
 let seen=new Set(),attempts=0
 while(s.stage!=='final'){
  assert(++attempts<300)
  const v=view(s,'tv',t),{kind:k,stage}=v
  if(k!=='address')seen.add(k)
  if(stage==='upload'){
   assert(!assets(s).length)
   assert.equal(v.duration,0)
   assert.equal(v.due,0)
   assert.equal(tick(s,t+3600000),false)
   if(k==='pixels'||k==='story')assert.equal(s.players.filter(p=>view(s,p.key,t).eligible).length,1)
  }
  if(stage==='vote'){
   assert(v.pool.every(a=>!a.author&&!a.votes))
   assert(!v.truth)
   if(k==='battle')assert(v.pool.every(a=>visiblePhoto(v,a.frame)))
  }
  if(stage==='identify'){
   assert(!v.target)
   if(k==='whose')assert(!v.by&&v.players.every(p=>!p.expected&&!p.ready))
   assert(visiblePhoto(v,v.frame))
  }
  if(stage==='show'){
   if(k==='pixels'){
    assert.equal(v.target,s.players[0].id)
    assert.equal(v.players.filter(p=>p.gain===500).length,1)
   }
   if(k==='story')assert.equal(v.truth,'Я пошёл за хлебом')
   if(k==='battle')assert(v.pool.every(x=>x.author))
  }
  for(const p of s.players){
   const u=view(s,p.key,t)
   if(!u.eligible)continue
   let value,asset
   if(stage==='compose')value='пели на балконе'
   else if(stage==='upload'){
    value={target:s.players[0].id,truth:'Я пошёл за хлебом'}
    assert.throws(()=>call(p.key,'send',{value}))
    asset=crypto.randomUUID()
   }else if(stage==='write')value='Наша версия '+p.name
   else if(stage==='vote'){
    const mine=u.pool.find(x=>x.mine)
    if(mine)assert.throws(()=>call(p.key,'send',{value:mine.num}))
    value=k==='story'?u.pool.find(x=>x.data==='Я пошёл за хлебом').num:u.pool.find(x=>!x.mine).num
   }else if(stage==='identify')value=k==='whose'?s.film.by:s.film.target
   else throw Error(stage)
   call(p.key,'send',{value},asset)
   if(stage==='upload')assert(!visiblePhoto(view(s,'tv',t),asset))
   assert.throws(()=>call(p.key,'send',{value},asset))
   t+=5
  }
  call('tv','pause');assert(!tick(s,t+80000));call('tv','pause')
  t=s.due;assert(tick(s,t))
 }
 assert.equal(seen.size,5);assert(!s.film)
 call('tv','again');call('tv','mode',{mode:'mix'});assert.equal(s.length,14)
 console.log(n,length,'OK')
}
for(const vacant of [true,false]){
 let m=practice('Гость',4,'film'),v=m.state()
 for(let i=0;i<70&&v.stage!=='final';i++){
  if(v.stage==='upload'&&v.eligible&&!v.sent)v=m.command('send',vacant?null:{image:'local',truth:'Правда',target:v.players[1].id})
  v=m.command('skip')
 }
 assert.equal(v.stage,'final')
}
assert.throws(()=>readPhoto('data:image/svg+xml;base64,eA=='))
// Each other player contributes once, including those who time out.
for(const [right,wrong,skipped] of [[1,2,1],[0,4,0],[4,0,0],[0,0,4],[3,1,0]]){
 const s=create('FILMS','tv')
 const actAs=(key,action,data={},asset)=>act(s,{key,turn:s.turn,action,...data},10,10,asset)
 for(let i=0;i<5;i++)actAs('p'+i,'join',{name:'Игрок '+i,icon:i})
 actAs('tv','mode',{mode:'film'})
 actAs('tv','start')
 while(s.idx<1)actAs('tv','skip')
 const [author,...guests]=s.players
 actAs(author.key,'send',{value:{}},'frame')
 actAs('tv','skip')
 assert.equal(s.stage,'identify')
 assert.throws(()=>actAs(author.key,'send',{value:author.id}))
 guests.forEach((p,i)=>{
  if(i>=guests.length-skipped)return
  const value=i<right?author.id:guests[(i+1)%guests.length].id
  actAs(p.key,'send',{value})
  assert.throws(()=>actAs(p.key,'send',{value}))
 })
 assert.equal(view(s,'tv',10).authorBonus,undefined)
 assert(tick(s,s.due))
 const v=view(s,'tv',s.due)
 assert.equal(v.authorBonus,100*(wrong+skipped))
 assert.equal(author.points,100*(wrong+skipped))
 assert.equal(v.players[0].gain,100*(wrong+skipped))
 guests.forEach((p,i)=>assert.equal(p.points,i<right?200:0))
}
{
 const m=practice('Гость',3,'film')
 m.command('jump',m.kinds.indexOf('battle'))
 const wait=m.step(1000*60*30)
 assert.equal(wait.stage,'upload')
 assert.equal(wait.answers,4)
 assert.equal(wait.due,0)
 m.command('send',null)
 assert.equal(m.step(2000).stage,'vote')
 for(const kind of ['remix','story','pixels']){
  m.command('jump',m.kinds.indexOf(kind))
  assert.equal(m.step(600000).stage,'upload')
  const passed=m.command('send',null)
  assert.equal(passed.stage,'upload')
  assert.equal(passed.due,0)
  assert(!passed.eligible)
  m.step(6000)
  assert.equal(m.step(2500).stage,kind==='pixels'?'identify':'write')
 }
}
console.log('Film OK')

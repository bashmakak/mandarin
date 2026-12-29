import {special,configure,lineUp,allKinds} from './mix.js'
import {twistRound,startTwist,advanceTwist,sendTwist,twistView,allowed,keepLine} from './twists.js'
import {dealQuestion,questionView,scoreQuestion,makeAddress,scriptFor,broadcastView} from './newyear.js'
import {filmDeck,canFilm,startFilm,advanceFilm,filmSend,filmView} from './film.js'
import {validateLevel,customDeck} from './levels.js'
import {jokes,sketches,puzzles,quiz,advice,dubbing,memeTasks,relayTasks,photos} from './prompts.js'
const shuffle=xs=>{let a=xs.slice(); for(let j=a.length-1;j>0;j--){let k=Math.floor(Math.random()*(j+1)); [a[j],a[k]]=[a[k],a[j]]}return a}
function check(ok,message="Действие недоступно"){if(!ok)throw new Error(message)}
const uuid=()=>crypto.randomUUID()
export const create=(code,key)=>({code,screen:key,players:[],stage:'lobby',mode:'mix',length:14,idx:-1,turn:uuid(),due:0,paused:false})
const me=(s,key)=>s.players.find(p=>p.key===key)
const boss=(s,key)=>s.screen===key||s.players[0]?.key===key
const current=s=>s.deck?.[s.idx]
export const modes={mix:'Смешанный',art:'Рисовашка',fun:'Смехлыст',film:'Фотоплёнка',odd:'Не тот вопрос'}
const letters={a:'advice',b:'dub',j:'joke',c:'artist',d:'draw',q:'quiz',p:'puzzle',h:'chain',m:'meme',f:'portrait'}
// Keep the remaining order in the room so a rematch uses fresh material.
// On rollover, hold back entries already used this party until the next one.
export function sampler(s){
 const bags=s.bags??={},used={}
 return (tag,items)=>{
  const seen=used[tag]??=new Set()
  let bag=bags[tag]
  if(!bag||bag.size!==items.length)bag=bags[tag]={size:items.length,left:[]}
  if(!bag.left.length){
   const order=shuffle(items.map((_,n)=>n))
   bag.left=[...order.filter(n=>seen.has(n)),...order.filter(n=>!seen.has(n))]
   if(bag.left.length>1&&bag.left.at(-1)===bag.last)bag.left.unshift(bag.left.pop())
  }
  const i=bag.left.pop()
  seen.add(i);bag.last=i
  return i
 }
}
const rotate=a=>{let v=a.shift();a.push(v);return v}
function deck(s){
 if(s.custom)return customDeck(s,shuffle)
 if(s.mode==='film')return filmDeck(s,sampler(s),shuffle)
 const next=sampler(s),players=shuffle(s.players),names=shuffle(s.players),jury=shuffle(s.players.map(p=>p.id))
 const mode=s.mode||'mix'
 const suspects=shuffle(s.players)
 const odd=()=>{
  const question=dealQuestion(next,rotate(suspects))
  if(Math.random()<.5)[question.text,question.other]=[question.other,question.text]
  return question
 }
 if(mode==='odd')return Array.from({length:s.length},odd)
 const remarks=[0,1,3,4,5,9,10,11,12,13,14,15]
 const reel={mix:'jpmhfmbdqcajmbpjdaqcb',art:'dfdhddfddhfdddfhdffdd',fun:'jmbbjamjbmjajbjmjajbm'}[mode]
 let list=reel.slice(0,s.length-1)+({mix:'q',art:'d',fun:'j'})[mode]
 // Keep the finale and the secret-question slots intact. Deal a different
 // opener and rotate the three show formats even in a short mixed game.
 if(mode==='mix'&&s.length===7)list='jpmdbaq'
 const selected=mode==='mix'&&s.kinds
 if(selected){
  list=lineUp(selected,s.length,shuffle).map(kind=>Object.keys(letters).find(k=>letters[k]===kind)||kind)
 }
 const secret=i=>selected?list[i]==='odd':mode==='mix'?[2,11,17].includes(i):mode==='fun'&&[2,7,12,16,19].includes(i)
 const slots=[...list].flatMap((k,i)=>'jab'.includes(k)&&i<s.length-1&&!secret(i)?[i]:[])
 const order=shuffle(['j','b','a'])
 if(order[0]===s.lastShow)[order[0],order[1]]=[order[1],order[0]]
 if(!selected&&slots.length){
  const kinds=[...list]
  slots.forEach((i,n)=>{kinds[i]=order[n%3]})
  list=kinds.join('');s.lastShow=kinds[0]
 }
 const extra=shuffle([...list].map((k,i)=>'djmbac'.includes(k)&&!secret(i)&&i>0&&i<s.length-1?i:null).filter(x=>x!=null))[0]
 return [...list].map((k,i)=>{
  if(secret(i))return odd()
  if(special(k))return twistRound(k,next,rotate(names).name)
  const kind=letters[k],finale=i===s.length-1&&(!selected||s.length>1&&['q','p','d','a','j','b','m'].includes(k)),r={kind,finale,double:i===extra}
  if('ajbmd'.includes(k))r.comment='nhost'+remarks[next('remark',remarks)]
  const get=(arr,tag=kind)=>{
   const n=next(tag,arr);r.voice='n'+tag+n;return arr[n]
  }
  if(k==='m'){r.photo=photos[next('photos',photos)];r.text=get(memeTasks)}
  if(k==='h')r.text=get(relayTasks)
  if(k==='f')Object.assign(r,{text:'Кто на портретах?',voice:'portrait',target:rotate(names).id,detectives:Array.from({length:Math.max(1,Math.floor(jury.length/3))},()=>rotate(jury))})
  if(k==='b')[r.face,r.text]=get(dubbing)
  if(k==='j'||k==='a')r.text=get(k==='j'?jokes:advice).replace('@',()=>rotate(names).name)
  if(k==='c'||k==='d'){
    r.text=get(sketches,'draw')
    if(k==='c'){r.artist=rotate(players).id;r.voice='artist'}
  }
  if(k==='p'||k==='q'){
   let [text,answer,b,c,e,why]=get(k==='p'?puzzles:quiz)
   let opts=shuffle([answer,b,c,e]);Object.assign(r,{text,opts,correct:opts.indexOf(answer),why})
  }
  return r
 })
}
function phase(s,stage,t,seconds=0){
 s.stage=stage;s.turn=uuid();s.due=seconds?t+seconds*1000:0;s.paused=false;s.duration=seconds
 delete s.speechPending
 // Opt-in from updated clients only: hold the public question on the TV.
 // The existing due timestamp doubles as a bounded failure deadline.
 if(s.speechSync&&stage==='task'&&seconds&&!s.film&&!['odd','artist','switcheroo'].includes(current(s)?.kind)){
  s.speechPending=true;s.due=t+25000
 }
}
function task(s,t){
 phase(s,'task',t,({odd:39,artist:50,draw:60,joke:44,dub:39,advice:42,quiz:22,puzzle:25,meme:38,portrait:50,chain:24})[current(s).kind])
}
export function startRound(s,t){
 delete s.address;delete s.script;delete s.cue;delete s.contested
 delete s.film;delete s.arena;delete s.twist
 s.idx++
 Object.assign(s,{ans:{},times:{},votes:{},pool:[],pic:null,gains:{},bets:{},relay:[],result:null})
 if(s.idx===0){s.quotes=[];s.previous=snapshot(s);s.best={};s.players.forEach(p=>p.stats={})}
 let r=current(s)
 if(!r){
  s.address=makeAddress(s,shuffle,sampler(s))
  return phase(s,'compose',t,45)
 }
 if(special(r.kind))return startTwist(s,r,t,phase)
 const format={joke:'duel',advice:'stand',dub:'comic'}[r.kind]
 if(format)s.arena={format,index:0,line:0,groups:[]}
 if(!s.custom&&s.mode==='film')return startFilm(s,t)
 if(r.finale)return phase(s,'bet',t,18)
 task(s,t)
}
function makePool(s){
 s.pool=shuffle(Object.entries(s.ans)).map(([id,data],i)=>({id,data,num:i,vote:0}))
}
const snapshot=s=>Object.fromEntries(s.players.map(p=>[p.id,p.points]))
// Distribute 3- and 4-round blocks, with no board immediately before the final.
export function checkpoint(count,length){
 const blocks=Math.floor(length/3)
 if(length===5)return count===3
 for(let i=1;i<blocks;i++)if(count===Math.floor(i*length/blocks))return true
 return false
}
const group=s=>s.arena.groups[s.arena.index]||[]
const activeEntries=s=>s.pool.filter(e=>group(s).includes(e.num))
function match(s,t){
 const a=s.arena
 s.votes={};a.line=0
 if(a.format==='stand')return performLine(s,t)
 const lines=activeEntries(s)
 phase(s,'vote',t,(a.format==='comic'?6:9)+Math.ceil(lines.reduce((n,e)=>n+e.data.length,0)/15))
}
function performLine(s,t){
 const line=activeEntries(s)[s.arena.line]
 phase(s,'perform',t,3+Math.ceil(line.data.length/13))
}
function beginArena(s,t){
 const a=s.arena,nums=s.pool.map(e=>e.num)
 while(nums.length)a.groups.push(nums.splice(0,a.format==='comic'?1:nums.length===3?3:2))
 match(s,t)
}
function advanceArena(s,t){
 const a=s.arena
 if(s.stage==='perform'){
  if(++a.line<group(s).length)return performLine(s,t)
  return phase(s,'vote',t,9)
 }
 if(s.stage==='vote'){
  for(const entry of activeEntries(s))entry.vote=Object.values(s.votes).filter(v=>v===entry.num).length
  if(a.format!=='comic'&&a.index===a.groups.length-1)return scores(s,t)
  return phase(s,'reveal',t,a.format==='comic'?2.6:5)
 }
 if(a.index+1===a.groups.length)return scores(s,t)
 a.index++;match(s,t)
}
function stat(p,k,n=1){p.stats??={};p.stats[k]=(p.stats[k]||0)+n}
const stake=(s,p)=>Math.floor(p.points*(s.bets?.[p.id]||0)/100)
const chainStages=['task','sketch','describe','redraw']
const neighbor=(s,id,n)=>s.players[(s.players.findIndex(p=>p.id===id)+s.players.length+n)%s.players.length]
const gallery=s=>s.players.map(p=>s.relay.map((page,i)=>{
 let author=neighbor(s,p.id,i).id;return {author,data:page[author]}
})).filter(row=>row.some(a=>a.data))
function remember(s,k,item){
 s.best??={}
 if(!s.best[k]||item.votes>s.best[k].votes)s.best[k]=item
}
function scores(s,t){
 const r=current(s),votes=Object.values(s.votes),portrait=r.kind==='portrait',chain=r.kind==='chain'
 if(portrait)s.result=votes.filter(id=>id===r.target).length
 for(let pl of s.players){
  let points=0,id=pl.id,won=false
  const entry=s.pool.find(e=>e.id===id)
  if(r.opts){won=s.ans[id]===r.correct;if(won){
   const rank=s.players.filter(p=>s.ans[p.id]===r.correct&&s.times?.[p.id]<s.times?.[id]).length
   points=[500,450,400][rank]||300;stat(pl,'brain')
  }}
  else if(portrait){
   if(s.votes[id]===r.target||(entry&&s.result))points=200
   if(entry&&s.result){stat(pl,'art',s.result);remember(s,'art',{id,data:entry.data,text:'Портрет · '+s.players.find(p=>p.id===r.target).name,votes:s.result})}
  }else if(chain){
   points=s.relay.filter(a=>a[id]).length*50
   if(s.relay[3][id])remember(s,'art',{id,data:s.relay[3][id],text:s.relay[2][neighbor(s,id,-1).id]||'Испорченный художник',votes:0})
  }else{
   if(entry){
    if(!s.arena)entry.vote=votes.filter(n=>n===entry.num).length
    points=entry.vote*(r.double?200:100);won=entry.vote>0
    const type=r.kind==='draw'?'art':'wit'
    stat(pl,type,entry.vote)
    remember(s,type,{id,data:entry.data,votes:entry.vote,text:r.text,photo:r.photo,pic:s.pic})
   }
   if(r.artist===id&&s.pic){points=200;remember(s,'art',{id,data:s.pic,text:r.text,votes:0})}
  }
  if(r.finale){
   const bet=stake(s,pl)
   s.amounts??={};s.amounts[id]=bet
   if(r.opts||s.pool.length>1)points+=won?bet:-bet
   if(won&&bet)stat(pl,'risk',bet)
  }
  if(points>0)stat(pl,'wins')
  pl.points+=points;s.gains[id]=points
 }
 s.pool.sort((a,b)=>b.vote-a.vote)
 if(!s.custom&&s.mode==='mix')keepLine(s)
 // Rank the entire round, not just the final matchup.
 if(s.arena?.groups.length>1&&s.arena.format!=='comic')delete s.arena
 phase(s,'show',t,s.arena?6:chain?Math.max(9,gallery(s).length*6):r.opts?12:16)
}
function beginBroadcast(s,t){
 s.cue=0
 phase(s,'air',t,s.script.reduce((sum,line)=>sum+line.seconds,0))
}
function remainingSpeech(s){
 return s.script.slice(s.cue+1).reduce((sum,line)=>sum+line.seconds,0)*1000
}
function advance(s,t){
 let r=current(s)
 if(s.stage==='compose'){
  s.script=scriptFor(s);s.ans={}
  if(!s.script.length)return phase(s,'final',t)
  return beginBroadcast(s,t)
 }
 if(s.stage==='air'){
  if(s.cue+1===s.script.length)return phase(s,'final',t)
  const left=remainingSpeech(s)
  s.cue++;s.due=t+left
  return
 }
 if(s.stage==='standings'){s.previous=snapshot(s);return startRound(s,t)}
 if(s.stage==='show'){
  if(checkpoint(s.idx+1,s.length))return phase(s,'standings',t,8)
  return startRound(s,t)
 }
 if(s.twist)return advanceTwist(s,r,t,phase,shuffle)
 if(s.arena&&['perform','vote','reveal'].includes(s.stage))return advanceArena(s,t)
 if(s.film)return advanceFilm(s,t,shuffle)
 if(r.kind==='odd'){
  if(s.stage==='task'){
   makePool(s)
   s.contested=s.pool.length>=2&&s.pool.some(a=>a.id===r.outsider)
   if(s.contested)return phase(s,'vote',t,s.pool.length>6?38:27)
  }
  scoreQuestion(s,r)
  return phase(s,'show',t,s.pool.length>6?22:16)
 }
 if(s.stage==='bet'){s.bets=s.ans;s.ans={};s.amounts={};return task(s,t)}
 if(['vote','guess'].includes(s.stage)||r.opts)return scores(s,t)
 if(r.kind==='chain'){
  s.relay.push(s.ans);s.ans={}
  if(s.relay.length===4)return scores(s,t)
  return phase(s,chainStages[s.relay.length],t,[0,44,23,44][s.relay.length])
 }
 if(s.stage==='task'&&r.artist){
   s.pic=s.ans[r.artist]||null;s.ans={}
   if(s.pic)return phase(s,'caption',t,36)
   Object.assign(r,{kind:'joke',artist:null,voice:'blank',text:'Рисунок исчез. Придумай самую убедительную отмазку художника.'})
   return phase(s,'task',t,32)
 }
 makePool(s)
 if(r.kind==='portrait'&&s.pool.length)return phase(s,'guess',t,25)
 if(s.pool.length<2)return scores(s,t)
 // Keep the stand-up stage for writing, then use one shared ballot at every size.
 // The arena path still handles duels, comics and matches already in progress.
 if(s.arena&&(s.arena.format==='stand'||s.players.length>=7))delete s.arena
 if(s.arena)return beginArena(s,t)
 phase(s,'vote',t,s.pool.length>8?37:28)
}
function releaseSpeech(s,t){
 if(!s.speechPending)return false
 delete s.speechPending
 s.due=t+s.duration*1000
 if(s.paused)s.left=s.duration*1000
 return true
}
export function tick(s,t){
 if(s.speechPending){if(!s.paused&&t>=s.due)return releaseSpeech(s,t);return false}
 if(!s.paused && s.due && t>=s.due-(s.stage==='air'?remainingSpeech(s):0)){advance(s,t);return true}
 return false
}
function canAct(s,id){
 const r=current(s)
 if(s.stage==='compose')return true
 if(!r||s.stage==='standings'||s.speechPending)return false
 if(s.twist)return allowed(s,id)
 if(s.arena&&s.stage==='vote')return group(s).length===s.players.length||!activeEntries(s).some(e=>e.id===id)
 if(s.film)return canFilm(s,id)
 if(['bet','sketch','describe','redraw','vote'].includes(s.stage))return true
 if(s.stage==='guess')return r.detectives.includes(id)
 if(s.stage==='task')return (!r.artist||r.artist===id)&&!r.detectives?.includes(id)
 if(s.stage==='caption')return r.artist!==id
 return false
}
const voting=s=>['vote','guess'].includes(s.stage)
const isDrawing=s=>['sketch','redraw'].includes(s.stage)||s.stage==='task'&&['artist','draw','portrait'].includes(current(s).kind)
function drawing(v){
 check(Array.isArray(v)&&v.length>0&&v.length<=160&&JSON.stringify(v).length<=19000,'Рисунок слишком большой или пустой')
 check(v.every(a=>Array.isArray(a)&&a.length>=4&&a.length%2===0&&a[0]>=0&&a[0]<8&&[5,11,22].includes(a[1])&&a.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=(i%2?320:480))),'Попробуй ещё раз')
 return v
}
export function act(s,o,t,received=t,asset=null){
 let {action,key}=o,pl=me(s,key),host=boss(s,key),lobby=s.stage==='lobby'
 if(action==='join'){
  if(pl)return
  check(lobby,'Игра уже идёт. Подожди до новой партии.')
  check(s.players.length<12,'В комнате уже 12 игроков')
  let name=String(o.name||'').trim().replace(/\s+/g,' ').replace(/[\u200b-\u200f\u202a-\u202e]/g,'')
  check(name&&Array.from(name).length<=16,'Имя должно быть от 1 до 16 символов')
  check(!s.players.some(p=>p.name.toLowerCase()===name.toLowerCase()),'Это имя уже занято')
  check(Number.isInteger(o.icon)&&o.icon>=0&&o.icon<12)
  s.players.push({name,icon:o.icon,id:uuid().slice(0,12),points:0,key});return
 }
 check(pl||s.screen===key,'Войди в комнату заново')
 check(o.turn===s.turn,'Этот этап уже закончился')
 if(action==='leave'&&lobby&&pl){s.players=s.players.filter(p=>p!==pl);return}
 if(action==='kick'&&s.screen===key&&lobby){s.players=s.players.filter(p=>p.id!==o.id);return}
 if(action==='level'&&host&&lobby){
  const level=validateLevel(o.level,{stored:true})
  if(!s.custom)s.normalLength=s.length
  s.custom=level;s.length=level.rounds.length;return
 }
 if(action==='mode'&&host&&lobby&&Object.hasOwn(modes,o.mode)&&typeof o.mode==='string'){
  if(s.custom){s.length=s.normalLength||14;delete s.custom;delete s.normalLength}
  if(['film','odd'].includes(s.mode)!==['film','odd'].includes(o.mode))s.length=['film','odd'].includes(o.mode)?5:14
  s.mode=o.mode;return
 }
 if(action==='configure'&&host&&lobby&&!s.custom){
  check(o.mode===s.mode,'Режим изменился. Открой настройки ещё раз.')
  configure(s,o);return
 }
 if(action==='length'&&!s.custom&&host&&lobby&&(['film','odd'].includes(s.mode)?[5,10,15]:[7,14,21]).includes(o.length)){s.length=o.length;return}
 if(action==='start'&&host&&lobby){
  check(s.players.length>=3,'Для старта нужны хотя бы трое')
  if(!s.custom&&s.mode==='mix'&&o.mixStart===true&&!s.kinds)s.kinds=[...allKinds]
  s.speechSync=o.speechSync===true;s.deck=deck(s);s.idx=-1;s.players.forEach(p=>p.points=0);startRound(s,t);return
 }
 if(action==='replay'&&host&&s.stage==='final'&&s.script?.length)return beginBroadcast(s,t)
 if(action==='again'&&host&&s.stage==='final'){s.idx=-1;delete s.deck;delete s.address;delete s.script;delete s.cue;s.players.forEach(p=>p.points=0);s.gains={};s.ans={};s.pool=[];s.votes={};s.pic=null;phase(s,'lobby',t);return}
 if(action==='speechReady'){
  check(s.screen===key,'Только экран ведущего запускает таймер')
  releaseSpeech(s,t);return
 }
 if(action==='pause'&&host&&s.due){
  if(!s.paused){s.left=s.due-t;s.paused=true}else{s.paused=false;s.due=t+s.left}
  return
 }
 if(action==='skip'&&(s.screen===key||host&&s.stage==='upload')&&(s.due||s.stage==='upload')&&!s.paused){advance(s,t);return}
 check(action==='send'&&pl&&!s.paused&&canAct(s,pl.id))
 if(s.film)return filmSend(s,pl,o.value,t,received,asset)
 let r=current(s),v=o.value
 const done=voting(s)?s.votes:s.ans
 check(done[pl.id]===undefined,'Ответ уже принят')
 if(s.twist)sendTwist(s,r,pl.id,v)
 else if(s.stage==='vote')check((s.arena?.format==='comic'&&v===-1)||(s.arena?activeEntries(s):s.pool).some(a=>a.num===v&&a.id!==pl.id),'Выбери чужую работу')
 else if(s.stage==='guess')check(s.players.some(p=>p.id===v))
 else if(s.stage==='bet')check([0,25,50,100].includes(v))
 else if(s.stage==='compose'){check(typeof v==='string'&&v.trim()&&v.length<=80,'Продолжение от 1 до 80 символов');v=v.trim().replace(/\s+/g,' ')}
 else if(r.opts)check(Number.isInteger(v)&&v>=0&&v<4)
 else if(isDrawing(s))drawing(v)
 else {check(typeof v==='string'&&v.trim().length>0&&v.length<=96,'Ответ от 1 до 96 символов');v=v.trim()}
 if(r?.opts&&s.stage==='task'){s.times??={};s.times[pl.id]=received}
 if(!s.twist)done[pl.id]=v
 if(s.players.every(p=>!canAct(s,p.id)||done[p.id]!==undefined)){
  const floor=s.twist?0:s.stage==='vote'&&s.pool.length>6&&!s.arena?s.due-s.duration*1000+12000:s.arena&&s.stage==='vote'?s.due-s.duration*1000+(s.arena.format==='stand'?1600:(s.duration-(s.arena.format==='comic'?4:6))*1000):0
  s.due=Math.min(s.due,Math.max(floor,t+(s.twist?1200:s.arena&&s.stage==='vote'?1000:2400)))
 }
}
function award(p){
 return (Object.entries({art:'Кисть года',wit:'Автор хита',brain:'Ходячая энциклопедия',risk:'Ва-банк',wins:'Везде успел'}).map(([k,title],i)=>({title,n:(p.stats?.[k]||0)*[2,2,3,.04,1][i]})).sort((a,b)=>b.n-a.n).find(a=>a.n>0)?.title)||['Тайный Санта','Эксперт по сугробам','Хранитель мандаринов','Почётный дегустатор'][p.icon%4]
}
export function view(s,key,t){
 const pl=me(s,key),screen=s.screen===key,show=s.stage==='show',r=current(s),bet=s.stage==='bet',final=s.stage==='final'
 check(pl||screen,'Нет игрока')
 let done=voting(s)?s.votes:s.ans
 const board=s.stage==='standings'||final,hidden=s.arena&&s.stage==='vote'
 const out={code:s.code,kinds:s.mode==='mix'&&!s.custom?s.kinds:undefined,levelTitle:s.custom?.title,mode:s.mode||'mix',turn:s.turn,stage:s.stage,length:s.length,idx:s.idx,server:t,due:s.due,speechPending:!!s.speechPending,paused:s.paused,left:s.paused?s.left:null,duration:s.duration,host:boss(s,key),screen,id:pl?.id,best:final?s.best:undefined,
 players:s.players.map(({id,icon,name,points},i)=>({id,icon,name,points,previous:board?s.previous?.[id]??0:undefined,award:final?award(s.players[i]):undefined,gain:s.gains?.[id]||0,fast:show&&r?.opts&&s.ans[id]===r.correct?1+s.players.filter(p=>s.ans[p.id]===r.correct&&s.times?.[p.id]<s.times?.[id]).length:undefined,ready:!hidden&&canAct(s,id)&&done?.[id]!==undefined,expected:!hidden&&canAct(s,id)}))}
 if(s.stage==='standings')return {...out,kind:r.kind,pool:[],eligible:false}
 if(s.stage==='compose'||s.stage==='air'){
  const composing=s.stage==='compose'
  return {...out,kind:'address',pool:[],question:composing?s.address.find(a=>a.id===pl?.id)?.text:undefined,...(composing?{}:broadcastView(s,t)),eligible:composing&&!!pl,sent:composing&&!!pl&&s.ans[pl.id]!==undefined,mine:s.ans[pl?.id]}
 }
 if(!r)return {...out,canReplay:final&&!!s.script?.length}
 if(s.film)return filmView(s,out,pl)
 const eligible=pl&&canAct(s,pl.id)
 const base={...out,kind:r.kind,finale:r.finale,double:r.double,eligible,sent:!!pl&&done[pl.id]!==undefined,mine:pl?done[pl.id]:undefined}
 if(s.twist)return twistView(s,r,base,pl)
 if(r.kind==='odd')return questionView(s,base,pl)
 if(bet)return {...base,quizBet:!!r.opts,question:'Сколько очков поставишь?',voice:r.opts?'bet':'risk',pool:[]}
 let masked=r.artist&&r.artist!==pl?.id&&!show
 const previous=s.relay?.at(-1)?.[pl&&neighbor(s,pl.id,-1).id]
 const a=s.arena,opened=show||s.stage==='reveal'
 let entries=s.pool
 if(a&&a.groups.length&&!(show&&a.format==='comic')){
  entries=activeEntries(s).sort((x,y)=>x.num-y.num)
  if(s.stage==='perform')entries=[entries[a.line]]
 }
 const secret=r.kind==='portrait'&&s.stage==='task'&&eligible
 const relay=r.kind==='chain'&&!show&&s.stage!=='task'&&pl
 return {...base,arena:a?{format:a.format,index:a.index,count:a.groups.length,line:a.line,size:group(s).length}:undefined,face:r.face,photo:r.photo,artist:r.artist,question:masked?'Что здесь происходит?':r.text,opts:r.opts,correct:show?r.correct:undefined,why:show?r.why:undefined,
 voice:r.voice,comment:show?r.comment:undefined,drawing:isDrawing(s),result:show?s.result:undefined,target:secret||show?r.target:undefined,
 stake:r.finale&&pl?(show?s.amounts?.[pl.id]:stake(s,pl)):undefined,
 pic:s.pic,relay:relay?previous||null:undefined,gallery:show&&r.kind==='chain'?gallery(s):undefined,
 pool:entries.map(({num,id,data,vote})=>({num,data,mine:id===pl?.id,author:opened?id:undefined,votes:opened?vote:undefined}))}
}

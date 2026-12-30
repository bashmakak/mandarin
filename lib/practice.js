import {mixPlan} from './mix-plan.js'
import {botTwist} from './twists.js'
import {picture} from './memes.js'
import {pairs} from './double-prompts.js'
import {jokes,sketches,dubbing,memeTasks,advice,photos,quiz,puzzles,relayTasks} from './prompts.js'
import {create,act,tick,view,startRound} from './game.js'

import {replies} from './bot-lines.js'
import {practiceOrder,shuffle} from './practice-order.js'

// The rehearsal uses the same player actions, anonymisation and scoring as an online room.
export const bots=[['Борода 3000',0],['Снежка',1],['Жора',2],['Батон',9]]
const caption=['Первый день после покупки абонемента.','Когда друзья сказали, что на месте всё покажут.','В описании было «пять минут пешком».','Я уверенно иду на встречу, которую сам забыл отменить.']
const artScenes=[
 ['Олень впервые встал на коньки',skater,caption],
 ['Снеговик пришёл погреться',()=>snowman(2),['Ещё минутка и я домой.','Так вот что значит тёплый приём.','Морковка останется вам.','Он пообещал быть к весне в форме.']],
 [sketches[13],()=>scene(13,1),['Кандидат согласен на питание.','У меня лапки, а вы про опыт.','Микрофон включите, мы видим только усы.','Перезвоните, меня тут гладят.']],
 [sketches[18],()=>scene(18,3),['Кто успел, тот и вызвал такси.','Зарядка одна. Дружба была тоже одна.','Режим энергосбережения в семье.','Два процента на троих.']],
 [sketches[30],()=>scene(30,0),['Сыр сказали. Лови не сказали.','До этого у нас было два телефона.','Последняя фотография без трещин.','Папа уже побежал, но поздно.']]
]
const pools={joke:jokes,dub:dubbing,meme:memeTasks,advice,quiz,puzzle:puzzles,chain:relayTasks,odd:pairs,draw:[13,18,30]}
function rehearsalRound(r,room,choose){
 if(r.kind==='portrait')return {...r,detectives:[room.players[0].id],target:room.players[3].id}
 if(r.kind==='artist'){
  const index=choose('artist',artScenes)
  return {...r,artist:pick(room.players.slice(1)).id,index,text:artScenes[index][0]}
 }
 const bank=pools[r.kind]
 if(!bank)return r
 const index=choose(r.kind,bank),item=bank[index]
 const out={...r,index,voice:'n'+r.kind+index,playersOrder:shuffle([0,1,2,3])}
 if(r.kind==='odd'){
  const [text,other]=item
  return {...r,index,text,other}
 }
 if(r.kind==='draw')return {...out,text:sketches[item],voice:'ndraw'+item,scene:item}
 if(r.opts){
  const [text,answer,b,c,d,why]=item,opts=shuffle([answer,b,c,d])
  return {...out,text,opts,correct:opts.indexOf(answer),why}
 }
 if(r.kind==='dub')[out.face,out.text]=item
 else out.text=item.replaceAll('@',()=>pick(room.players).name)
 if(r.kind==='meme'&&r.photoIndex===undefined){
  out.photoIndex=choose('photos',photos);out.photo=photos[out.photoIndex]
 }
 return out
}

function paper(style){
 const paths=[]
 function line(c,w,...pts){paths.push([c,w,...pts.map((x,i)=>Math.max(0,Math.min(i%2?320:480,Math.round(x))))])}
 function oval(x,y,a,b,c=0,w=5){const pts=[];for(let i=0;i<=36;i++){let t=Math.PI*i/18;pts.push(x+a*Math.cos(t)+Math.sin(5*t+style)*2,y+b*Math.sin(t)+Math.cos(7*t+style)*2)}line(c,w,...pts)}
 return {line,oval,paths}
}
export function snowman(i){
 const {line,oval,paths}=paper(i),x=[216,255,205,248][i],y=[97,151,111,200][i]
 oval(242,265,143+i*9,18,5)
 if(i!==3)oval(243,Math.round((y+274)/2)+12,72,(270-y)/2-1)
 oval(x,y,53,48)
 for(let j of [-1,1]){
  if(i===3){line(0,5,x+18*j-7,y-10,x+18*j+6,y-24);line(0,5,x+18*j-6,y-24,x+18*j+7,y-10)}
  else{oval(x+j*18,y-12,11,15);line(0,11,x+j*18+i*2,y-16,x+j*18+i*2,y-15)}
  line(0,5,239+j*57,y+60,235+j*119,78+i*45,235+j*146,67+i*45)
  line(0,5,235+j*119,78+i*45,235+j*122,51+i*45)
  line(5,5,x+j*60,y-20,x+j*73,y+5,x+j*66,y+11,x+j*60,y-20)
 }
 line(2,11,x+1,y+3,x-45,y+8,x+1,y+11)
 oval(x,y+28,10+i*2,8,0,5)
 if(i%2===0){line(6,11,x-65,y-40,x+65,y-41);line(6,11,x-33,y-43,x-23,y-82,x+39,y-72,x+33,y-42)}
 else line(1,11,x-43,y-28,x+8,y-80,x+61,y-65,x+45,y-30,x-43,y-28)
 for(let j=0;j<3;j++)line(1,5,350+j*30,123,365+j*30,95,349+j*30,67,365+j*30,40)
 if(i===2)line(4,11,173,175,301,178,310,201,175,210,173,175)
 return paths
}
function skater(){
 const {line,oval,paths}=paper(3)
 oval(206,104,60,46,2,11)
 for(const x of [178,217]){oval(x,94,13,16);line(0,11,x,90,x,92)}
 for(const j of [-1,1]){
  line(0,5,199+j*30,60,199+j*55,23,199+j*54,9)
  line(0,5,199+j*49,32,199+j*75,27,199+j*80,10)
  line(2,11,253+j*24,159,256+j*95,148-j*50)
 }
 oval(175,124,21,12,1,11)
 line(2,11,235,147,278,218,361,175,381,189)
 line(2,11,276,218,182,245,151,222)
 line(6,11,385,181,371,196,407,210,411,196)
 line(0,5,371,202,406,220,421,213)
 line(6,11,151,219,159,240,124,238,117,226)
 line(0,5,159,250,120,249,111,240)
 line(1,11,226,156,269,125,318,143,377,104)
 line(5,5,76,277,397,277);line(5,5,180,294,253,295)
 return paths
}
const pick=a=>a[Math.floor(Math.random()*a.length)]
export function practice(nick='Ты',icon=3,mode='mix',level=null,storage,speechSync=false,setup=null){
 const room=create('ТЕСТ','screen')
 let name=Array.from(nick.trim()).slice(0,16).join('')||'Ты'
 if(bots.some(([n])=>n.toLowerCase()===name.toLowerCase()))name='Ты'
 const call=(action,data={},key='me',image=null)=>act(room,{key,action,turn:room.turn,...data},clock,clock,image)
 let clock=0,elapsed=0,speed=1
 call('join',{name,icon:[3,4,5,6,7,8,10,11].includes(icon)?icon:3})
 bots.forEach(([name,icon],i)=>call('join',{name,icon},'bot'+i))
 call('mode',{mode});if(!['film','odd'].includes(mode))call('length',{length:14});if(setup&&!level)call('configure',{mode,...setup});if(level)call('level',{level});call('start',{speechSync})
 const seen=new Set(),order=practiceOrder(storage),{choose}=order
 const unique=room.deck.filter(r=>{
  if(r.finale||mode==='odd'||mode==='film')return true
  if(seen.has(r.kind))return false
  seen.add(r.kind);return true
 })
 const deck=level||setup?room.deck.slice():order.arrange(unique,mode)
 // Keep 13 mixed / 7 comedy slots. The extra prompt gets its own draw
 // on entry and cannot be adjacent to another round of the same kind.
 if(!setup&&!level&&(mode==='mix'||mode==='fun')){
  const kind=mode==='mix'?'meme':'dub'
  const extra=room.deck.find(r=>r.kind===kind&&!deck.includes(r))
  const slots=deck.map((r,i)=>i).filter(i=>i>0&&deck[i-1].kind!==kind&&deck[i].kind!==kind)
  if(extra&&slots.length)deck.splice(pick(slots),0,extra)
 }
 if(mode==='film')for(const r of deck)if(r.single)r.owner=room.players[0].id
 room.length=deck.length;room.deck=deck.map(r=>({...r}))
 room.idx=-1;startRound(room,clock)
 const plan=mode==='mix'&&!level?mixPlan(deck,(item,pick)=>rehearsalRound(item,room,(tag,items)=>pick(tag,items,choose))):null
 let active=-1,shown=null
 function deal(){
  if(level||active===room.idx||!deck[room.idx])return
  active=room.idx
  room.deck[active]=plan?plan.enter(active):rehearsalRound(deck[active],room,choose)
 }
 deal()
 function remember(){
  deal()
  if(level||!['task','upload'].includes(room.stage))return
  const r=room.deck[room.idx]
  if(!r||shown===r)return
  shown=r;order.show(r)
 }
 const state=()=>({...view(room,'me',clock),speed,practice:true,voiceQueue:plan?.preview(room.idx)})
 function fillBots(all=false){
  if(room.paused||room.speechPending||['air','show','final'].includes(room.stage))return
  const r=room.deck[room.idx]
  for(let i=0;i<4;i++){
   let p=room.players[i+1]
   if(!all&&elapsed<(r?.opts&&room.stage==='task'?3300+i*1800:1100+i*930))continue
   const v=view(room,p.key,clock)
   if(!v.eligible||v.sent)continue
   let value
   if(v.stage==='compose'){
    call('send',{value:room.address.find(a=>a.id===p.id).example},p.key);continue
   }
   if(room.film){
    if(v.stage==='upload'){
     const asset=picture(photos[(room.idx*5+i)%photos.length])
     call('send',{value:{truth:'Мы промахнулись дверью и попали на чужой корпоратив',target:p.id}},p.key,asset)
     continue
    }
    if(v.stage==='write')value=['Нас попросили просто подержать дверь','На фото уже пятый дубль','Так мы узнали, что в отеле два банкета','Я сказал, что умею парковаться'][i]
    if(v.stage==='identify')value=pick(room.players.filter(x=>x.id!==p.id)).id
    if(v.stage==='vote')value=pick(v.pool.filter(a=>!a.mine)).num
    call('send',{value},p.key);continue
   }
   if(v.twist)value=botTwist(room,r,v,i,pick)
   else if(r.kind==='odd'){
    if(room.stage==='vote'){
     const choices=room.pool.filter(a=>a.id!==p.id)
     value=(Math.random()<.42&&choices.find(a=>a.id===r.outsider)||pick(choices)).num
    }else{
     const index=room.players.slice(1).filter(x=>x.id!==r.outsider).indexOf(p)
     value=pairs[r.index][index<0?5:2+index%3]
    }
   }else if(room.stage==='vote')value=v.arena?.format==='comic'&&Math.random()<.42?-1:pick(v.pool.filter(a=>!a.mine)).num
   else if(room.stage==='bet')value=pick([0,25,50,100])
   else if(level&&replies[r.kind])value=['За пять минут до курантов','Я думал, это на всех','А можно я потом объясню?','Давайте сделаем вид, что так и было'][i]
   else if(replies[r.kind])value=replies[r.kind][r.index][r.playersOrder[i]]
   else if(r.kind==='portrait')value=deer(i)
   else if(r.kind==='chain'){
    if(v.drawing)value=i%2?snowman(i):skater()
    else if(room.stage==='task')value=['Курьер тормозит на коньках об дверь','Сосед пробует сауну на балконе','Друг поехал за льдом на каток','Новый владелец квартиры включает все батареи'][i]
    else value=['Кто-то слишком близко сел к батарее','Олень сдаёт экзамен по параллельной парковке','Снеговик переехал в Сочи','Фигурист опаздывает на свою свадьбу'][i]
   }else if(room.stage==='caption')value=level?caption[i]:artScenes[r.index][2][i]
   else if(r.artist)value=level?skater():artScenes[r.index][1]()
   else if(r.opts)value=Math.random()<.53?r.correct:pick([0,1,2,3].filter(n=>n!==r.correct))
   else if(r.kind==='draw')value=scene(level?13:r.scene,i)
   else throw new Error('Нет тестового ответа для '+r.kind)
   call('send',{value},p.key)
  }
 }
 function step(delta){
  remember()
  if(!room.paused&&(room.due||room.stage==='upload')){
   const ms=delta*speed;clock+=ms;elapsed+=ms
   fillBots()
   if(tick(room,clock)){elapsed=0;remember()}
  }
  return state()
 }
 function refresh(samePhoto=false){
  const r=room.deck[room.idx]
  if(!r||r.finale||room.stage!=='task'||room.paused)return
  let next
  if(r.kind==='meme'&&!samePhoto){
   const photoIndex=choose('photos',photos)
   next={...r,photoIndex,photo:photos[photoIndex]}
  }else if(pools[r.kind]){
   next=rehearsalRound(r,room,choose)
   if(r.kind==='odd')next.outsider=pick(room.players).id
  }else return
  plan?.refresh(room.idx,next);room.deck[room.idx]=next;room.idx--
  startRound(room,clock);elapsed=0
 }
 function command(action,value){
  if(action!=='jump'&&action!=='speed')remember()
  if(action==='send')call('send',{value},'me',room.film&&room.stage==='upload'?value?.image:null)
  else if(action==='refresh')refresh(value==='prompt')
  else if(action==='speechReady'&&value===room.turn&&room.speechPending){call('speechReady',{},'screen');elapsed=0}
  else if(action==='pause')call('pause')
  else if(action==='replay')call('replay')
  else if(action==='speed'&&[1,2,5].includes(value))speed=value
  else if(action==='skip'&&(room.due||room.stage==='upload')&&!room.paused){
   fillBots(true);call('skip',{},'screen');elapsed=0
  }else if(action==='jump'&&(deck[value]||value===deck.length)){
   // Starting a new test from a chosen round clears the old scoreboard.
   plan?.reset(value);active=-1;room.quotes=[]
   room.previous={};room.best={};room.players.forEach(p=>{p.stats={};p.points=deck[value]?.finale?600:0});room.idx=value-1
   room.deck=deck.map(r=>({...r}));startRound(room,clock);elapsed=0
  }
  if(action!=='speed')remember()
  return state()
 }
 return {state,step,command,kinds:deck.map(r=>r.kind)}
}
function deer(i){
 const {line,oval,paths}=paper(i)
 const c=i%3,x=220+12*i
 oval(x,196,86+i*8,90,c,11)
 for(let sign of [-1,1]){
  const a=x+sign*50
  line(c,11,a,120,a+sign*40,65,a+sign*44,18)
  line(c,11,a+sign*40,65,a+sign*88,49,a+sign*90,23)
  oval(x+sign*35,170,15+i,20);oval(x+sign*35,177,6,6,0,11)
 }
 oval(x,210,29+i*4,17,1,22)
 line(0,5,x-30,244,x,254-i*6,x+30,243)
 return paths
}

// Small hand-drawn examples for the same prompts used in a real room.
function scene(index,i){
 const {line,oval,paths}=paper(i)
 const c=[5,4,1,6][i],x=186+21*i
 const rect=(l,t,w,h,ink=0)=>line(ink,5,l,t,l+w,t,l+w,t+h,l,t+h,l,t)
 if(index===13){
  rect(57,31,377,226);rect(38,257,413,19)
  for(let j=0;j<4;j++)rect(71+j*58,42,49,39,5)
  oval(x,178,93,67,c,11)
  for(let a of [-1,1]){
   line(c,11,x+a*80,149,x+a*79,82,x+a*35,118)
   oval(x+a*43,160,20,19);line(0,11,x+a*43,154,x+a*43,164)
   for(let j=0;j<3;j++)line(0,5,x+a*52,193+j*5,x+a*130,173+j*22)
  }
  line(1,11,x-9,184,x,193,x+9,184,x-9,184)
  oval(389,221,17,17,1,11)
 }else if(index===18){
  rect(201,14,76,69,0);oval(239,49,25,24);line(0,11,229,49,229,50);line(0,11,249,49,249,50)
  for(let j=0;j<3;j++){
   let l=59+151*j+i*8,y=132+((i+j)%3)*23
   rect(l,y,47,85,c);rect(l+6,y+11,34,52);line(1,5,l+11,y+56,l+35,y+56)
   line(0,5,l+22,y+85,l+22,y+106,l+56,y+106,219+j*17,104,219+j*17,89)
  }
 }else{
  oval(240,166,200,112,5,11)
  line(5,11,43,179,187,172,267,166,435,170)
  for(let j=0;j<4;j++){
   let l=95+j*93,top=120+((j+i)%2)*10
   line(c,11,l,top+24,l,194,l-25,232,l,194,l+24,232)
   line(c,5,l-30,199,l,top+41,l+22,top+54,l+30,top+46)
   oval(l,top,21,24,0)
   line(0,5,l-10,top,l-6,top,l+6,top,l+10,top)
  }
  line(1,11,155,296,235,218,302,300)
  oval(230,189,42,38,1,11)
 }
 return paths
}

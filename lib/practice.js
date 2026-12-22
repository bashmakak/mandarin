import {media} from '../lib/media.js'
import {pairs} from './double-prompts.js'
import {dealQuestion} from './newyear.js'
import {jokes,sketches,dubbing,charges,memeTasks,advice,photos,quiz,puzzles,relayTasks} from './prompts.js'
import {create,act,tick,view,startRound,sampler} from './game.js'

// The rehearsal uses the same player actions, anonymisation and scoring as an online room.
export const bots=[['Борода 3000',0],['Снежка',1],['Жора',2],['Батон',9]]
// Scripted replies follow the corresponding live prompts.
const replies={
 joke:{
  0:['…сколько тогда стоила однушка.','…где я припарковал велосипед. Он до сих пор не со мной.','…на каком моменте я решил, что мне идёт чёлка.','…кто у меня в друзьях. Родители допрашивают, как мы познакомились.'],
  5:['Сдача будет?','Продли автоматически','Пробный период','Без обид'],
  6:['Если под дверью будут спрашивать Игоря, скажите, что я умер.','Заберите, пожалуйста, и меня.','Скиньте ссылку на вашу клининговую компанию. Я здесь вырос, паркета не помню.','Покажите на видео, как вы включили горячую воду.'],
  13:['Такси от кровати до кухни','Сдаём свою очередь в примерочную','Сдавать собаку для сложных расставаний','Люди платят, мы отменяем встречи'],
  14:['Я уже внизу. Выходить или опять подождать?','Сначала всё было горячее.','Я вообще-то просил без лука.','Скажите честно, вы сейчас ещё к кому-то заедете?'],
  24:['Спасатели впервые попросили не перезванивать, они уже в чате','Спасатели впервые остались доиграть','Спасатели впервые узнали адрес по смеху','Спасатели впервые вынесли не людей, а колонку'],
  31:['Старшие ушли. Пароли у них.','У нас один стул, но мы по очереди.','Все одного возраста. Даже у директора сегодня первая работа.','После шести вечера нам тоже не с кем общаться.'],
  45:['…замену масла у курьера?','…ведущего? Это мой отец.','…первый взнос за ресторан?','…такси, на котором я за вами и приехал?']
 },
 dub:{
  0:['Скажите им, вы пока с другой стороны дома.','Если хотите, я сейчас в домофон голосом пошумлю.','Отлично, а я тогда кого везу?','Я тоже сказал жене, что последний заказ. Уже второй день.'],
  2:['Обратно пойдём — уже торт вынесут.','Вон теперь я жениха узнаю. Нам налево.','Перестаньте брать у них по бокалу каждый круг.','Так, здесь прямо. Я сейчас у своего свидетеля уточню.'],
  4:['Тебе уже форму по размеру подобрали.','Я не закрыл. Знал, что за пакетом вернёшься.','Хлеб. Ты в прошлый раз просил тебе напомнить.','На выходе меня смени, я тоже за молоком.'],
  6:['Коллеги, надо брать вторую. Я скинусь за соус.','Свою я бы не доел.','Я просто освобождал место для кетчупа.','А вы заметили, что раньше сюда больше клали?']
 },
 advice:{
  1:['Оформите ему гостевой пропуск в другой зал.','Спроси, как бы он назвал сына в честь себя.','Предложи скинуть ему рубль по номеру телефона.','Вызови его к администратору. Пусть она тоже помучается.'],
  6:['Всё, бронирую караоке. С каждого по восемь тысяч.','Давайте тогда у меня. Кто первый приедет, разбудите.','Вам тоже пришло приглашение? Я скинул его маме, она уже едет.','Раз уж все соберёмся, захватите шуруповёрт. Я переезжаю.'],
  10:['Подать руку ещё раз и сказать «А, знакомые лица!»','Проводить его до дома. Даже если ты уже у своего.','Обогнать бегом, придержать ему дверь и снова попрощаться.','Сказать «Так, а теперь покажу, как я обычно хожу».']
 },
 court:{
  0:['На заднем плане ещё строят дом, куда я уже успел переехать.','Сегодня альбом скинул. В нём обложка и условия подписки.','За это время у двух людей на фото сменилась фамилия. Дважды.','Он вчера спросил, кто из нас тогда был в красном. У нас был красный дресс-код.'],
  8:['Храп идеально совпал со звуком запуска приставки.','На вопрос «перемотать?» ответил «я уже у подъезда».','Зато когда мы выключили, он сказал «я смотрю».','Досмотрел у него на плече. Есть фото с отпечатком на щеке.'],
  9:['Пакет у двери, пуховика нет.','Скинул фото бака из архива. Там ещё июль.','На записи из лифта нажал «первый» и перекрестился.','Он до сих пор в чате пишет «не закрывайте».']
 },
 meme:{
  0:['Мам, я у тебя в прямом эфире?','Мы не туда скинули. Там рабочий чат.','Ваша подписка успешно продлена на год.','А ты до сих пор возле старого входа?'],
  2:['Я через пять минут после «мне без разницы, где есть».','Я через пять минут после покупки абонемента на семь утра.','Я через пять минут после «вам идти тут прямо».','Я через пять минут после того, как сам попросил честный ответ.'],
  7:['Когда вы договорились по одной серии и услышали мусоровоз.','Когда вы договорились не обсуждать это, а он принёс проектор.','Когда вы договорились встретиться посередине и оба остались дома.','Когда вы договорились без пафоса и приехала карета.'],
  8:['Можешь говорить, я уже один.','Да я рядом, тут пройти буквально.','Слушай, по поводу вчера…','Алло. Только не кричи, я объясню.'],
  11:['Местный житель прочёл условия, с которыми согласился в мае','Встреча выпускников впервые обошлась без вопроса про работу','Курьер всё-таки нашёл второй корпус','Компания, обещавшая не выкладывать фото, нарушила договор']
 }
}
const caption=['Первый день после покупки абонемента.','Когда друзья сказали, что на месте всё покажут.','В описании было «пять минут пешком».','Я уверенно иду на встречу, которую сам забыл отменить.']
const pools={joke:jokes,dub:dubbing,court:charges,meme:memeTasks,advice}
function rehearsalRound(r,room,choose){
 if(r.kind==='portrait')return {...r,detectives:[room.players[0].id],target:room.players[3].id}
 if(r.kind==='artist')return {...r,artist:room.players[2].id,text:'Олень впервые встал на коньки'}
 if(r.kind==='draw'){
  const scenes=[13,18,30],index=scenes[choose('testArt',scenes)]
  return {...r,index,text:sketches[index],voice:'ndraw'+index}
 }
 if(!replies[r.kind])return r
 const indexes=Object.keys(replies[r.kind])
 const index=indexes[choose('test'+r.kind,indexes)],item=pools[r.kind][index]
 const out={...r,index,voice:'n'+r.kind+index,text:r.kind==='dub'?item[1]:item}
 if(r.kind==='dub')out.face=item[0]
 if(r.kind==='court')out.defendant=room.players[0].id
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
export function practice(nick='Ты',icon=3,mode='mix',level=null){
 const room=create('ТЕСТ','screen')
 let name=Array.from(nick.trim()).slice(0,16).join('')||'Ты'
 if(bots.some(([n])=>n.toLowerCase()===name.toLowerCase()))name='Ты'
 const call=(action,data={},key='me',image=null)=>act(room,{key,action,turn:room.turn,...data},clock,clock,image)
 let clock=0,elapsed=0,speed=1
 call('join',{name,icon:[3,4,5,6,7,8,10,11].includes(icon)?icon:3})
 bots.forEach(([name,icon],i)=>call('join',{name,icon},'bot'+i))
 call('mode',{mode});if(!['film','odd'].includes(mode))call('length',{length:14});if(level)call('level',{level});call('start')
 const seen=new Set(),choose=sampler(room)
 const deck=level||mode==='film'||mode==='odd'?room.deck.slice():room.deck.filter(r=>{
  if(r.finale)return true
  if(seen.has(r.kind))return false
  seen.add(r.kind);return true
 }).map(r=>rehearsalRound(r,room,choose))
 // Sample answers in the rehearsal bank follow the original prompt order.
 for(const r of deck)if(r.kind==='odd')[r.text,r.other]=pairs[r.index]
 if(mode==='film')for(const r of deck)if(r.single)r.owner=room.players[0].id
 room.length=deck.length;room.deck=deck.map(r=>({...r}))
 const state=()=>({...view(room,'me',clock),speed,practice:true})
 function fillBots(all=false){
  if(room.paused||['air','show','final'].includes(room.stage))return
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
     const asset=media+'photos/'+photos[(room.idx*5+i)%photos.length]+'.jpg'
     call('send',{value:{truth:'Мы промахнулись дверью и попали на чужой корпоратив',target:p.id}},p.key,asset)
     continue
    }
    if(v.stage==='write')value=['Нас попросили просто подержать дверь','На фото уже пятый дубль','Так мы узнали, что в отеле два банкета','Я сказал, что умею парковаться'][i]
    if(v.stage==='identify')value=pick(room.players.filter(x=>x.id!==p.id)).id
    if(v.stage==='vote')value=pick(v.pool.filter(a=>!a.mine)).num
    call('send',{value},p.key);continue
   }
   if(r.kind==='odd'){
    if(room.stage==='vote'){
     const choices=room.pool.filter(a=>a.id!==p.id)
     value=(Math.random()<.42&&choices.find(a=>a.id===r.outsider)||pick(choices)).num
    }else{
     const index=room.players.slice(1).filter(x=>x.id!==r.outsider).indexOf(p)
     value=pairs[r.index][index<0?5:2+index%3]
    }
   }else if(room.stage==='vote')value=pick(room.pool.filter(a=>a.id!==p.id)).num
   else if(room.stage==='bet')value=pick([0,25,50,100])
   else if(room.stage==='verdict')value=pick([0,1])
   else if(level&&replies[r.kind])value=['За пять минут до курантов','Я думал, это на всех','А можно я потом объясню?','Давайте сделаем вид, что так и было'][i]
   else if(replies[r.kind])value=replies[r.kind][r.index][i]
   else if(r.kind==='portrait')value=deer(i)
   else if(r.kind==='chain'){
    if(v.drawing)value=i%2?snowman(i):skater()
    else if(room.stage==='task')value=['Курьер тормозит на коньках об дверь','Сосед пробует сауну на балконе','Друг поехал за льдом на каток','Новый владелец квартиры включает все батареи'][i]
    else value=['Кто-то слишком близко сел к батарее','Олень сдаёт экзамен по параллельной парковке','Снеговик переехал в Сочи','Фигурист опаздывает на свою свадьбу'][i]
   }else if(room.stage==='caption')value=caption[i]
   else if(r.artist)value=skater()
   else if(r.opts)value=Math.random()<.53?r.correct:pick([0,1,2,3].filter(n=>n!==r.correct))
   else if(r.kind==='draw')value=scene(level?13:r.index,i)
   else throw new Error('Нет тестового ответа для '+r.kind)
   call('send',{value},p.key)
  }
 }
 function step(delta){
  if(!room.paused&&(room.due||room.stage==='upload')){
   const ms=delta*speed;clock+=ms;elapsed+=ms
   fillBots()
   if(tick(room,clock))elapsed=0
  }
  return state()
 }
 function refresh(samePhoto=false){
  const r=room.deck[room.idx]
  if(!r||r.finale||room.stage!=='task'||room.paused)return
  let next
  if(r.kind==='odd')next=dealQuestion(choose,pick(room.players))
  else if(r.kind==='meme'&&!samePhoto)next={...r,photo:photos[choose('photos',photos)]}
  else if(r.opts){
   const bank=r.kind==='quiz'?quiz:puzzles,n=choose(r.kind,bank)
   const [text,answer,b,c,d,why]=bank[n]
   const opts=[b,c,d],correct=Math.floor(Math.random()*4)
   opts.splice(correct,0,answer)
   next={...r,text,opts,correct,why,voice:'n'+r.kind+n}
  }else if(r.kind==='chain'){
   const n=choose('chain',relayTasks)
   next={...r,text:relayTasks[n],voice:'nchain'+n}
  }else if(replies[r.kind]||r.kind==='draw')next=rehearsalRound(r,room,choose)
  else return
  room.deck[room.idx]=next;deck[room.idx]={...next};room.idx--
  startRound(room,clock);elapsed=0
 }
 function command(action,value){
  if(action==='send')call('send',{value},'me',room.film&&room.stage==='upload'?value?.image:null)
  else if(action==='refresh')refresh(value==='prompt')
  else if(action==='pause')call('pause')
  else if(action==='replay')call('replay')
  else if(action==='speed'&&[1,2,5].includes(value))speed=value
  else if(action==='skip'&&(room.due||room.stage==='upload')&&!room.paused){
   fillBots(true);call('skip',{},'screen');elapsed=0
  }else if(action==='jump'&&(deck[value]||value===deck.length)){
   // Starting a new test from a chosen round clears the old scoreboard.
   room.best={};room.players.forEach(p=>{p.stats={};p.points=deck[value]?.finale?600:0});room.idx=value-1
   room.deck=deck.map(r=>({...r}));startRound(room,clock);elapsed=0
  }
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

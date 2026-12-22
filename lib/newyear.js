import {pairs} from './double-prompts.js'
export function dealQuestion(next,player){
 const index=next('odd',pairs)
 const [text,other]=pairs[index]
 return {kind:'odd',text,other,index,outsider:player.id}
}
export function questionView(s,base,pl){
 const r=s.deck[s.idx],show=s.stage==='show',vote=s.stage==='vote'
 return {...base,question:show?r.text:pl?(pl.id===r.outsider?r.other:r.text):null,
  other:show?r.other:undefined,oddId:show?r.outsider:undefined,contested:show?s.contested:undefined,
  pool:vote||show?s.pool.map(({id,data,num,vote})=>({num,data,mine:id===pl?.id,author:show?id:undefined,votes:show?vote:undefined})):[]}
}
export function scoreQuestion(s,r){
 const suspect=s.pool.find(a=>a.id===r.outsider)
 const votes=Object.entries(s.votes)
 for(const a of s.pool)a.vote=votes.filter(([,num])=>num===a.num).length
 const award=(id,amount)=>{
  if(!amount)return
  const p=s.players.find(x=>x.id===id)
  p.points+=amount;s.gains[id]=amount;p.stats.wins=(p.stats.wins||0)+1
 }
 if(!s.contested||!suspect)return
 for(const [id,num] of votes)if(num===suspect.num)award(id,200)
 award(r.outsider,100*votes.filter(([id,num])=>id!==r.outsider&&num!==suspect.num).length)
}

const first=[
 ['Дорогие друзья! Уходящий год запомнится нам тем, как мы','впервые собрались в тот день, который выбрали в чате'],
 ['Дорогие друзья! В этом году мы наконец-то','узнали, кто из нас пишет «уже еду» из душа'],
 ['Дорогие друзья! Признаюсь, ещё в январе я не думал, что мы','научимся вызывать такси до того, как сядет последний телефон']
]
const middle=[
 ['Благодаря @ мы впервые','успели на поезд раньше проводника'],
 ['К сожалению, мы так и не смогли','разделить одну пиццу на восемь человек без линейки'],
 ['Я хочу лично поблагодарить всех, кто','не дал мне купить лошадь после второй песни'],
 ['Особенно трогательно было видеть, как @','поздравляет с праздником курьера через глазок'],
 ['После долгих споров мы всё-таки решили','оставить ёлку до следующего декабря'],
 ['По многочисленным просьбам с первого января мы перестаём','скидывать кружочки из караоке в семейный чат'],
 ['У нас появилась прекрасная традиция —','встречать рассвет в очереди за шаурмой'],
 ['Именно тогда я понял, зачем нам','семь разных соусов к одной картошке'],
 ['А тому, кто сейчас сидит ближе всех к двери, я желаю','хотя бы раз за вечер поесть горячего'],
 ['Пользуясь случаем, хочу вернуть @','контейнер, который всё лето лежал у меня в багажнике'],
 ['Пусть никто никогда не узнает, почему мы','вызвали два такси для одного торта'],
 ['Если бы мне дали ещё одну попытку, я бы','сначала проверил, включён ли микрофон'],
 ['И пусть в учебниках истории напишут, что именно мы','смогли пожарить шашлык с помощью фена'],
 ['Глядя на этот стол, я понимаю, что пора','покупать второй холодильник'],
 ['Давайте поднимем бокалы за тех, кто','помнит, где мы оставили первый торт'],
 ['Впервые за много лет @ по собственной инициативе','отправляет один смайлик вместо трёхминутного голосового']
]
const last=[
 ['И пусть в новом году у каждого из нас будет','человек, который умеет закрывать раскладной диван'],
 ['А в новом году я торжественно обещаю','перестать говорить «давайте без подарков» после того, как все купили подарки'],
 ['От всего сердца желаю вам однажды проснуться и обнаружить, что','посуду уже кто-то помыл']
]
export function makeAddress(s,shuffle,next){
 const members=shuffle(s.players),names=shuffle(members)
 const pieces=[first[next('intro',first)],...Array.from({length:members.length-2},()=>middle[next('bridge',middle)]),last[next('outro',last)]]
 return pieces.map(([text,example],i)=>({id:members[i].id,text:text.replace('@',()=> 'игрок «'+names[i].name+'»').replace('Благодаря игрок «','Благодаря игроку «').replace('вернуть игрок «','вернуть игроку «'),example}))
}
export function scriptFor(s){
 const parts=[]
 for(const piece of s.address){
  const value=s.ans[piece.id]
  if(!value)continue
  let lead=piece.text
  if(!parts.length&&!lead.startsWith('Дорогие друзья!'))lead='Дорогие друзья! '+lead
  const answer=value+(/[.!?…]$/u.test(value)?'':'.')
  const number=parts.length/2+1
  parts.push({number,lead,seconds:Math.ceil(lead.length/13)+(lead.includes('игрок')?3:2)})
  parts.push({number,lead,answer,seconds:Math.max(4,Math.ceil(answer.length/11)+2)})
 }
 if(parts.length)parts.push({number:parts.length/2+1,lead:'С Новым годом, дорогие друзья! Ваш Дед Мороз.',closing:true,seconds:9})
 if(parts.length)parts.unshift({entrance:true,number:0,seconds:5})
 return parts
}
export function broadcastView(s,t){
 const cue=s.script[s.cue]
 return {cue,totalParts:(s.script.length+(s.script[0].entrance?0:1))/2,cueSecondsLeft:(s.paused?s.left:s.due-t)/1000-s.script.slice(s.cue+1).reduce((a,c)=>a+c.seconds,0)}
}

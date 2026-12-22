import {create,act,view,tick} from '../lib/game.js'
import {practice,snowman} from '../lib/practice.js'
import {validateLevel,levelKinds,isQuiz} from '../lib/levels.js'
import {photos} from '../lib/prompts.js'
import assert from 'node:assert/strict'
const level={title:'Новогодний тест',rounds:[...Object.keys(levelKinds),'joke','quiz'].map(kind=>({kind,text:kind+' @',photo:photos[1],opts:['А','Б','В','Г'],correct:2,why:'Секрет',unknown:true}))}
const clean=validateLevel(level)
assert(!('unknown' in clean.rounds[1]))
for(const broken of [[],[{}],[{kind:'quiz',text:'a',opts:['A','B','C','a'],correct:2}],[{kind:'meme',text:'a',photo:'x'}],Array(22).fill(level.rounds[0])]){
 assert.throws(()=>validateLevel({...level,rounds:broken}))
}
for(const size of [3,5,12]){
 const s=create('TTTTT','tv')
 let t=10
 const call=(key,action,data={})=>act(s,{action,key,turn:s.turn,...data},t)
 const keys=Array.from({length:size},(_,i)=>'guest'+i)
 for(let i=0;i<size;i++)call(keys[i],'join',{name:'Имя'+i,icon:i})
 assert.throws(()=>call(keys[1],'level',{level}))
 call('tv','level',{level})
 assert.equal(view(s,keys[2],t).levelTitle,level.title)
 assert(!JSON.stringify(view(s,keys[1],t)).includes('Секрет'))
 call(keys[0],'start')
 const seen=[]
 for(let n=0;n<100&&s.stage!=='final';n++){
  let tv=view(s,'tv',t)
  if(s.stage==='task'){
   seen.push(tv.kind)
   if(tv.kind==='joke')assert(tv.question.includes('Имя'))
   if(isQuiz(tv.kind))assert.equal(tv.opts[s.deck[s.idx].correct],'В')
  }
  for(let i=0;i<size;i++){
   const v=view(s,keys[i],t)
   assert(!v.custom&&!v.deck)
   if(s.stage!=='show')assert(v.correct===undefined&&v.why===undefined)
   if(!v.eligible)continue
   const value=s.stage==='bet'?0:s.stage==='vote'?v.pool.find(x=>!x.mine).num:v.opts?s.deck[s.idx].correct:v.drawing?snowman(0):'Ответ '+i
   call(keys[i],'send',{value});t++
  }
  t=s.due;tick(s,t)
 }
 assert.equal(s.stage,'final')
 assert.deepEqual(seen,level.rounds.map(r=>r.kind))
 call('tv','again')
 call('tv','mode',{mode:'art'})
 assert.equal(s.length,14);assert.equal(s.custom,undefined)
}
for(const input of [level,{...level,rounds:[level.rounds[0]]},{...level,rounds:level.rounds.slice(0,-2)}]){
 const m=practice('Игрок',2,'mix',input)
 assert.equal(m.kinds.length,input.rounds.length)
 for(let i=0;i<100&&m.state().stage!=='final';i++){
  const v=m.state()
  if(v.eligible&&!v.sent)m.command('send',v.stage==='bet'?0:v.stage==='vote'?v.pool.find(x=>!x.mine).num:v.opts?0:v.drawing?snowman(1):'Проверка')
  m.command('skip')
 }
 assert.equal(m.state().stage,'final')
}
console.log('Levels OK')

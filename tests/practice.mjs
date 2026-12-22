import assert from 'node:assert/strict'
import {practice,snowman} from '../lib/practice.js'
for(let speed of [1,2,5])for(let mode of ['mix','art','fun']){
 const m=practice('Зимний гость',3,mode)
 let s=m.state();assert.equal(s.players.length,5)
 m.command('speed',speed);s=m.command('pause')
 assert.equal(s.left,m.step(10000).left)
 m.command('pause')
 assert.equal(m.step(500).server,500*speed)
 for(let i=0;i<1500;i++){
  s=m.state()
  if(s.stage==='final')break
  if(s.eligible&&!s.sent){
   let value=s.stage==='vote'?s.pool.find(a=>!a.mine).num:s.stage==='bet'?50:s.stage==='guess'?s.players[3].id:s.opts?2:s.drawing?snowman(1):'Это мой ответ'
   const v=m.command('send',value);assert(v.sent)
  }
  if(s.stage==='caption')assert(s.pic.length&&s.eligible)
  if(s.stage==='vote')assert(s.pool.every(a=>!a.author))
  if(s.stage==='show')assert(s.pool.every(a=>a.author))
  m.step(500)
 }
 assert.equal(s.stage,'final')
 for(let k=0;k<m.kinds.length;k++){s=m.command('jump',k);assert.equal(s.idx,k);assert.equal(s.stage,k===m.kinds.length-1?'bet':'task')}
 m.command('jump',0)
 for(let i=0;i<80&&m.state().stage!=='final';i++)m.command('skip')
 assert(m.state().stage==='final')
 console.log(mode,speed,m.kinds.length,'rounds OK')
}

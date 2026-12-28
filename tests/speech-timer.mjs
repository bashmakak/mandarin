import test from 'node:test'
import assert from 'node:assert/strict'
import {create,act,tick,view} from '../lib/game.js'
import {practice} from '../lib/practice.js'
const level={title:'Проверка',rounds:[{kind:'quiz',text:'Сколько мандаринов?',opts:['1','2','3','4'],correct:1}]}
function start(opt=true,l=level){
 const s=create('TEST','screen')
 for(let i=0;i<3;i++)act(s,{key:'p'+i,action:'join',name:'Игрок '+i,icon:i},0)
 act(s,{key:'screen',action:'level',turn:s.turn,level:l},0)
 act(s,{key:'p0',action:'start',turn:s.turn,speechSync:opt},1000)
 return s
}
test('Public question waits; only screen release starts a complete, shared timer',()=>{
 const s=start(),turn=s.turn
 assert(s.speechPending);assert.equal(view(s,'p0',2000).eligible,false)
 assert.throws(()=>act(s,{key:'p0',action:'speechReady',turn},3000),/Только экран/)
 assert.throws(()=>act(s,{key:'p1',action:'send',turn,value:0},3000))
 assert.equal(tick(s,9000),false)
 act(s,{key:'screen',action:'speechReady',turn},9000)
 assert.equal(s.speechPending,undefined);assert.equal(s.due,31000)
 assert.equal(view(s,'p0',9000).eligible,true)
 act(s,{key:'screen',action:'speechReady',turn},9100)
 assert.equal(s.due,31000)
 assert.equal(tick(s,30999),false);assert.equal(tick(s,31000),true)
})
test('Legacy clients and private tasks unchanged; failed client releases on timeout',()=>{
 const a=start(false);assert(!a.speechPending);assert.equal(a.due,23000)
 const b=start();assert.equal(tick(b,26000),true);assert.equal(b.due,48000);assert.equal(b.turn,view(b,'screen',26000).turn)
 const c=start(true,{title:'Секрет',rounds:[{kind:'artist',text:'Нарисуй снеговика'}]})
 assert(!c.speechPending)
})
test('Pause during narration and practice bot timing',()=>{
 const s=start();act(s,{key:'screen',turn:s.turn,action:'pause'},2000)
 assert(!tick(s,40000));act(s,{key:'screen',turn:s.turn,action:'speechReady'},40000);assert(s.paused);assert.equal(s.left,22000)
 act(s,{key:'screen',turn:s.turn,action:'pause'},50000);assert.equal(s.due,72000)
 const m=practice('Тест',3,'mix',level,undefined,true),v=m.state()
 assert(v.speechPending);assert.equal(m.step(1000).speechPending,true)
 const after=m.command('speechReady',v.turn);assert(!after.speechPending);assert.equal(after.due-after.server,22000)
})

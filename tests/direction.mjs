import {test} from 'node:test'
import assert from 'node:assert/strict'
import {direction,sideStage,emotionStart} from '../app/direction.js'

const task={stage:'task',kind:'advice',duration:40,idx:0,players:[]}
const win={...task,stage:'show',duration:16,limit:2,pool:[{votes:11,possible:11,data:'Секунду. '.repeat(9)}]}

test('Actor acknowledges newcomers and ready players, rests only during quiet stretches',()=>{
 const lobby={...task,stage:'lobby'}
 assert.equal(direction(lobby,8,{arrived:.3}),'greet')
 assert.equal(direction(lobby,8),'welcome')
 assert.equal(direction(task,4,{arrived:.2}),'nod')
 assert.equal(direction(task,6,{cheerAge:1}),'laugh')
 assert.equal(direction(task,17),'nap')
 assert.equal(direction(task,17,{talking:true}),'mic')
 assert.equal(direction({...task,shortened:true},17),'mic')
 assert.equal(direction({...task,idx:1},19),'mic')
 assert.equal(emotionStart(task,'nap',17),16)
})
test('Last five seconds, extensions, early finish and untimed photo selection',()=>{
 assert.equal(direction(task,34.9),'mic')
 assert.equal(direction(task,35),'clock')
 assert.equal(direction({...task,duration:50},36,{boostAge:.3}),'rewind')
 assert.equal(direction({...task,duration:50},39,{boostAge:3}),'mic')
 assert.equal(direction({...task,shortened:true},38),'mic')
 assert.equal(direction({...task,stage:'upload',film:true,duration:0},120),'camera')
})
test('Voting stays neutral through suspense, delayed unanimity reaction respects speech',()=>{
 assert.equal(direction({...task,stage:'vote'},4),'inspect')
 assert.equal(direction(win,3.09,{cheerAge:.5}),'drum')
 assert.equal(direction(win,3.2),'glasses')
 assert.equal(direction(win,6,{talking:true}),'glasses')
 assert.equal(direction(win,6,{fallAt:8}),'cheer')
 assert.equal(direction(win,8.2,{fallAt:8}),'tumble')
 assert.equal(direction(win,11,{fallAt:8}),'cheer')
 assert.equal(direction({...win,pool:[{votes:8,possible:11,data:'data:image/png;base64,'+'A'.repeat(65)}]},4),'cheer')
 assert.equal(direction({...win,pool:[]},4),'stare')
 assert.equal(direction({...win,stage:'final'},0),'cheer')
})
test('Full-body stage reserved for the common screen and practice, never covers ballots',()=>{
 for(const mode of [{practice:true},{screen:true}]){
  assert.ok(sideStage({...task,...mode}))
  assert.ok(!sideStage({...task,...mode,stage:'vote'}))
  assert.ok(!sideStage({...task,...mode,arena:{}}))
 }
 assert.ok(!sideStage(task))
 assert.equal(direction({...task,drawing:true},5),'paint')
 assert.equal(direction({...task,kind:'quiz'},5),'think')
})

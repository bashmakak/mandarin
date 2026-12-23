import assert from 'node:assert/strict'
import {publicLines,pageOf} from '../lib/narration.js'
import {createPlaylist} from '../lib/playlist.js'

const state={
 screen:true,stage:'vote',kind:'meme',
 players:[{id:'a',name:'Аня'},{id:'b',name:'Костя'}],
 pool:[{num:0,data:' У меня лапки ',author:'a',votes:2},{num:1,data:'Это снег',author:'b',votes:2},{num:2,data:[[1,2]]}]
}
const answers=[{num:0,text:'У меня лапки'},{num:1,text:'Это снег'}]
for(const kind of ['meme','odd','remix','story','joke','artist','advice','dub']){
 assert.deepEqual(publicLines({...state,kind}),answers)
 assert.deepEqual(publicLines({...state,kind,stage:'task'}),[])
}
assert.deepEqual(publicLines({...state,screen:false}),[])
assert.deepEqual(publicLines({...state,screen:false,practice:true}),answers)
const show={...state,stage:'show'}
assert.deepEqual(publicLines(show).map(a=>a.text),['Аня. У меня лапки','Костя. Это снег'])
assert.deepEqual(publicLines({...show,kind:'story',by:'b'}),[{num:1,text:'Костя. Это снег'}])
assert.deepEqual(publicLines({...show,kind:'odd',oddId:'a'}),[{num:0,text:'Аня. У меня лапки'}])
assert.deepEqual(publicLines({...show,kind:'battle',pool:[{data:null}]}),[])

for(let n=7;n<=12;n++){
 const pool=Array.from({length:n},(_,num)=>({num,data:'Ответ '+num}))
 const order=publicLines({...state,pool})
 assert.equal(new Set(order.map(a=>a.num)).size,n)
 assert.deepEqual(order.slice(0,4).map(a=>pageOf(pool,a.num)),[0,0,0,1])
 for(const a of order)assert(pool.slice(pageOf(pool,a.num)*6,pageOf(pool,a.num)*6+6).some(x=>x.num===a.num))
 assert.equal(pageOf(pool,null),null)
}

let played=0,stopped=0,status
const audio={paused:true,pause(){this.paused=true},play(){this.paused=false;return new Promise(()=>{})},load(){},removeAttribute(){}}
const playlist=createPlaylist(audio,null,v=>status=v)
playlist.active(true)
audio.play=function(){this.paused=false;this.onplaying();return Promise.resolve()}
playlist.retry()
assert(status.playing)
playlist.destroy()
globalThis.window={AudioContext:class{
 state='running'
 createGain(){return {context:this,gain:{cancelScheduledValues(){},setTargetAtTime(){}},connect(){},disconnect(){}}}
 createBufferSource(){return {connect(){},disconnect(){},start(){played++},stop(){stopped++}}}
 async decodeAudioData(){return {duration:60}}
 async close(){}
}}
globalThis.fetch=async()=>new Response('track')
audio.play=()=>Promise.reject({name:'NotAllowedError'})
const blocked=createPlaylist(audio,null,v=>status=v)
blocked.active(true)
await Promise.resolve()
assert(status.blocked)
blocked.retry()
await new Promise(r=>setImmediate(r))
assert(status.playing&&!status.blocked)
assert.equal(played,1)
blocked.retry()
assert.equal(played,1)
blocked.enable(false)
assert.equal(stopped,1)
blocked.destroy()
console.log('Public answer narration, anonymous votes, tied authors, pending and blocked music OK')

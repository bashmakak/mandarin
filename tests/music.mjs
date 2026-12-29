import {media as root} from '../lib/media.js'
import {createPlaylist,songs} from '../lib/playlist.js'
import index from '../media.json' with {type:'json'}
import {statSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {santaLines,lines} from '../lib/lines.js'
import * as p from '../lib/prompts.js'
const files={joke:p.jokes,dub:p.dubbing,draw:p.sketches,quiz:p.quiz,puzzle:p.puzzles,advice:p.advice,meme:p.memeTasks,chain:p.relayTasks}
assert.deepEqual(Object.keys(santaLines).sort(),Object.keys(lines).sort())
for(const key of [...Object.keys(lines),...Object.entries(files).flatMap(([k,a])=>a.map((_,i)=>'n'+k+i))]){
 assert(index['santa/'+key+'.mp3'][0]>1000)
 assert(index['voice/'+key+'.mp3'][0]>1000)
}
// The public build streams the tracks. Verify their actual sizes even in a fresh checkout.
await Promise.all(songs.map(async (_,i)=>{
 const path='music/'+i+'.mp3'
 const size=existsSync('public/'+path)?statSync('public/'+path).size:
  await fetch(root+path,{method:'HEAD'}).then(res=>{assert(res.ok);return Number(res.headers.get('content-length'))})
 assert(size>100000)
 assert.equal(size,index[path][0])
}))
const mem=new Map()
const store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)}
let state,blocked=false,attempts=0
const media={
 paused:true,
 play(){
  attempts++
  if(blocked)return Promise.reject({name:'NotAllowedError'})
  this.paused=false;this.onplaying();return Promise.resolve()
 },
 pause(){this.paused=true;this.onpause?.()},
 removeAttribute(){},load(){}
}
const setup=()=>createPlaylist(media,store,s=>state=s)
const player=setup()
assert.equal(state.volume,.1)
assert.equal(attempts,0)
assert.equal(state.enabled,false)
player.active(true)
player.retry()
assert.equal(attempts,0)
player.enable(true)
assert.equal(attempts,1)
assert.equal(media.src,root+'music/0.mp3')
assert(state.playing)
player.level(.4)
player.duck(true)
for(let i=1;i<=songs.length;i++){
 media.onended()
 assert.equal(media.src,root+'music/'+(i%songs.length)+'.mp3')
 assert.equal(media.volume,.4*.18)
}
player.duck(false);assert.equal(media.volume,.4)
player.enable(false);assert(media.paused)
let total=attempts
player.active(false);player.active(true);player.retry();media.onended()
assert.equal(attempts,total)
player.destroy()
const fresh=setup();fresh.active(true);assert.equal(attempts,total)
assert.equal(state.volume,.4)
blocked=true;fresh.enable(true);await Promise.resolve()
assert(state.blocked)
blocked=false;fresh.retry();assert(state.playing&&!state.blocked)
fresh.select(3);assert.equal(state.index,3)
fresh.active(false);fresh.retry();assert(media.paused)
assert.equal(store.getItem('silent'),'0')
fresh.destroy()
const restored=setup()
assert.equal(state.enabled,true)
restored.destroy()
console.log('Two voices, five tracks, autoplay recovery, next track, loop, ducking, mute and restore OK')

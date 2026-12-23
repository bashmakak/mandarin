import assert from 'node:assert/strict'
import {practice} from '../lib/practice.js'
import {replies} from '../lib/bot-lines.js'
import {jokes,dubbing,memeTasks,advice} from '../lib/prompts.js'
const fresh=()=>{
 const data=new Map()
 return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),data}
}
function start(mode,store){return practice('Секретный ник',3,mode,null,store)}
for(const [mode,count] of [['mix',9],['fun',5],['art',2],['film',5]]){
 const store=fresh()
 const preview=start(mode,store)
 preview.command('speed',2)
 assert.equal(store.data.size,0)
 let prev=null
 for(let cycle=0;cycle<10;cycle++){
  const openers=new Set()
  for(let n=0;n<count;n++){
   const m=start(mode,store)
   assert(!m.kinds.includes('court'))
   if(mode==='mix'||mode==='fun'){
    assert.equal(m.kinds.length,mode==='mix'?13:7)
    assert(m.kinds.every((kind,i)=>kind!==m.kinds[i-1]))
   }
   const v=m.command('jump',0)
   assert.equal(v.kind,m.kinds[0])
   assert(v.eligible)
   assert.notEqual(prev,v.kind)
   prev=v.kind;openers.add(v.kind)
   if(mode!=='film'){
    assert.notEqual(m.kinds.at(-1),m.kinds.at(-2))
    assert.equal(m.command('jump',m.kinds.length-1).stage,'bet')
   }
  }
  assert.equal(openers.size,count)
 }
 assert(![...store.data.values()].join('').includes('Секретный ник'))
 console.log(mode,10*count,'starts, no consecutive repeated opener')
}
for(const [kind,bank] of Object.entries({joke:jokes,dub:dubbing,meme:memeTasks,advice})){
 const store=fresh(),seen=new Set()
 assert.equal(Object.keys(replies[kind]).length,bank.length)
 for(let i=0;i<bank.length;i++){
  const m=start('mix',store)
  const v=m.command('jump',m.kinds.indexOf(kind))
  assert.equal(v.kind,kind)
  assert(!v.question.includes('@'))
  const n=Number(v.voice.slice(kind.length+1))
  assert(!seen.has(n))
  seen.add(n)
  const lines=replies[kind][n]
  assert.equal(new Set(lines).size,4)
  assert(lines.every(l=>l.trim()&&l.length<=96))
  const heard=[]
  for(let stage=m.command('skip');stage.stage!=='show';stage=m.command('skip')){
   if(stage.stage==='vote')heard.push(...stage.pool.map(a=>a.data))
  }
  assert.deepEqual(heard.sort(),[...lines].sort())
 }
 assert.equal(seen.size,bank.length)
 console.log(kind,seen.size,'prompts paired with four matching bot answers')
}
const same=start('mix',fresh()),idx=same.kinds.indexOf('joke')
const voices=Array.from({length:60},()=>same.command('jump',idx).voice)
assert.equal(new Set(voices).size,60)
assert.notEqual(same.command('jump',idx).voice,voices.at(-1))
const oddStore=fresh()
const odd=new Set()
for(let n=0;n<72;n++){
 const m=start('odd',oddStore)
 odd.add(m.command('jump',0).question)
}
assert.equal(odd.size,72)
const art=start('mix',fresh())
const pics=new Set()
for(let i=0;i<5;i++){
 art.command('jump',art.kinds.indexOf('artist'))
 const result=art.command('skip')
 assert(result.pic?.length>0)
 pics.add(JSON.stringify(result.pic))
}
assert.equal(pics.size,5)
const blocked={getItem(){throw Error()},setItem(){throw Error()}}
assert(start('mix',blocked).command('jump',0).eligible)
console.log('Manual restart, 72 odd pairs, five illustrated caption scenes, storage fallback OK')

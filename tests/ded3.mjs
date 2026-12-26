import assert from 'node:assert/strict'
import {phrase,visibleQuestion,unpackAudio} from '../app/ded3.js'
import {shortPauses} from '../public/ded3/pace.js'
import {create,view,act} from '../lib/game.js'
const a=new Float32Array(96000)
a.fill(.4,12000,24000);a.fill(-.3,68000,80000)
const b=shortPauses(a)
assert.ok(b.length<33000)
assert.ok(b.filter(x=>x>0).length===12000&&b.filter(x=>x<0).length===12000)
assert.throws(()=>shortPauses(new Float32Array(10)))
const r={kind:'joke',text:'  Как   дела? '}
assert.equal(phrase(r),'Как дела?')
assert.equal(phrase({...r,text:'@, привет'}),'')
for(const kind of ['odd','portrait','artist','address','film'])assert.equal(phrase({...r,kind}),'')
const s=create('DEMO','tv')
let time=20
const run=(key,action,args={})=>act(s,{key,turn:s.turn,action,...args},time++)
for(let icon=0;icon<12;icon++)run('p'+icon,'join',{icon,name:'Друг '+icon})
run('tv','level',{level:{title:'Проверка',rounds:[r]}})
run('tv','start')
assert.equal(visibleQuestion(view(s,'tv',time)),'Как дела?')
for(let n=0;n<12;n++){
 assert.equal(visibleQuestion(view(s,'p'+n,time)),'')
 run('p'+n,'send',{value:'Секрет '+n})
}
for(const stage of ['vote','perform','reveal','show','final'])assert.equal(visibleQuestion({...view(s,'tv',time),stage}),'')
const bytes=Buffer.alloc(1244)
bytes.write('RIFF');bytes.write('WAVEfmt ',8);bytes.write('data',36)
for(const [i,n] of [[4,1236],[16,16],[20,65537],[24,24000],[28,48000],[32,1048578],[40,1200]])bytes.writeUInt32LE(n,i)
const packed=()=>[{index:0,wav:bytes.toString('base64')}]
assert.equal(unpackAudio([r],packed()).length,1)
bytes[24]=0
assert.deepEqual(unpackAudio([r],packed()),[])
assert.deepEqual(unpackAudio([r],[{index:0,wav:'https://example.invalid'}]),[])

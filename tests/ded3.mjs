import assert from 'node:assert/strict'
import {phrase,visibleQuestion,unpackAudio,speechError} from '../app/ded3.js'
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

assert.match(speechError('memory','build'),/оперативной памяти/)
assert.match(speechError('','build'),/загруженную модель/)
assert.match(speechError('runtime','render'),/озвучке вопроса/)
assert.match(speechError('silent','render'),/сократить вопрос/)

// Simulate an iPhone running out of disk space on the last write. The
// verified bytes are already in memory and should still be used.
const {loadParts}=await import('../public/ded3/loader.js')
const events=[]
const access={
 truncate(){},write(data){return data.length},
 async flush(){throw new Error('quota')},async close(){events.push('closed')}
}
const dir={async getFileHandle(){return {async createSyncAccessHandle(){return access}}}}
const originalFetch=globalThis.fetch
Object.defineProperty(navigator,'storage',{configurable:true,value:{async getDirectory(){return {async getDirectoryHandle(){return dir}}}}})
globalThis.fetch=async()=>{events.push('fetch');return new Response(new Uint8Array(32))}
try{
 const runtime={write_part(){events.push('write')},end_part(){events.push('ready')}}
 await loadParts({runtime,manifest:{parts:[{file:'test',bytes:32,blake3:'test'}]},baseUrl:'https://example.invalid/',parallel:1})
 assert.deepEqual(events,['fetch','write','closed','ready'])
}finally{delete navigator.storage;globalThis.fetch=originalFetch}

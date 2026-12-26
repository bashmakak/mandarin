import assert from 'node:assert/strict'
import {game} from '../server/game.js'
import {validateLevel} from '../lib/levels.js'
import {packLevel,packDraft,parseLevelFile} from '../lib/level-editor.js'
import {assets,pathOf,visiblePhoto,checkLevelPhoto,isLevelPhotoRef,maxLevelPhotoChars,maxLevelRequest} from '../lib/film-storage.js'
import {picture,source} from '../lib/memes.js'
import {practice} from '../lib/practice.js'

const data='data:image/jpeg;base64,'+'/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCAAwAEADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDeoornPFn/AC6f8D/9lr47L8J9dxEcPzWvfXfZN+XY+zxdf6tRdW17f52Ojorzqivq/wDVL/p9/wCS/wD2x4f9vf8ATv8AH/gHotFedUUf6pf9Pv8AyX/7YP7e/wCnf4/8A9ForlPC/wDyFJP+uR/mK6uvmMywP1Cv7Dm5tE72t+rPaweJ+tUvaWsFc54s/wCXT/gf/stdHXOeLP8Al0/4H/7LXXw//wAjGn8//SWYZr/uk/l+aOdooor9VPhgooooA2vC/wDyFJP+uR/mK6uuU8L/APIUk/65H+Yrq6/MeJf9+foj7TJ/92XqwrnPFn/Lp/wP/wBlro6ilt4LjHnQxy7em9QcfnXl5bi1g8TGvJXSv+Ka/U7cZQeIoypJ2vb87nn9Fd5/Z1l/z52//fsf4Uf2dZf8+dv/AN+x/hX2H+tlH/n2/vR8/wD2FU/nRwdFd5/Z1l/z52//AH7H+FH9nWX/AD52/wD37H+FH+tlH/n2/vQf2FU/nRzvhf8A5Ckn/XI/zFdXUMVrbwMWigijYjGUQA4qavk81x0cdiHWirKyPdwOGeGpezbuf//Z'
const level={title:'Своя фотография',rounds:[{kind:'meme',text:'Подпиши кадр',photo:data},{kind:'meme',text:'Другой раунд',photo:data}]}
const pk='test-key',tv='a'.repeat(40),guests=['b','c','d'].map(c=>c.repeat(40)),outsider='e'.repeat(40)
class FakeDb{
 rooms=new Map();images=new Map();puts=0;fail=false;conflict=false
 async cleanup(){}
 async create(row){if(this.rooms.has(row.code))return false;this.rooms.set(row.code,structuredClone(row));return true}
 async read(code){return structuredClone(this.rooms.get(code))}
 async update(code,revision,patch){if(this.conflict){this.conflict=false;return false}const r=this.rooms.get(code);if(r.revision!==revision)return false;this.rooms.set(code,{...r,...structuredClone(patch)});return true}
 async put(path,bytes){this.puts++;if(this.fail)throw Error('Storage unavailable');this.images.set(path,bytes)}
 async get(path){return this.images.get(path)}
 async remove(paths){for(const p of paths)this.images.delete(p)}
}
const db=new FakeDb()
const call=(o,adapter=db)=>game(new Request('https://example.test/game',{method:'POST',headers:{apikey:pk,'Content-Type':'application/json'},body:JSON.stringify(o)}),adapter,pk)
const json=async o=>{const r=await call(o);assert.equal(r.status,200,await r.clone().text());return r.json()}
assert.deepEqual(validateLevel(level),level);assert.equal(packLevel(level).version,2)
assert.deepEqual(parseLevelFile(JSON.stringify(packLevel(level))).level,level)
assert.equal(packDraft(level).version,2);assert.equal(parseLevelFile(JSON.stringify(packDraft(level))).level.rounds[0].photo,data)
assert.equal(picture(data),data);assert.equal(source(data),undefined)
assert(checkLevelPhoto(data).length>100)
for(const photo of ['https://example.com/photo.jpg','data:image/svg+xml;base64,eA==','level:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','data:image/jpeg;base64,xxxx','data:image/jpeg;base64,'+'A'.repeat(maxLevelPhotoChars)])assert.throws(()=>validateLevel({...level,rounds:[{...level.rounds[0],photo}]}))
const rehearsal=practice('Тест',3,'mix',level);rehearsal.command('jump',0);assert.equal(rehearsal.state().photo,data)
const lobby=await json({action:'create',key:tv,level})
const code=lobby.code,row=db.rooms.get(code),id=row.data.custom.rounds[0].photo
assert(isLevelPhotoRef(id));assert.equal(row.data.custom.rounds[1].photo,id);assert.equal(db.puts,1);assert.equal(db.images.size,1);assert(!JSON.stringify(row.data).includes('data:image/'));assert(!JSON.stringify(lobby).includes(id))
assert.equal((await call({action:'photo',key:tv,code,id})).status,403)
assert.equal((await call({action:'photo',key:outsider,code,id})).status,403)
for(let i=0;i<guests.length;i++)await json({action:'join',key:guests[i],code,name:'Игрок '+i,icon:i})
const curr=await json({action:'read',key:tv,code})
const bad={...level,rounds:[{...level.rounds[0],photo:id}]}
assert.equal((await call({action:'level',key:tv,code,turn:curr.turn,level:bad})).status,400)
const before=db.puts;assert.equal((await call({action:'level',key:guests[1],code,turn:curr.turn,level})).status,400);assert.equal(db.puts,before)
db.conflict=true
const replaced=await json({action:'level',key:tv,code,turn:curr.turn,level})
assert.equal(db.puts,before+1);assert.equal(db.images.size,1);assert(!db.images.has(pathOf(id)))
const id2=db.rooms.get(code).data.custom.rounds[0].photo
await json({action:'start',key:tv,code,turn:replaced.turn})
const state=await json({action:'read',key:guests[1],code})
assert.equal(state.photo,id2);assert(visiblePhoto(state,id2))
const pic=await call({action:'photo',key:guests[1],code,id:id2});assert.equal(pic.status,200)
assert.deepEqual(new Uint8Array(await pic.arrayBuffer()),checkLevelPhoto(data))
assert.equal((await call({action:'photo',key:outsider,code,id:id2})).status,403)
assert.equal((await call({action:'photo',key:guests[1],code,id:'level:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'})).status,403)
assert.equal(assets(db.rooms.get(code).data).length,1)
// Switching to standard mode in a different lobby removes its file but never another room's.
const second=await json({action:'create',key:outsider,level})
const secondId=db.rooms.get(second.code).data.custom.rounds[0].photo
assert.equal((await call({action:'photo',key:outsider,code:second.code,id:id2})).status,403)
await json({action:'mode',key:outsider,code:second.code,turn:second.turn,mode:'mix'});assert(!db.images.has(pathOf(secondId)));assert(db.images.has(pathOf(id2)))
const failed=new FakeDb();failed.fail=true
assert.equal((await call({action:'create',key:tv,level},failed)).status,400);assert.equal(failed.images.size,0);assert.equal(failed.rooms.size,0)
assert.equal((await call({action:'create',key:tv,level:{...level,title:'a'.repeat(maxLevelRequest)}})).status,400)
console.log('Custom JPEG: v2 file, local rehearsal, authorized private storage, deduplication, CAS retry, cross-room denial, cleanup, request limit OK')

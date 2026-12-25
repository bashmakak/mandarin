import assert from 'node:assert/strict'
import {levelKinds,validateLevel} from '../lib/levels.js'
import {photos} from '../lib/prompts.js'
import {freshRound,blankLevel,bankRounds,templateLevel,roundIssues,levelIssues,levelWarnings,packLevel,packDraft,parseLevelFile,unpackDraft,bulkRounds,readLibrary,persistDraft,commitDraft,savedPrefix,draftPrefix} from '../lib/level-editor.js'
class Storage {
 data=new Map()
 get length(){return this.data.size}
 key(i){return [...this.data.keys()][i]??null}
 getItem(k){return this.data.get(k)??null}
 setItem(k,v){this.data.set(k,String(v))}
 removeItem(k){this.data.delete(k)}
}
for(const kind of Object.keys(levelKinds)){
 const bank=bankRounds(kind)
 assert(bank.length,kind)
 for(const r of bank)assert.deepEqual(roundIssues(r),[])
}
for(const n of [7,14,21]){
 const l=templateLevel(n)
 assert.equal(l.rounds.length,n)
 assert.deepEqual(levelIssues(l),[])
 assert.deepEqual(parseLevelFile(JSON.stringify(packLevel(l))).level,validateLevel(l))
}
const empty=blankLevel()
assert(levelIssues(empty).length>=2)
assert.deepEqual(parseLevelFile(JSON.stringify(packDraft(empty))),{draft:true,level:empty})
assert.throws(()=>packLevel(empty))
assert.throws(()=>parseLevelFile('nonsense'))
assert.throws(()=>parseLevelFile('{"format":"mandarin-level","version":2}'))
assert.throws(()=>unpackDraft({title:'x',rounds:[{kind:'meme',text:'Hi',photo:'https://example.com/image.jpg'}]}))
assert.throws(()=>unpackDraft({title:'x',rounds:[{kind:'quiz',text:'Hi',opts:['a','b']}]}))
const broken={...freshRound('quiz'),opts:['Елка','Ёлка','','нет']}
assert(roundIssues(broken).some(e=>e.field==='opts'))
assert(roundIssues(broken).some(e=>e.field==='opts2'))
assert(roundIssues(broken).some(e=>e.field==='correct'))
assert(roundIssues(freshRound('meme')).some(e=>e.field==='photo'))
assert(levelWarnings({title:'x',rounds:Array(3).fill({...freshRound(),text:'@ встретил @'})}).length>=3)
assert.equal(bulkRounds('draw','  Задание 1\n\nЗадание 2\r\n').length,2)
assert.throws(()=>bulkRounds('draw','я'.repeat(151)))
const quiz=bulkRounds('quiz','Вопрос?\nA) Один\nB) Два\nC) Три\nD) Четыре\nОтвет: B\nПояснение: Это два')
assert.equal(quiz[0].correct,1);assert.deepEqual(roundIssues(quiz[0]),[])
assert.throws(()=>bulkRounds('quiz','Вопрос?\nA) Один\nB) Один\nC) Три\nD) Четыре\nОтвет: B'))
assert.throws(()=>bulkRounds('quiz','Вопрос?\nA) Один\nB) Два\nC) Три\nD) Четыре\nОтвет: X'))
const st=new Storage()
const level={title:'Сохранённый',rounds:[{kind:'meme',text:'Шутка',photo:photos[0]}]}
const oldKey=savedPrefix+'old',oldRaw=JSON.stringify({time:1,level})
st.setItem(oldKey,oldRaw)
let draft=persistDraft(st,{key:null,raw:null,target:oldKey,base:oldRaw,index:0,level:empty},()=>draftPrefix+'a')
assert.equal(readLibrary(st).saved.length,1)
assert.equal(readLibrary(st).drafts.length,1)
assert.deepEqual(readLibrary(st).drafts[0].level,empty)
assert.equal(st.getItem(oldKey),oldRaw)
draft=persistDraft(st,{...draft,level:{...empty,title:'Незаконченный'}})
assert.equal(readLibrary(st).drafts[0].level.title,'Незаконченный')
const newLevel={title:'Изменённый',rounds:level.rounds}
const cooked=commitDraft(st,{...draft,level:newLevel})
assert.equal(cooked.key,oldKey);assert.equal(readLibrary(st).drafts.length,0);assert.equal(readLibrary(st).saved[0].level.title,'Изменённый')
// A concurrent edit of the original creates a new copy rather than overwriting.
const base=st.getItem(oldKey)
let d=persistDraft(st,{key:null,raw:null,target:oldKey,base,index:0,level:newLevel},()=>draftPrefix+'b')
st.setItem(oldKey,JSON.stringify({time:2,level:{...level,title:'В другой вкладке'}}))
const copy=commitDraft(st,d,()=>savedPrefix+'copy')
assert(copy.conflict);assert.equal(readLibrary(st).saved.length,2)
assert.equal(JSON.parse(st.getItem(oldKey)).level.title,'В другой вкладке')
// A concurrent edit of the draft creates a separate draft too.
let one=persistDraft(st,{key:null,raw:null,target:null,base:null,index:0,level:empty},()=>draftPrefix+'c')
st.setItem(one.key,JSON.stringify({time:1,level:{...empty,title:'Другой черновик'},index:0}))
const two=persistDraft(st,{...one,level:newLevel},()=>draftPrefix+'d')
assert(two.conflict);assert.notEqual(two.key,one.key)
assert.equal(readLibrary(st).drafts.length,2)
console.log('Level editor: bank, templates, validation, bulk import, v1 export, unfinished drafts, concurrent edits OK')

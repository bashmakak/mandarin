import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {cues} from '../lib/cues.js'
import {newPrompt,promptAudio} from '../app/prompt-audio.js'
import {jokes,advice,dubbing,memeTasks,photos,legacyPhotos} from '../lib/prompts.js'
import {replies} from '../lib/bot-lines.js'
import {picture,source,templates} from '../lib/memes.js'
import {validateLevel} from '../lib/levels.js'
import {practice} from '../lib/practice.js'
const level=photo=>validateLevel({title:'Частный уровень',rounds:[{kind:'meme',photo,text:'Подпись'}]})
const images=new Set()
for(const id of photos){
 const img=readFileSync(picture(id))
 assert.equal(img.readUInt16BE(0),0xffd8)
 assert.equal(img.readUInt16BE(img.length-2),0xffd9)
 images.add(createHash('sha256').update(img).digest('hex'))
 assert(templates[id].name&&source(id).startsWith('https://')&&!source(id).includes('pexels'))
 assert.equal(level(id).rounds[0].photo,id)
}
assert.equal(images.size,60)
for(const id of legacyPhotos){
 assert(!photos.includes(id));assert.equal(level(id).rounds[0].photo,id)
 assert(picture(id).endsWith('/photos/'+id+'.jpg'))
}
assert.throws(()=>level('../../other'))
const film=practice('Тест',3,'film')
let filmView=film.state()
assert.equal(filmView.stage,'upload')
const hostFetch=globalThis.fetch
let fetched=0,live=0,clips=0
globalThis.fetch=async url=>{fetched++;return new Response(readFileSync(url.split('?')[0]))}
for(const [kind,bank] of Object.entries({joke:jokes,dub:dubbing.map(x=>x[1]),meme:memeTasks,advice})){
 for(const [i,text] of bank.entries()){
  const key='n'+kind+i
  const lines=replies[kind][i]
  assert.equal(new Set(lines).size,4)
  assert(lines.every(l=>l.trim()&&l.length<=96))
  if(!newPrompt(key)){assert(!['joke','meme'].includes(kind));continue}
  if(text.includes('@')){
   assert.equal(await promptAudio(key,text.replace('@','Лёша')),null)
   live++;continue
  }
  assert.equal(cues[key][3],text)
  assert.equal(await promptAudio(key,'Другой вопрос'),null)
  const audio=Buffer.from(await promptAudio(key,text))
  assert.equal(audio.subarray(0,3).toString(),'ID3')
  assert(audio.length>4500)
  clips++
 }
}
globalThis.fetch=hostFetch
assert.equal(clips,93);assert.equal(live,4);assert.equal(fetched,8)
console.log(images.size,'memes, legacy levels,',clips,'matching audio clips,',live,'live name prompts OK')

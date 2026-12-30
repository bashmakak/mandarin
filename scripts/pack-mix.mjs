import {readFileSync,writeFileSync,existsSync,unlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
import phrases from './mix-phrases.mjs'
const index=[],dir='mix-voice/'
for(let n=0;n<phrases.length;n+=16){
 const parts=[]
 let size=0
 for(const text of phrases.slice(n,n+16)){
  const file=dir+createHash('sha256').update(text).digest('hex')+'.mp3'
  if(!existsSync(file))continue
  const mp3=readFileSync(file)
  parts.push(mp3)
  index.push([text,n/16,size,size+mp3.length])
  size+=mp3.length
  unlinkSync(file)
 }
 if(size)writeFileSync(dir+(n/16)+'.bin',Buffer.concat(parts))
}
if(!index.length)throw Error('No recordings')
writeFileSync(dir+'index.json',JSON.stringify(index))
console.log('Ready:',index.length,'of',phrases.length)

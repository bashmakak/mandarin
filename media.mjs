import {media} from './lib/media.js'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
const assets=Object.entries(JSON.parse(readFileSync('media.json')))
const hash=b=>createHash('sha256').update(b).digest('hex')
const get=async(url,sum)=>{
 const result=await fetch(url)
 if(!result.ok)throw Error('Failed to download '+url)
 const b=Buffer.from(await result.arrayBuffer())
 if(hash(b)!==sum)throw Error('Integrity mismatch '+url)
 return b
}
async function download(){
 while(assets.length){
  const [name,[size,sum]]=assets.pop(),path='public/'+name
  if(existsSync(path)&&hash(readFileSync(path))===sum)continue
  const b=await get(media+name,sum)
  mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true})
  writeFileSync(path,b)
 }
}
await Promise.all(Array.from({length:5},download))
for(const [path,sum] of [
 ['onnxruntime-web@1.17.3/dist/ort-wasm-simd.wasm','6783fcd6647ce1b426a527c31412a9c40894552faa609e9c931b3239a3438071'],
 ['@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm','b777cd107a91d2bcc6a1ea46f2c26a662a7407394fe84589198aeaa83dd7a9d6']
]){
 const dest='public/frost/'+path.split('/').pop()+'.bin'
 if(!existsSync(dest))writeFileSync(dest,gzipSync(await get('https://cdn.jsdelivr.net/npm/'+path,sum)))
}

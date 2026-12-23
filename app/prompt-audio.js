import {cues} from '../lib/cues.js'
const packs=new Map()
export const newPrompt=key=>Object.hasOwn(cues,key)
export async function promptAudio(key,question){
 const range=cues[key]
 // A live name, changed wording, or a room started on a previous version.
 if(!range||range[3]!==question)return null
 const [pack,start,end]=range
 if(!packs.has(pack)){
  const request=fetch('./public/cues/'+pack+'.bin?v=2312memes1',{signal:AbortSignal.timeout?.(5500)})
   .then(response=>{if(!response.ok)throw Error('voice pack');return response.arrayBuffer()})
   .catch(error=>{packs.delete(pack);throw error})
  packs.set(pack,request)
 }
 const bytes=await packs.get(pack)
 return bytes.slice(start,end)
}

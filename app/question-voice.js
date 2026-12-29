// Fixed questions may be prepared in the editor; player answers and secret
// tasks never enter this store. Keep the old mixed-voice cache intact; only
// recordings made by the original Qwen3-TTS model are used for custom levels.
export const questionVoice='qwen3-ded3-q7-v1'
import {cues} from '../lib/cues.js'
export const clean=text=>String(text||'').replace(/\s+/g,' ').trim()
export function editorPhrase(r){
 const text=clean(r?.text)
 return r?.kind!=='artist'&&text.length<=150&&/[\p{L}\p{N}]/u.test(text)&&(!text.includes('@')||['quiz','puzzle'].includes(r.kind))?text:''
}
export function questionPhrase(s){
 if(!(s.screen||s.practice)||s.stage!=='task'||s.film||['odd','artist'].includes(s.kind)||s.paused||!s.turn||s.speed>2)return ''
 return clean(s.question)
}
const keys=new Map(Object.entries(cues).filter(([,r])=>r).map(([id,r])=>[r[3],id]))
export const questionCue=text=>keys.get(text)
const memory=new Map()
let database
function db(){
 if(!database)database=new Promise((resolve,reject)=>{
  try{
   const r=indexedDB.open('mandarin-qwen3-ded3-questions-v1',1)
   r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('wav'))r.result.createObjectStore('wav')}
   r.onsuccess=()=>resolve(r.result)
   r.onerror=()=>reject(r.error)
   r.onblocked=()=>reject(Error('blocked'))
  }catch(e){reject(e)}
 }).catch(()=>null)
 return database
}
function remember(text,blob){
 if(memory.size>=64)memory.delete(memory.keys().next().value)
 memory.set(text,blob)
}
export async function lookupQuestion(text){
 if(!text)return null
 if(memory.has(text))return memory.get(text)
 try{
  const d=await db();if(!d)return null
  const blob=await new Promise((ok,no)=>{const r=d.transaction('wav').objectStore('wav').get(text);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
  if(blob instanceof Blob){remember(text,blob);return blob}
 }catch{}
 return null
}
export async function saveQuestion(text,blob){
 try{
  const d=await db();if(!d)return false
  await new Promise((ok,no)=>{const t=d.transaction('wav','readwrite');t.objectStore('wav').put(blob,text);t.oncomplete=ok;t.onabort=()=>no(t.error);t.onerror=()=>no(t.error)})
  remember(text,blob);return true
 }catch{return false}
}
export function wavFromBuffer(buffer){
 // Use the existing v3 level's 24kHz mono PCM format, mixing channels if needed.
 const n=Math.floor(buffer.duration*24000)
 if(!n||n>576000)throw Error('Слишком длинная запись')
 const bytes=new ArrayBuffer(44+n*2),v=new DataView(bytes)
 for(const [offset,label] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<4;i++)v.setUint8(offset+i,label.charCodeAt(i))
 v.setUint32(4,bytes.byteLength-8,true);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);v.setUint32(40,n*2,true)
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i))
 for(let i=0;i<n;i++){const pos=i*buffer.sampleRate/24000,j=Math.floor(pos),f=pos-j;const value=channels.reduce((sum,c)=>sum+(c[j]||0)*(1-f)+(c[j+1]||0)*f,0)/channels.length;v.setInt16(44+i*2,Math.max(-32768,Math.min(32767,Math.round(value*32767))),true)}
 return new Blob([bytes],{type:'audio/wav'})
}
export async function exportAudio(rounds){
 const out=[]
 for(const [index,r] of rounds.entries()){
  const text=editorPhrase(r),blob=await lookupQuestion(text)
  if(!blob)continue
  const data=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=no;reader.readAsDataURL(blob)})
  out.push({index,text,voice:questionVoice,wav:data})
 }
 return out
}
export function unpackAudio(rounds,audio){
 if(!Array.isArray(audio)||audio.length>rounds.length)return []
 const out=[],seen=new Set()
 for(const rec of audio){
  const {index,text,wav,voice}=rec||{},key=editorPhrase(rounds[index])
  if(!Number.isInteger(index)||!key||seen.has(index)||(text!==undefined&&text!==key)||typeof wav!=='string'||wav.length>1600000)continue
  try{
   const s=atob(wav)
   if(s.length<1000||s.length%2||s.slice(0,4)!=='RIFF'||s.slice(8,16)!=='WAVEfmt '||s.slice(36,40)!=='data')continue
   const bytes=Uint8Array.from(s,c=>c.charCodeAt(0)),v=new DataView(bytes.buffer)
   if(v.getUint32(4,true)!==s.length-8||v.getUint32(16,true)!==16||v.getUint32(20,true)!==65537||v.getUint32(24,true)!==24000||v.getUint32(28,true)!==48000||v.getUint32(32,true)!==1048578||v.getUint32(40,true)!==s.length-44)continue
   seen.add(index);out.push([key,new Blob([bytes],{type:'audio/wav'}),voice===questionVoice&&text===key?questionVoice:null])
  }catch{}
 }
 return out
}
export async function importAudio(entries){for(const [text,blob,voice] of entries)if(voice===questionVoice&&!await lookupQuestion(text))await saveQuestion(text,blob)}

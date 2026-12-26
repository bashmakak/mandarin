// The model and utterances stay in the editor's browser. Only look up exact
// public question text during play. A miss must never start a model download.
export const clean=text=>String(text||'').replace(/\s+/g,' ').trim()
const kinds=new Set(['joke','advice','dub','draw','meme','chain','quiz','puzzle'])
export function phrase(round){
 const text=clean(round?.text)
 if(!kinds.has(round?.kind)||!text||text.length>150||!/[\p{L}\p{N}]/u.test(text))return ''
 if(text.includes('@')&&!['quiz','puzzle'].includes(round.kind))return ''
 return text
}
export function visibleQuestion(s){
 if(!(s.screen||s.practice)||s.stage!=='task'||s.film||s.paused||!s.turn||s.speed>2)return ''
 return phrase({kind:s.kind,text:s.question})
}
const memory=new Map(),queue=[],listeners=new Set()
let worker,timer,current='',message='',error='',idle,db
const notify=()=>{for(const f of listeners)f()}
export function watch(f){listeners.add(f);return ()=>listeners.delete(f)}
export const state=()=>({current,waiting:queue.length,message,error})
function remember(key,blob){
 if(memory.size>=64)memory.delete(memory.keys().next().value)
 memory.set(key,blob)
}
function store(){
 return db??=new Promise((ok,no)=>{
  const r=indexedDB.open('mandarin-ded3-v1',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('wav')
  r.onsuccess=()=>ok(r.result)
  r.onerror=()=>no(r.error)
 })
}
async function cached(key,blob){
 const d=await store()
 return new Promise((ok,no)=>{
  const tx=d.transaction('wav',blob?'readwrite':'readonly'),s=tx.objectStore('wav')
  const op=blob?s.put(blob,key):s.get(key)
  tx.oncomplete=()=>ok(op.result)
  tx.onabort=()=>no(tx.error)
 })
}
export async function lookup(key){
 if(!key)return
 if(memory.has(key))return memory.get(key)
 try{
  const result=await cached(key)
  if(result instanceof Blob){remember(key,result);return result}
 }catch{}
}
const mobile=()=>typeof navigator!=='undefined'&&(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.maxTouchPoints>1)
export function speechError(reason,stage){
 const phone='Закрой тяжёлые вкладки и повтори. Если не поможет, скачай уровень и озвучь его на компьютере.'
 if(reason==='memory')return 'Для Деда № 3 не хватило оперативной памяти. '+phone
 if(reason==='silent'||reason==='long')return 'Не удалось дочитать фразу. Попробуй сократить вопрос или написать числа словами.'
 if(reason==='engine version'||reason==='integrity'||reason==='format')return 'Файл голоса не прошёл проверку. Обнови страницу и повтори.'
 if(reason==='runtime'||stage==='build'||stage==='render')return (stage==='render'?'Сбой при озвучке вопроса. ':'Не удалось запустить загруженную модель. ')+phone
 if(stage==='download'||/network|fetch|HTTP|timeout|load failed/i.test(reason))return 'Загрузка прервалась. Проверь интернет и повтори. Сохранённые части загрузятся с устройства.'
 return 'Браузер не смог открыть модуль озвучки. Обнови страницу или открой уровень на компьютере.'
}
function release(){clearTimeout(timer);clearTimeout(idle);worker?.terminate();worker=null}
export function cancelSpeech(reason=''){
 release();current='';queue.length=0;message='';error=reason;notify()
}
function next(){
 if(current)return
 clearTimeout(idle)
 if(!queue.length){idle=setTimeout(release,mobile()?10000:90000);notify();return}
 current=queue.shift()
 message='Подготовка голоса…';notify()
 run(current).catch(()=>cancelSpeech('Не удалось запустить голос. Попробуй в Chrome на компьютере.'))
}
async function run(key){
 const exists=await lookup(key)
 if(current!==key)return
 if(exists){current='';message='';next();return}
 if(!worker){
  worker=new Worker('./public/ded3/worker.js?v=3',{type:'module'})
  const active=worker
  let stage='start'
  worker.onerror=worker.onmessageerror=()=>{if(worker===active)cancelSpeech(speechError('',stage))}
  worker.onmessage=async({data})=>{
   if(active!==worker)return
   if(data.failed){cancelSpeech(speechError(data.reason,stage));return}
   if(data.output){
    clearTimeout(timer)
    const blob=new Blob([data.output],{type:'audio/wav'}),key=current
    remember(key,blob)
    try{await cached(key,blob)}catch{error='Запись доступна только до закрытия вкладки.'}
    if(active!==worker)return
    current='';message='';next();return
   }
   stage=data.stage==='build'?'build':data.progress!=null?'download':'render'
   message=stage==='build'?'Файлы загружены. Запускаю Деда…':data.stage==='retry'?'Повторная запись…':data.progress!=null?'Загрузка голоса · '+data.progress+'%':'Озвучиваю…'+(data.seconds?' Записано '+data.seconds+' с':'')
   notify()
  }
 }
 timer=setTimeout(()=>cancelSpeech('Слишком долго. Закрой лишние вкладки и повтори.'),900000)
 worker.postMessage({text:key,mobile:mobile()})
}
export function generate(rounds){
 error=''
 for(const r of rounds){
  const text=phrase(r)
  if(text&&text!==current&&!queue.includes(text)&&!memory.has(text))queue.push(text)
 }
 next();notify()
}
export async function exportAudio(rounds){
 const audio=[]
 for(const [index,r] of rounds.entries()){
  const blob=await lookup(phrase(r))
  if(!blob)continue
  const wav=await new Promise((ok,no)=>{
   const reader=new FileReader()
   reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=no
   reader.readAsDataURL(blob)
  })
  audio.push({index,wav})
 }
 return audio
}
// Imported samples must be plain 24 kHz mono PCM. Never accept arbitrary URLs.
export function unpackAudio(rounds,audio){
 if(!Array.isArray(audio)||audio.length>rounds.length)return []
 const out=[]
 for(const item of audio){
  const {index,wav}=item||{}
  if(!Number.isInteger(index)||typeof wav!=='string'||wav.length>1600000)continue
  const text=phrase(rounds[index])
  if(!text)continue
  try{
   const s=atob(wav)
   if(s.length<1000||s.length%2||s.slice(0,4)!=='RIFF'||s.slice(8,16)!=='WAVEfmt '||s.slice(36,40)!=='data')continue
   const bytes=Uint8Array.from(s,c=>c.charCodeAt(0)),v=new DataView(bytes.buffer)
   if(v.getUint32(4,true)!==s.length-8||v.getUint32(16,true)!==16||v.getUint32(20,true)!==65537||v.getUint32(24,true)!==24000||v.getUint32(28,true)!==48000||v.getUint32(32,true)!==1048578||v.getUint32(40,true)!==s.length-44)continue
   out.push([text,new Blob([bytes],{type:'audio/wav'})])
  }catch{}
 }
 return out
}
export async function importAudio(entries){
 for(const [text,blob] of entries){
  if(await lookup(text))continue
  remember(text,blob)
  try{await cached(text,blob)}catch{error='Не удалось сохранить звук на устройстве.'}
 }
 notify()
}

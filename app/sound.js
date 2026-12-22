import {clip} from './audio.js'
import {useEffect,useRef,useState} from 'react'
import {lines,santaLines} from '../lib/lines.js'
import {createFrost,playLine} from './frost.js'
export const narrators=[{id:'classic',title:'Дед Мороз',style:'Спокойный и ироничный'},{id:'santa',title:'Санта без тормозов',style:'Бас, азарт и свои шутки'}]
const effects=new Set(['roll','boing','rim'])
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
export function useVoice(music){
 const mouth=useRef(null),frost=useRef(null)
 const ctx=useRef(null),seq=useRef(0),last=useRef(null),talking=useRef(false),paused=useRef(false)
 const [enabled,set]=useState(true),[names,setNames]=useState(false),[error,fail]=useState('')
 const [actor,pick]=useState('classic'),[preview,previewing]=useState(false)
 useEffect(()=>{
  try{
   set(localStorage.getItem('voice')!=='0')
   setNames(localStorage.getItem('readNames')==='1')
   pick(localStorage.getItem('narrator')==='santa'?'santa':'classic')
  }catch{}
  return ()=>{stop();frost.current?.dispose();frost.current=null;ctx.current?.close();ctx.current=null}
 },[])
 function duck(on){talking.current=on;music.current?.duck(on)}
 function unlock(){
  try{
   if(!ctx.current)ctx.current=new (window.AudioContext||window.webkitAudioContext)()
   if(!paused.current&&ctx.current.state!=='running')ctx.current.resume().catch(()=>{})
   fail('')
  }catch{fail('Озвучка недоступна в этом браузере')}
 }
 function stop(){
  mouth.current=null
  seq.current++
  if(last.current){last.current.stop();last.current=null}
  if(talking.current&&(window.speechSynthesis?.speaking||window.speechSynthesis?.pending))window.speechSynthesis.cancel()
  previewing(false);duck(false)
 }
 async function speak(keys,extra,sample=false){
  stop()
  if(!enabled)return
  unlock()
  const c=ctx.current,token=seq.current
  if(!c||paused.current)return
  previewing(sample);duck(true)
  try{
   for(let key of keys.filter(Boolean)){
    if(token!==seq.current)return
    const base=actor==='santa'&&!effects.has(key)?'santa/':'voice/'
    const buffer=await c.decodeAudioData(await clip(base+key))
    if(token!==seq.current)return
    if(!paused.current&&c.state!=='running'){
     fail('Нажми «Прослушать», чтобы разрешить звук.')
     return
    }
    const src=c.createBufferSource()
    src.buffer=buffer;src.connect(c.destination);last.current=src
    if(!effects.has(key)){
     const pcm=buffer.getChannelData(0),start=c.currentTime
     mouth.current=()=>{
      let sum=0,frame=Math.floor((c.currentTime-start)*buffer.sampleRate)
      for(let j=frame;j<frame+600;j+=4)sum+=Math.abs(pcm[j]||0)
      return Math.min(1,sum/12)
     }
    }
    await new Promise(resolve=>{src.onended=resolve;src.start()})
    if(token===seq.current){last.current=null;mouth.current=null}
   }
   if(token===seq.current&&extra&&names&&window.speechSynthesis){
    const ru=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ru'))
    const v=ru.find(v=>/yuri|юрий|pavel|павел|dmitry|мужской/i.test(v.name))||ru[0]
    if(v){
     const u=new SpeechSynthesisUtterance(extra)
     u.voice=v;u.lang='ru-RU';u.rate=1;u.pitch=actor==='santa'?.76:.9
     await new Promise(resolve=>{u.onerror=u.onend=resolve;window.speechSynthesis.speak(u);setTimeout(resolve,11500)})
    }
   }
  }catch{if(token===seq.current)fail('Не загрузился голос. Нажми «Прослушать» ещё раз.')}
  finally{if(token===seq.current){previewing(false);duck(false)}}
 }
 function pause(on){
  paused.current=on
  if(on){ctx.current?.suspend().catch(()=>{});if(talking.current)window.speechSynthesis?.pause()}
  else{ctx.current?.resume().catch(()=>{});if(talking.current)window.speechSynthesis?.resume()}
 }
 function select(id){
  if(id===actor||!narrators.some(n=>n.id===id))return
  stop();pick(id);save('narrator',id)
 }
 function prepareAddress(text){
  if(!enabled)return
  if(!ctx.current)unlock()
  if(!ctx.current)return
  if(!frost.current)frost.current=createFrost(ctx.current)
  if(!text)return frost.current.warm()
  return frost.current.prepare(text)
 }
 function readAddress(text,speed=1,onError,seconds=10){
  stop()
  if(!enabled)return false
  unlock()
  const token=seq.current,c=ctx.current
  const started=performance.now()
  if(!c)return systemVoice(text,speed,onError)
  duck(true)
  let timer
  const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),Math.min(4200,seconds*400/speed))})
  Promise.race([prepareAddress(text),timeout]).then(buffer=>{
   clearTimeout(timer)
   if(token!==seq.current)return
   if(!buffer||(!paused.current&&c.state!=='running')){
    if(!systemVoice(text,speed,onError)){duck(false);onError?.()}
    return
   }
   const slot=(seconds-.45)/speed-(performance.now()-started)/1000
   last.current=playLine(c,buffer,slot,speed,actor,mouth,()=>{
    if(token===seq.current){mouth.current=null;last.current=null;duck(false)}
   })
  }).catch(()=>{if(token===seq.current){duck(false);onError?.()}})
  return true
 }
 function systemVoice(text,speed,onError){
  const engine=window.speechSynthesis
  if(!enabled||!engine||!window.SpeechSynthesisUtterance)return false
  const voices=engine.getVoices()
  const ru=voices.filter(v=>/^ru/i.test(v.lang))
  if(voices.length&&!ru.length)return false
  const voice=ru.find(v=>/yuri|юрий|pavel|павел|dmitry|мужской/i.test(v.name))||ru[0]
  const u=new SpeechSynthesisUtterance(text)
  if(voice)u.voice=voice
  u.lang='ru-RU';u.rate=Math.min(speed,2);u.pitch=actor==='santa'?.73:.9
  const token=seq.current
  let beat=0
  const watchdog=setTimeout(()=>{
   if(token===seq.current&&!paused.current&&!beat){stop();onError?.()}
  },1800)
  u.onstart=()=>{if(token===seq.current){
   clearTimeout(watchdog)
   beat=performance.now()
   mouth.current=()=>{const t=performance.now()-beat;return (.46+.45*Math.sin(.033*speed*t))*(.84+.16*Math.cos(.015*t))}
  }}
  u.onboundary=()=>{beat=performance.now()}
  u.onerror=()=>{clearTimeout(watchdog);if(token===seq.current){mouth.current=null;duck(false);onError?.()}}
  u.onend=()=>{clearTimeout(watchdog);if(token===seq.current){mouth.current=null;duck(false)}}
  duck(true)
  try{engine.speak(u);return true}catch{clearTimeout(watchdog);duck(false);return false}
 }
 function chime(level){
  const c=ctx.current
  if(!c||!level)return ()=>{}
  const bells=[]
  for(const [hz,vol] of [[392,.44],[784,.14],[1061,.11],[1570,.06],[2090,.025]]){
   const osc=c.createOscillator(),gain=c.createGain(),now=c.currentTime
   osc.frequency.value=hz;gain.gain.setValueAtTime(.0001,now)
   gain.gain.exponentialRampToValueAtTime(Math.max(.0002,vol*level),now+.012)
   gain.gain.exponentialRampToValueAtTime(.0001,now+2.7)
   osc.connect(gain);gain.connect(c.destination);osc.start();osc.stop(now+2.8);bells.push(osc)
  }
  return ()=>bells.forEach(b=>b.stop())
 }
 return {mouth,unlock,stop,speak,prepareAddress,readAddress,chime,enabled,error,names,talking,pause,actor,select,preview,
  lines:actor==='santa'?santaLines:lines,
  title:narrators.find(n=>n.id===actor).title,
  listen(){if(preview)stop();else speak(['test'],null,true)},
  toggle(){stop();if(!enabled)unlock();set(!enabled);save('voice',enabled?'0':'1')},
  toggleNames(){if(names&&window.speechSynthesis?.speaking)window.speechSynthesis.cancel();setNames(!names);save('readNames',names?'0':'1')}
 }
}

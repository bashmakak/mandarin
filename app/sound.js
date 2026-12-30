import {mixAudio} from './mix-audio.js'
import {createDirector,recording} from '../lib/grandpa.js'
import {clip} from './audio.js'
import {newPrompt,promptAudio} from './prompt-audio.js'
import {useEffect,useRef,useState} from 'react'
import {lines,santaLines} from '../lib/lines.js'
import {createFrost,playLine} from './frost.js'
import {createWinnerVoice,winnerLine} from './winner-voice.js'
import {createQuestionSynth} from './qwen-question.js'
import {clean,questionPhrase,questionCue,lookupQuestion,saveQuestion} from './question-voice.js'
export const narrators=[{id:'grandpa',title:'Дедушка',style:'Короткие реплики'},{id:'classic',title:'Классика',style:'Спокойный и ироничный'},{id:'santa',title:'Санта без тормозов',style:'Бас, азарт и свои шутки'}]
const effects=new Set(['roll','boing','rim'])
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
function optedIn(key){
 try{return localStorage.getItem(key)==='1'}catch{return false}
}
const mixedGame=s=>(s.practice||s.screen)&&s.mode==='mix'&&!s.levelTitle
export function useVoiceWarmup(voice,active,round={}){
 const ded=mixedGame(round)
 const queue=round.voiceQueue?.join('\n')
 useEffect(()=>{
  if(!active||!voice.enabled)return
  if((ded&&voice.questions)||(voice.short&&voice.winners))voice.prepareWinner()
  if((!ded&&voice.questions)||(!voice.short&&voice.names))voice.prepareAddress()
 },[active,ded,voice.enabled,voice.names,voice.short,voice.questions,voice.winners])
 useEffect(()=>{
  if(active&&ded&&voice.enabled&&voice.questions)return voice.prefetchMix(queue)
 },[active,ded,voice.enabled,voice.questions,queue])
}
export function useVoice(music){
 const director=useRef(null),spoken=useRef(new Set()),preparing=useRef(new Map())
 if(!director.current)director.current=createDirector()
 const mouth=useRef(null),frost=useRef(null),winner=useRef(null),questionSynth=useRef(null)
 if(!winner.current)winner.current=createWinnerVoice()
 const mix=useRef(null)
 if(!mix.current)mix.current=mixAudio(lookupQuestion)
 function prefetchMix(queue){
  const c=ctx.current
  if(!c)return
  if(queue===undefined)return mix.current.preloadRoom()
  return mix.current.prime(c,queue.split('\n').map(clean).filter(Boolean),text=>winner.current.preload(c,text))
 }
 const ctx=useRef(null),seq=useRef(0),last=useRef(null),talking=useRef(false),paused=useRef(false)
 const [sampleState,status]=useState(''),[questionProgress,setQuestionProgress]=useState('')
 const [reading,mark]=useState(null)
 const [enabled,set]=useState(true),[names,setNames]=useState(false),[error,fail]=useState('')
 const [questions,setQuestions]=useState(()=>optedIn('readQuestions'))
 const [winners,setWinners]=useState(()=>optedIn('readWinners'))
 const [actor,pick]=useState('grandpa'),[preview,previewing]=useState(false)
 useEffect(()=>{
  try{
   set(localStorage.getItem('voice')!=='0')
   setNames(localStorage.getItem('readRepliesOnce')==='1')
   const id=localStorage.getItem('narratorV2');if(narrators.some(v=>v.id===id))pick(id)
  }catch{}
  return ()=>{stop();winner.current?.dispose();questionSynth.current?.dispose();questionSynth.current=null;frost.current?.dispose();frost.current=null;ctx.current?.close();ctx.current=null}
 },[])
 function duck(on){talking.current=on;music.current?.duck(on)}
 function unlock(){
  try{
   if(!ctx.current)ctx.current=new (window.AudioContext||window.webkitAudioContext)()
   if(!paused.current&&ctx.current.state!=='running')ctx.current.resume().catch(()=>{})
   if(!talking.current&&ctx.current.state==='running')fail(e=>e.startsWith('Нажми')?'':e)
  }catch{fail('Озвучка недоступна в этом браузере')}
 }
 function stop(){
  winner.current?.cancelPrime()
  mouth.current=null
  seq.current++;mark(null);status('')
  if(last.current){last.current.stop();last.current=null}
  if(talking.current&&(window.speechSynthesis?.speaking||window.speechSynthesis?.pending))window.speechSynthesis.cancel()
  previewing(false);duck(false)
 }
 async function speak(keys,extra,sample=false,round={}){
  stop()
  if(!enabled)return
  const question=questionPhrase(round)
  if(!sample&&!questions&&['task','bet'].includes(round.stage)&&(question||actor!=='grandpa'))return
  if(question)return readQuestion(question,round,false)
  const short=actor==='grandpa'
  if((short||mixedGame(round))&&!sample&&winners){
   if(['vote','reveal'].includes(round.stage)&&(round.screen||round.practice)){unlock();winner.current.prime(round,ctx.current)}
   const line=winnerLine(round),token=seq.current
   if(line)return winner.current.read(line,round,{unlock,context:()=>ctx.current,live:()=>token===seq.current,paused:()=>paused.current,last,mouth,duck,mark})
  }
  if(short){
   const take=sample?11:director.current(round)
   if(take==null)return
   keys=sample?[11,0]:[take];extra=null
  }
  unlock()
  const c=ctx.current,token=seq.current
  if(!c||paused.current)return
  const prompt=!short&&round.stage==='task'&&newPrompt(round.voice)
  const queue=names?(Array.isArray(extra)?extra:extra?[{text:extra}]:[]):[]
  const speed=round.speed||1
  const deadline=round.due?c.currentTime+Math.max(0,round.due-round.server)/1000/speed:Infinity
  const prepare=i=>{if(queue[i])prepareAddress(queue[i].text)}
  if(prompt)promptAudio(round.voice,round.question).catch(()=>{})
  if(speed<=2){prepare(0);prepare(1)}
  fail('')
  if(sample&&queue.length)status('Загружаю голос…')
  previewing(sample);duck(true)
  try{
   for(let key of keys.filter(k=>k===0||k)){
    if(token!==seq.current)return
    if(prompt&&key===round.voice){
     let buffer
     try{const bytes=await promptAudio(key,round.question);if(bytes)buffer=await c.decodeAudioData(bytes)}catch{}
     if(token!==seq.current)return
     if(buffer){
      await new Promise(resolve=>{last.current=playLine(c,buffer,Math.max(1,deadline-c.currentTime),Math.min(2,speed),actor,mouth,resolve)})
      if(token===seq.current){last.current=null;mouth.current=null}
     }else{
      // Substituted nicknames and network fallback use the actual text on screen.
      const ok=await narrate(round.question,Math.min(speed,2),Math.min(15,deadline-c.currentTime),token,()=>{})
      if(!ok&&token===seq.current)fail('Не удалось озвучить задание.')
     }
     continue
    }
    const base=actor==='santa'&&!effects.has(key)?'santa/':'voice/'
    let buffer
    try{buffer=await c.decodeAudioData(await (short?recording(key):clip(base+key)))}
    catch{if(token===seq.current&&!queue.length)fail('Не загрузилась запись диктора.');continue}
    if(token!==seq.current||short&&deadline-c.currentTime<buffer.duration)return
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
   if(speed>2)return
   for(let i=0;i<queue.length&&token===seq.current;i++){
    const {num,text}=queue[i]
    const remaining=deadline-c.currentTime
    if(remaining<1)break
    prepare(i+2)
    const duration=sample?65:Math.min(remaining,Math.max(3,remaining/(queue.length-i)),Math.max(7,text.length/9+2)/speed)
    const ok=await narrate(text,speed,duration,token,()=>{mark(num??null);if(sample)status('Дед читает фразу')})
    if(token!==seq.current)return
    mark(null)
    if(sample)status(ok?'Фраза прочитана':'')
    if(!ok){fail('Не удалось прочитать ответ. Проверь русский голос в настройках звука.');continue}
    if(i+1<queue.length)await new Promise(resolve=>setTimeout(resolve,350/speed))
   }
  }catch{if(token===seq.current)fail('Не загрузился голос. Нажми «Прослушать» ещё раз.')}
  finally{if(token===seq.current){mark(null);previewing(false);duck(false)}}
 }
 async function questionBuffer(text,exactOnly=false){
  const c=ctx.current
  if(!c)return null
  const cached=await lookupQuestion(text)
  if(cached){try{return await c.decodeAudioData(await cached.arrayBuffer())}catch{}}
  if(exactOnly)return null
  const cue=questionCue(text)
  if(cue){try{const bytes=await promptAudio(cue,text);if(bytes)return await c.decodeAudioData(bytes)}catch{}}
  return prepareAddress(text)
 }
 function prepareQuestion(raw){
  const text=clean(raw)
  if(!text)return Promise.resolve(false)
  unlock()
  if(preparing.current.has(text))return preparing.current.get(text)
  const job=(async()=>{
   try{
    if(await lookupQuestion(text))return true
    fail('')
    if(!questionSynth.current)questionSynth.current=createQuestionSynth({onProgress:setQuestionProgress})
    const blob=await questionSynth.current.prepare(text)
    const buffer=await ctx.current?.decodeAudioData(await blob.arrayBuffer())
    if(!buffer||buffer.sampleRate!==ctx.current.sampleRate||buffer.duration<=0||buffer.duration>24)throw Error('Некорректная запись вопроса.')
    if(!await saveQuestion(text,blob))throw Error('Не удалось сохранить запись на устройстве.')
    return true
   }catch(e){fail(e.message||'Не удалось записать вопрос.');return false}
   finally{preparing.current.delete(text)}
  })()
  preparing.current.set(text,job)
  return job
 }
 async function readQuestion(text,round,sample){
  const key=round.code+':'+round.turn
  if(!sample&&spoken.current.has(key))return
  unlock()
  const c=ctx.current,token=seq.current
  if(!c||paused.current)return
  const speed=Math.min(2,round.speed||1)
  const end=sample||!round.due?Infinity:c.currentTime+Math.max(0,round.due-round.server)/1000/speed
  const markSpoken=()=>{
   if(sample)return
   if(spoken.current.size>=128)spoken.current.delete(spoken.current.values().next().value)
   spoken.current.add(key)
  }
  let timer
  previewing(sample);duck(true);fail('')
  if(sample)status('Готовлю голос…')
  try{
   const exactOnly=sample||!!round.levelTitle
   const ded=!sample&&mixedGame(round)
   const audio=ded?mix.current.get(c,text).then(buffer=>buffer||(token===seq.current?winner.current.prepare(c,text):null)):questionBuffer(text,exactOnly)
   const budget=Math.max(0,Math.min(ded?15000:sample?8000:5500,(end-c.currentTime-1)*1000))
   const buffer=await Promise.race([audio,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),budget)})])
   if(token!==seq.current)return
   if(end-c.currentTime<.5)return
   if(buffer&&c.state==='running'){
    markSpoken()
    if(sample)status('Читаю вопрос…')
    await new Promise(resolve=>{last.current=playLine(c,buffer,Math.min(buffer.duration,end-c.currentTime),speed,ded?'grandpa':actor,mouth,resolve)})
   }else if(ded){
    fail('Дед №3 не успел озвучить вопрос. Вопрос остаётся на экране.')
   }else if(!exactOnly){
    const ok=await systemVoice(text,speed,token,markSpoken)
    if(!ok&&token===seq.current)fail('Не удалось озвучить вопрос. Проверь русский голос и разрешение звука.')
   }else if(token===seq.current)fail('Нет готовой записи Деда №3. Вопрос остаётся на экране.')
  }catch{if(token===seq.current)fail('Не удалось озвучить вопрос.')}
  finally{clearTimeout(timer);if(token===seq.current){last.current=null;mouth.current=null;previewing(false);duck(false)}}
 }
 function previewQuestion(text){
  stop()
  const phrase=clean(text)
  if(enabled&&phrase)readQuestion(phrase,{},true)
 }
 function pause(on){
  paused.current=on
  if(on){ctx.current?.suspend().catch(()=>{});if(talking.current)window.speechSynthesis?.pause()}
  else{ctx.current?.resume().catch(()=>{});if(talking.current)window.speechSynthesis?.resume()}
 }
 function select(id){
  if(id===actor||!narrators.some(n=>n.id===id))return
  stop();pick(id);save('narratorV2',id)
 }
 function prepareWinner(){
  if(!enabled)return
  if(!ctx.current)unlock()
  winner.current.warm(ctx.current)
 }
 function prepareAddress(text){
  if(!enabled)return
  if(!ctx.current)unlock()
  if(!ctx.current)return
  if(!frost.current)frost.current=createFrost(ctx.current)
  if(!text)return frost.current.warm()
  return frost.current.prepare(text)
 }
 async function narrate(text,speed,seconds,token,onStart){
  const c=ctx.current,start=c?.currentTime||0
  let timer,buffer
  if(c){
   const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),Math.max(200,Math.min(seconds>50?35000:8000,seconds*550)))})
   try{buffer=await Promise.race([prepareAddress(text),timeout])}
   finally{clearTimeout(timer)}
  }
  if(token!==seq.current)return false
  const slot=seconds-((c?.currentTime||0)-start)-.24
  if(slot<=0)return false
  if(buffer&&(paused.current||c.state==='running')){
   return new Promise(resolve=>{
    last.current=playLine(c,buffer,slot,speed,actor,mouth,()=>{
     if(token===seq.current){mouth.current=null;last.current=null}
     resolve(true)
    })
    onStart?.()
   })
  }
  return systemVoice(text,speed,token,onStart)
 }
 function readAddress(text,speed=1,onError,seconds=10){
  stop()
  if(!enabled)return false
  unlock()
  const token=seq.current
  duck(true)
  narrate(text,speed,seconds/speed,token,()=>mark("air")).catch(()=>false).then(ok=>{
   if(token!==seq.current)return
   mark(null);duck(false)
   if(!ok)onError?.()
  })
  return true
 }
 function systemVoice(text,speed,token,onStart){
  const engine=window.speechSynthesis
  if(!engine||!window.SpeechSynthesisUtterance)return false
  const ru=engine.getVoices().filter(v=>v.localService&&/^ru/i.test(v.lang))
  if(!ru.length&&engine.getVoices().length)return false
  const u=new SpeechSynthesisUtterance(text)
  const selected=ru.find(v=>/yuri|юрий|pavel|павел|dmitry|мужской/i.test(v.name))||ru[0]
  if(selected)u.voice=selected
  u.lang='ru-RU';u.rate=Math.min(speed,2);u.pitch=actor==='santa'?.73:.9
  return new Promise(resolve=>{
   let beat=0
   function finish(ok){
    clearTimeout(watchdog)
    if(token===seq.current)mouth.current=null
    resolve(ok)
   }
   const watchdog=setTimeout(()=>{if(token===seq.current&&!paused.current){engine.cancel();finish(false)}},2400)
   u.onstart=()=>{if(token===seq.current){
    clearTimeout(watchdog);onStart?.()
    beat=performance.now()
    mouth.current=()=>{const t=performance.now()-beat;return (.46+.45*Math.sin(.033*speed*t))*(.84+.16*Math.cos(.015*t))}
   }}
   u.onboundary=()=>{beat=performance.now()}
   u.onerror=()=>finish(false)
   u.onend=()=>finish(true)
   try{engine.speak(u)}catch{finish(false)}
  })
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
 return {prefetchMix,short:actor==='grandpa',sampleState,reading,mouth,unlock,stop,speak,prepareAddress,prepareWinner,prepareQuestion,questionProgress,cancelQuestion:()=>questionSynth.current?.cancel(),previewQuestion,readAddress,chime,enabled,error,names,talking,pause,actor,select,preview,
  questions,winners,
  toggleQuestions(){if(questions)stop();setQuestions(!questions);save('readQuestions',questions?'0':'1')},
  toggleWinners(){if(winners)stop();setWinners(!winners);save('readWinners',winners?'0':'1')},
  lines:actor==='santa'?santaLines:lines,
  title:narrators.find(n=>n.id===actor).title,
  tryLine(text){if(preview)stop();else speak([],text,true)},
  listen(){if(preview)stop();else speak(['test'],null,true)},
  toggle(){stop();if(!enabled)unlock();set(!enabled);save('voice',enabled?'0':'1')},
  toggleNames(){stop();setNames(!names);save('readRepliesOnce',names?'0':'1')}
 }
}

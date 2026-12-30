import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import phrases from './mix-phrases.mjs'
const base='https://raw.githubusercontent.com/bashmakak/mandarin/audio/ded3-mix-v1/mix-voice/'
const site='https://bashmakak.github.io/mandarin/'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage()
 page.on('response',r=>{if(r.url().includes('mix-voice/')||r.url().includes('game.js?')) console.log('Requested:',r.url(),r.status())})
 page.on('requestfailed',r=>{if(r.url().includes('mix-voice/')) console.log('Failed:',r.url(),r.failure())})
 page.on('pageerror',e=>console.log('Page exception:',e.message))
 await page.addInitScript(()=>{
  localStorage.setItem('readQuestions','1')
  localStorage.setItem('readWinners','1')
  window.audit={browser:0,clips:[],started:[]}
  const speak=speechSynthesis.speak.bind(speechSynthesis)
  speechSynthesis.speak=(...a)=>{audit.browser++;return speak(...a)}
  const decode=AudioContext.prototype.decodeAudioData
  const start=AudioBufferSourceNode.prototype.start
  const seen=new WeakMap()
  AudioContext.prototype.decodeAudioData=async function(b,...args){
   const bytes=b.byteLength
   const buf=await decode.call(this,b,...args)
   seen.set(buf,bytes)
   audit.clips.push(bytes)
   return buf
  }
  AudioBufferSourceNode.prototype.start=function(...a){
   audit.started.push([seen.get(this.buffer),this.buffer?.duration,this.context.state])
   return start.apply(this,a)
  }
 })
 await page.goto(site+'?test=1',{waitUntil:'domcontentloaded'})
 await page.locator('.mixPicker').waitFor()
 console.log('Live mixed mode menu ready')
 let entries
 for(let i=0;i<75;i++){
  const r=await fetch(base+'index.json?verify='+i,{signal:AbortSignal.timeout(20000)})
  if(r.ok){entries=await r.json();break}
  if(i%10===0)console.log('Waiting for audio branch',r.status)
  await new Promise(done=>setTimeout(done,15000))
 }
 assert.ok(entries)
 console.log('Manifest',entries.length,'expected',phrases.length)
 const missing=phrases.filter(text=>!entries.some(e=>e[0]===text))
 console.log('Missing:',missing)
 await page.reload({waitUntil:'domcontentloaded'})
 const button=name=>page.getByRole('button',{name,exact:true})
 await page.locator('.mixPicker').click()
 await button('Снять все').click()
 await button('Квиз').click()
 await page.getByRole('button',{name:/^Готово/}).click()
 await page.waitForFunction(()=>audit.clips.length>=3,null,{timeout:25000}).catch(()=>{})
 console.log('Before first question:',await page.evaluate(()=>audit))
 await button('Начать тест').click()
 await page.waitForFunction(()=>audit.started.some(([size])=>size>1000),null,{timeout:18000}).catch(()=>{})
 const a=await page.evaluate(()=>({body:document.body.innerText,audit}))
 console.log(JSON.stringify(a))
 const match=entries.find(([text])=>a.body.replace(/\s+/g,' ').toLowerCase().includes(text.toLowerCase()))
 console.log('Matched question:',match)
 assert.ok(match)
 assert.equal(a.audit.browser,0)
 const confirmed=(a.audit.started.some(([size,duration,state])=>size===match[3]-match[2]&&duration>0.4&&state==='running'))
 console.log('Confirmed exact Qwen question playback:',confirmed)
 const durations=await page.evaluate(async ({base,entries})=>{
  const c=new AudioContext()
  const result=[]
  for(const id of new Set(entries.map(e=>e[1]))){
   const r=await fetch(base+id+'.bin')
   if(!r.ok)throw Error('pack '+id+' HTTP '+r.status)
   const data=await r.arrayBuffer()
   for(const [text,,from,to] of entries.filter(e=>e[1]===id)){
    const clip=await c.decodeAudioData(data.slice(from,to))
    const samples=clip.getChannelData(0)
    if(!samples.some(v=>Math.abs(v)>.03))throw Error('silence '+text)
    result.push(clip.duration)
   }
  }
  await c.close()
  return result
 },{base,entries})
 console.log('Decoded non-silent recordings:',durations.length,'min/max duration',Math.min(...durations),Math.max(...durations))
 assert.equal(durations.length,phrases.length)
 assert.ok(confirmed)
}finally{await browser.close()}
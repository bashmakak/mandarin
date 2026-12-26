import {media} from '../lib/media.js'
export const songs=['Jingle Bells','Deck the Halls B','Christmas Rap','We Wish You','Jingle Bells Calm']

// Keep one media element. A user gesture that starts it should also cover track changes.
export function createPlaylist(audio,storage,notify){
 const read=k=>{try{return storage?.getItem(k)}catch{return null}}
 const save=(k,v)=>{try{storage?.setItem(k,String(v))}catch{}}
 const saved=read('musicLevel')
 const state={index:0,volume:saved!==null&&Number.isFinite(+saved)?Math.max(0,Math.min(1,+saved)):.10,
  enabled:read('silent')!=='1',playing:false,blocked:false,error:false}
 let fade=1,ramp,source=null,watch,unlocked=false,loading=null
 let active=false,ducked=false,serial=0,loaded=false,failures=0,gain=null,destroyed=false
 const update=patch=>{Object.assign(state,patch);if(!destroyed)notify({...state})}
 const wanted=()=>active&&state.enabled&&!destroyed
 function applyVolume(){
  const target=state.volume*fade*(ducked?.18:1)
  if(gain){
   const now=gain.context.currentTime
   gain.gain.cancelScheduledValues(now)
   gain.gain.setTargetAtTime(target,now,ducked?.045:.14)
  }
  try{audio.volume=target}catch{}
 }
 function level(value){
  clearInterval(ramp);fade=1
  state.volume=Math.max(0,Math.min(1,value))
  applyVolume();save('musicLevel',state.volume);update({})
 }
 // The streaming element gets the first chance on every platform. Keep a
 // separate Web Audio path for stalled players and fixed-volume mobile audio.
 function unlock(){
  try{
   if(!gain){
    const c=new (window.AudioContext||window.webkitAudioContext)()
    gain=c.createGain();gain.connect(c.destination);applyVolume()
   }
   if(gain.context.state!=='running')gain.context.resume().catch(()=>{})
   unlocked=true
  }catch{}
 }
 function cancel(){
  clearTimeout(watch)
  loading?.abort();loading=null
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
 }
 async function fallback(n){
  if(n!==serial||!wanted()||!gain||source||loading)return
  const job=loading=new AbortController(),c=gain.context
  try{
   const response=await fetch(audio.src,{signal:job.signal})
   if(!response.ok)throw Error('track')
   const buffer=await c.decodeAudioData(await response.arrayBuffer())
   if(n!==serial||!wanted()||job.signal.aborted)return
   if(c.state!=='running'){if(!source&&audio.paused)update({blocked:true});return}
   const node=c.createBufferSource()
   node.buffer=buffer;node.connect(gain)
   node.onended=()=>{if(source===node&&wanted())play((state.index+1)%songs.length)}
   node.start(0,Math.min(audio.currentTime||0,Math.max(0,buffer.duration-.1)))
   source=node;audio.pause();failures=0
   update({playing:true,error:false,blocked:false})
  }catch{
   if(n===serial&&wanted()&&audio.paused&&!source)update({playing:false,error:true})
  }finally{if(loading===job)loading=null}
 }
 function arm(n){
  clearTimeout(watch)
  if(!gain||source||!wanted())return
  const fixed=audio.volume===1&&state.volume!==1
  if(fixed||state.blocked||audio.error){fallback(n);return}
  const at=audio.currentTime
  watch=setTimeout(()=>{if(audio.paused||audio.currentTime===at)fallback(n)},2200)
 }
 function fadeIn(){
  clearInterval(ramp);fade=0;applyVolume()
  const at=Date.now()
  ramp=setInterval(()=>{
   fade=Math.min(1,(Date.now()-at)/1300)
   applyVolume()
   if(fade>=1)clearInterval(ramp)
  },40)
 }
 function halt(){
  clearInterval(ramp);fade=1
  ++serial;cancel();audio.pause();update({playing:false,blocked:false,error:false})
 }
 function failed(n,error){
  if(n!==serial||!wanted()||source)return
  if(error?.name==='NotAllowedError'||error?.name==='AbortError'){
   update({playing:false,blocked:true});arm(n);return
  }
  if(++failures>=songs.length){update({playing:false,error:true});return}
  play((state.index+1)%songs.length)
 }
 function play(index=state.index){
  if(!wanted())return
  cancel()
  const n=++serial
  if(!loaded||index!==state.index||audio.error||state.error){
   audio.preload='auto';audio.crossOrigin='anonymous';audio.src=media+'music/'+index+'.mp3';loaded=true
  }
  update({index,playing:false,blocked:false,error:false})
  applyVolume()
  if(audio.volume===1&&state.volume!==1){
   if(unlocked&&gain)fallback(n)
   else update({blocked:true})
   return
  }
  try{audio.play()?.catch(e=>failed(n,e))}catch(e){failed(n,e)}
  if(unlocked)arm(n)
 }
 function retry(){
  if(!wanted())return
  unlock()
  if(source)return
  // A pending play() can leave paused=false even though no sound has started.
  if(!state.playing||state.blocked||audio.paused||state.error){
   failures=0
   if(loading&&!audio.error)return
   play()
  }else if(audio.volume===1&&state.volume!==1)arm(serial)
 }
 audio.onended=()=>{if(!source&&wanted())play((state.index+1)%songs.length)}
 audio.onplaying=()=>{if(source||!wanted()){audio.pause();return}failures=0;update({playing:true,blocked:false,error:false})}
 audio.onpause=()=>{if(!source&&audio.paused)update({playing:false})}
 audio.onerror=()=>{if(!source&&audio.error&&wanted()&&state.playing)failed(serial,audio.error)}
 update({})
 return {
  active(on){if(active===on)return;active=on;if(on){fadeIn();play()}else halt()},
  enable(on){state.enabled=on;save('silent',on?'0':'1');failures=0;if(!on)halt();else{if(state.volume===0)level(.10);unlock();update({});play()}},
  select(index){if(!state.enabled||!Number.isInteger(index)||index<0||index>=songs.length)return;failures=0;play(index)},
  duck(on){ducked=on;applyVolume()},level,retry,
  destroy(){destroyed=true;halt();audio.onended=audio.onplaying=audio.onpause=audio.onerror=null;gain?.disconnect();gain?.context.close().catch(()=>{});audio.removeAttribute('src');audio.load()}
 }
}

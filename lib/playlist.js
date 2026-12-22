import {media} from '../lib/media.js'
export const songs=['Jingle Bells','Deck the Halls B','Christmas Rap','We Wish You','Jingle Bells Calm']

// Keep one media element. A user gesture that starts it should also cover track changes.
export function createPlaylist(audio,storage,notify){
 const read=k=>{try{return storage?.getItem(k)}catch{return null}}
 const save=(k,v)=>{try{storage?.setItem(k,String(v))}catch{}}
 const saved=read('musicLevel')
 const state={index:0,volume:saved!==null&&Number.isFinite(+saved)?Math.max(0,Math.min(1,+saved)):.26,
  enabled:read('silent')!=='1',playing:false,blocked:false,error:false}
 let active=false,ducked=false,serial=0,loaded=false,failures=0,gain=null,destroyed=false
 const update=patch=>{Object.assign(state,patch);if(!destroyed)notify({...state})}
 const wanted=()=>active&&state.enabled&&!destroyed
 function applyVolume(){
  const target=state.volume*(ducked?.18:1)
  if(gain){
   const now=gain.context.currentTime
   gain.gain.cancelScheduledValues(now)
   gain.gain.setTargetAtTime(target,now,ducked?.045:.14)
  }else{
   try{audio.volume=target}catch{}
  }
 }
 function level(value){
  state.volume=Math.max(0,Math.min(1,value))
  applyVolume();save('musicLevel',state.volume);update({})
 }
 // Some mobile browsers ignore changes to HTMLMediaElement.volume.
 function connect(){
  if(gain||audio.volume!==1||state.volume===1||!wanted())return
  let context
  try{
   context=new (window.AudioContext||window.webkitAudioContext)()
   context.resume().catch(()=>{})
   const next=context.createGain()
   next.gain.value=state.volume*(ducked?.18:1)
   next.connect(context.destination)
   context.createMediaElementSource(audio).connect(next)
   gain=next
  }catch{context?.close().catch(()=>{})}
 }
 function halt(){
  ++serial;audio.pause();update({playing:false,blocked:false,error:false})
 }
 function failed(n,error){
  if(n!==serial||!wanted())return
  if(error?.name==='NotAllowedError'||error?.name==='AbortError'){
   update({playing:false,blocked:true});return
  }
  if(++failures>=songs.length){update({playing:false,error:true});return}
  play((state.index+1)%songs.length)
 }
 function play(index=state.index){
  if(!wanted())return
  const n=++serial
  if(!loaded||index!==state.index||audio.error||state.error){
   audio.crossOrigin='anonymous';audio.src=media+'music/'+index+'.mp3';loaded=true
  }
  update({index,blocked:false,error:false})
  applyVolume()
  try{audio.play()?.catch(e=>failed(n,e))}catch(e){failed(n,e)}
 }
 function retry(){
  if(!wanted())return
  connect()
  if(gain?.context.state==='suspended')gain.context.resume().catch(()=>{})
  if(state.blocked||audio.paused||state.error){failures=0;play()}
 }
 audio.onended=()=>{if(wanted())play((state.index+1)%songs.length)}
 audio.onplaying=()=>{if(!wanted()){audio.pause();return}failures=0;update({playing:true,blocked:false,error:false})}
 audio.onpause=()=>{if(audio.paused)update({playing:false})}
 audio.onerror=()=>{if(audio.error&&wanted()&&state.playing)failed(serial,audio.error)}
 update({})
 return {
  active(on){if(active===on)return;active=on;if(on)play();else halt()},
  enable(on){state.enabled=on;save('silent',on?'0':'1');failures=0;if(!on)halt();else{update({});play()}},
  select(index){if(!state.enabled||!Number.isInteger(index)||index<0||index>=songs.length)return;failures=0;play(index)},
  duck(on){ducked=on;applyVolume()},level,retry,
  destroy(){destroyed=true;halt();audio.onended=audio.onplaying=audio.onpause=audio.onerror=null;gain?.disconnect();gain?.context.close().catch(()=>{});audio.removeAttribute('src');audio.load()}
 }
}

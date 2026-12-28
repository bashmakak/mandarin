'use client'
import {useEffect,useRef,useState} from 'react'
import {Face} from './cast.jsx'

const ink='#201339',red='#f33351',snow='#fff8e6',gold='#ffd337'
function Mitten(){
 return <g>
  <path fill={red} d="M-19 7C-42-9-24-36-5-35Q16-36 17-11Q32-24 34-10Q33 5 15 13Z"/>
  <rect x="-20" y="6" width="40" height="16" rx="8" fill={snow}/>
  <path d="M-17-19q2-6 10-7" stroke="#ff989a" strokeWidth="4"/>
 </g>
}
function Boot({x,side}){
 return <g transform={'translate('+x+' 314)'}>
  <g className={'boot boot'+side}>
   <path fill="#582850" d="M-24-12h48V60h-48z"/>
   <g transform={side==='L'?'scale(-1 1)':''}>
    <path d="M-26 37H23L26 49Q57 44 57 70Q57 80 46 80H-26Z" fill="#381e42"/>
    <rect x="-28" y="23" width="55" height="21" rx="8" fill={snow}/>
    <path d="M-23 70H51" stroke="#a66349" strokeWidth="6"/>
   </g>
  </g>
 </g>
}
function Prop({pose}){
 if(pose==='clock'||pose==='rewind')return <g transform="translate(256 114)">
  <circle r="54" fill={gold}/><circle r="44" fill={snow}/>
  <path d="M0-40V-34M0 40V34M-40 0H-34M40 0H34" strokeWidth="4"/>
  <path d="M0 0L-19 -9"/><path className="clockNeedle" d="M0 0V-29" stroke="#e62d4f"/>
 </g>
 if(pose==='broadcast')return <g transform="translate(274 148)" fill="#fff7c7"><path d="M-23-50H23Q24-7 0-7Q-24-7-23-50ZM0-7V22M-13 23H13"/><path d="M-15-34H15Q13-13 0-13Q-13-13-15-34" fill={gold} stroke="none"/></g>
 if(pose==='paint')return <g transform="translate(259 100) rotate(23)">
  <path d="M-11 0L-6 136Q0 156 7 136L12 0Z" fill={gold}/>
  <path d="M-12 0Q-39-22 8-66Q5-46 17-31Q30-9 12 0Z" fill="#65ffcd"/>
  <path d="M-14-1H14V20H-14Z" fill="#a2c2ff"/>
 </g>
 if(pose==='inspect')return <g transform="translate(234 121) rotate(-23)">
  <rect x="-10" y="42" width="20" height="102" rx="8" fill={gold}/>
  <circle r="49" fill="#67e5fa" fillOpacity=".42" strokeWidth="12"/>
  <circle r="49" fill="none" stroke="#ffd04b" strokeWidth="5"/>
  <path d="M-30-13Q-28-25-10-30" stroke="white" fill="none"/>
 </g>
 if(pose==='camera')return <g transform="translate(226 115) rotate(14)">
  <path d="M-31-32L-19-51H23L33-32" fill={gold}/>
  <rect x="-62" y="-35" width="124" height="80" rx="14" fill="#6465ad"/>
  <circle r="32" fill="#9ef7ff"/><circle r="19" fill="#201339"/><circle cx="-6" cy="-7" r="6" fill="white" stroke="none"/>
  <rect x="34" y="-24" width="16" height="10" rx="4" fill="#ffdd60" stroke="none"/>
 </g>
 if(pose==='cheer')return <g transform="translate(264 88) rotate(13)">
  <path d="M-28-16H-55Q-60 25-18 25M27-16H55Q60 25 18 25" stroke={gold} fill="none" strokeWidth="13"/>
  <path d="M-36-31H36Q38 25 8 38V61H27V76H-27V61H-8V38Q-38 25-36-31Z" fill={gold}/>
  <path d="M-20-18L-17 1" stroke="#fffad5"/>
 </g>
 if(pose==='bet')return <g transform="translate(260 96)"><circle r="45" fill={gold}/><path d="M0-29L9-9 30-7 14 8 20 29 0 17-20 29-14 8-30-7-9-9Z" fill="#ff7e26"/></g>
 if(pose==='shock'||pose==='think')return <text x="257" y="103" fontSize="112" fontFamily="Russo" transform="rotate(13 257 103)" stroke={ink} strokeWidth="12" paintOrder="stroke" fill={gold}>{pose==='shock'?'!':'?'}</text>
 return null
}

export function Performer({pose,voice,paused=false,walk=false,reading=false,speaking=false,expression='',pace=1}){
 const ref=useRef(null)
 useEffect(()=>{
  const el=ref.current
  if(!el||paused||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  let frame,last=0,previous=-1
  function move(t){
   frame=requestAnimationFrame(move)
   if(t-last<42)return
   last=t
   const sound=voice?.mouth?.current
   const sample=sound?sound():speaking?.47+.33*Math.sin(t*.035*pace)+.16*Math.sin(t*.021*pace):0
   const amount=Math.max(0,Math.min(1,sample))
   if(Math.abs(amount-previous)<.025)return
   previous=amount
   el.style.setProperty('--jaw',String(.14+.87*amount))
   el.style.setProperty('--twitch',(-3.2*amount)+'px')
  }
  frame=requestAnimationFrame(move)
  return ()=>cancelAnimationFrame(frame)
 },[voice?.mouth,paused,speaking,pace])
 return <g ref={ref} className={['performer',pose,walk?'walking':'',reading?'reading':'',paused?'dedPaused':'',expression].join(' ')}
  stroke={ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" style={{'--pace':pace}}>
  <Boot x={126} side="L"/><Boot x={209} side="R"/>
  <g className="torso">
   <path d="M100 178Q27 191 43 304L92 300 113 214M231 178Q304 186 293 302L246 301 217 201" fill="#c91e44"/>
   <path d="M95 170Q165 143 232 171L262 311Q161 339 70 308Z" fill={red}/>
   <path d="M105 180L166 263 224 180" fill={snow}/><path d="M144 203L166 258 189 200Z" fill="#242a66"/>
   <path d="M98 165L74 203 122 210 103 227 165 263ZM234 165L256 203 204 210 222 227 166 263Z" fill="#fc5d65"/>
   <path d="M80 262Q167 273 251 261L254 287Q171 299 76 287Z" fill="#3c2342"/>
   <rect x="141" y="259" width="53" height="38" rx="6" fill={gold}/><rect x="155" y="271" width="26" height="14" rx="3" fill={ink} stroke="none"/>
   <path d="M71 299Q161 319 260 299Q280 307 267 330Q164 357 67 328Q50 310 71 299Z" fill={snow}/>
   <g className="dedTilt"><svg x="50" y="-4" width="230" height="235" overflow="visible"><Face puppet n={0}/></svg></g>
   {pose==='glasses'&&<g fill="#89ecff" fillOpacity=".35" strokeWidth="7" className="glasses"><circle cx="132" cy="104" r="29"/><circle cx="198" cy="104" r="29"/><path d="M161 102H169M102 101L85 88M227 101L245 87"/></g>}
   {pose==='inspect'&&<path d="M115 96l23 6M173 102l26-10" fill="none" strokeWidth="8"/>}
   {pose==='broadcast'&&<g className="notes">
    <g className="pageUnfold">
     <path d="M75 212Q116 199 160 219Q202 202 250 217L236 307Q194 302 158 318Q117 294 83 303Z" fill="#fff3cd"/>
     <path d="M161 220L158 310M93 232L142 241M97 249L136 257M103 265L143 274M180 235L231 230M181 251L221 248" stroke="#c68e76" strokeWidth="4"/>
     <circle cx="210" cy="275" r="13" fill="#eb2449" strokeWidth="4"/>
    </g>
   </g>}
   <g className="leftGlove"><path d="M72 266L64 232" strokeWidth="42"/><path d="M72 266L64 232" stroke={red} strokeWidth="30"/><g transform="translate(63 223) rotate(-20)"><Mitten/></g></g>
   <Prop pose={pose}/>
   <g className="rightGlove"><path d="M267 264L272 201" strokeWidth="46"/><path d="M267 264L272 201" stroke={red} strokeWidth="33"/><g transform="translate(275 186) rotate(10)"><Mitten/></g></g>
  </g>
 </g>
}
function propFor(s){
 if(s.stage==='final')return 'cheer'
 if(s.stage==='lobby'||s.stage==='compose')return 'hello'
 if(s.stage==='show'||s.stage==='unmask')return s.players.some(p=>p.gain>0)?'cheer':'shock'
 if(['vote','guess','identify'].includes(s.stage))return 'inspect'
 if(s.stage==='bet')return 'bet'
 if(s.drawing||['draw','artist','portrait','chain'].includes(s.kind))return 'paint'
 if(s.stage==='upload'||s.kind==='meme'||s.film)return 'camera'
 if(['quiz','puzzle','odd'].includes(s.kind))return 'think'
 return ['hello','think','shock'][s.idx%3]||'hello'
}
export function Cameo({s,voice,spot='dedRail',hold=false}){
 const [urgent,set]=useState(false),[late,wait]=useState(false),[rewind,back]=useState(false)
 useEffect(()=>{
  if(!s.party||s.paused||!s.due)return
  const delay=Math.max(0,s.due-s.server-(s.duration-15)*1000)
  const id=setTimeout(()=>wait(true),delay)
  if(s.boostAt&&s.server-s.boostAt<2300)back(true)
  const h=setTimeout(()=>back(false),2300)
  return()=>{clearTimeout(id);clearTimeout(h)}
 },[s.turn,s.boostAt,s.paused])
 const timed=s.due&&!s.paused&&!hold&&s.duration>=18&&s.stage!=='show'
 useEffect(()=>{
  if(!timed||s.practice)return
  set(false);const t=setTimeout(()=>set(true),Math.max(0,s.due-s.server-5000))
  return ()=>clearTimeout(t)
 },[s.turn,s.server,s.due,timed,s.practice])
 const last=timed&&(s.practice?s.due-s.server<5000:urgent)
 const winner=s.stage==='show'&&s.pool?.[0]
 const long=winner&&winner.votes&&typeof winner.data==='string'&&winner.data.length>55
 const drop=winner&&winner.possible>1&&winner.votes===winner.possible
 const sleep=late&&s.stage==='task'&&!last&&!rewind&&s.idx%2===0
 const pose=rewind?'rewind':last?'clock':long?'glasses':propFor(s)
 const right=spot==='dedRail'&&((s.idx%2===0)===['vote','guess','identify','write','caption'].includes(s.stage))
 return <span aria-hidden="true" className={'cameo '+(drop?'tumble ':sleep?'nap ':'')+spot+' '+(right?'rightSide':'leftSide')}>
  <svg viewBox="0 -6 333 250" overflow="visible"><Performer pose={pose} paused={s.paused||hold} voice={voice}/></svg>
 </span>
}

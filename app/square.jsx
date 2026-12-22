'use client'
import {memo} from 'react'
import {Performer} from './ded.jsx'
const trees=[[38,387,1],[170,372,.64],[865,380,.7],[945,401,1.08],[264,370,.52],[758,365,.49]]
const Scenery=memo(function Scenery(){
 return <>
  <defs>
   <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#16184f"/><stop offset=".58" stopColor="#513196"/><stop offset="1" stopColor="#ed76a8"/></linearGradient>
   <radialGradient id="spot"><stop stopColor="#fffbb5" stopOpacity=".4"/><stop offset="1" stopColor="#fff3a1" stopOpacity="0"/></radialGradient>
   <linearGradient id="ice" x2="0" y2="1"><stop stopColor="#e9fbff"/><stop offset="1" stopColor="#8881e0"/></linearGradient>
  </defs>
  <rect width="1000" height="510" fill="url(#sky)"/>
  <ellipse cx="505" cy="248" rx="430" ry="310" fill="url(#spot)"/>
  {Array.from({length:64},(_,i)=><circle key={i} cx={(139*i+21)%990} cy={38+(37*i)%242} r={i%3+1} fill="#fff5c1" opacity=".8"/>)}
  <path d="M0 348L190 195 343 335 554 186 677 293 791 208 1000 350V392H0Z" fill="#534fa6"/>
  {Array.from({length:15},(_,i)=><g key={i} transform={'translate('+i*73+' '+(280+i*57%47)+')'} fill="#333471">
   <path d="M-23 96V5L12-25 46 5V96Z"/>
   <path d="M-25 7L12-25 48 7" fill="none" stroke="#bfdcff" strokeWidth="8" strokeLinecap="round"/>
   <path d="M-8 22V38M12 22V38M31 22V38" stroke={i%2?'#ffcd5f':'#e89b83'} strokeWidth="9"/>
  </g>)}
  <path fill="url(#ice)" d="M0 377Q198 338 388 377Q617 353 750 367Q869 348 1000 370V510H0Z"/>
  <path fill="#fff" opacity=".7" d="M0 452Q220 407 550 441T1000 430V510H0Z"/>
  {trees.map(([x,y,k])=><g key={x} transform={'translate('+x+' '+y+') scale('+k+')'}>
   <path d="M0-276L-73-164H-49L-97-89H-70L-121 0Q0 21 121 0L70-89H97L49-164H73Z" fill="#126084" stroke="#201744" strokeWidth="7" strokeLinejoin="round"/>
   {[-161,-87,-2].map((h,i)=><g key={h} transform={'translate(0 '+h+') scale('+(1+i*.36)+')'}>
    <path d="M-67-4Q-48 18-21-3Q0 18 20-3Q44 14 67-4" stroke="#d4f7ff" strokeWidth="10" strokeLinecap="round" fill="none"/>
    <path d="M-40-35Q0 5 40-35" stroke="#ffca61" strokeWidth="3" fill="none"/>
    {[-36,-19,0,19,36].map((n,j)=><circle key={n} cx={n} cy={-9-n*n/80} r="5" fill={['#ffc82e','#ff316b','#9affcd'][(i+j)%3]}/>)}
   </g>)}
   <path fill="#ffdb4a" stroke="#392245" strokeWidth="4" d="M0-308L9-287 31-284 14-269 20-244 0-258-22-244-16-269-32-284-10-287Z"/>
  </g>)}
  <path d="M-100-14Q130 158 407-11M580-7Q824 139 1100-16" stroke="#221646" strokeWidth="8" fill="none"/>
  {Array.from({length:20},(_,i)=>{
   const u=(i%10+1)/11,x=i<10?-100+460*u+47*u*u:580+488*u+32*u*u,y=i<10?-14+344*u-341*u*u:-7+292*u-301*u*u
   return <g key={i} transform={'translate('+x+' '+y+') rotate('+(i%2?12:-12)+')'}><path d="M0 0v12" stroke="#271947" strokeWidth="10"/><ellipse cy="21" rx="9" ry="13" fill={['#ff4569','#ffd84e','#47f9d5'][i%3]} stroke="#27204e" strokeWidth="3"/></g>
  })}
  <g className="flakeDrift">{Array.from({length:42},(_,i)=><circle key={i} cx={(233*i+9)%1000} cy={-160+(83*i)%550} r={2+i%4} fill="white" opacity=".46"/>)}</g>
 </>
})
function BroadcastMic(){
 return <g stroke="#211437" strokeLinejoin="round" strokeWidth="6" transform="translate(630 240)">
  <ellipse cx="2" cy="194" rx="55" ry="10" fill="#574893" stroke="none"/>
  <path d="M-6 44H6V178H-6Z" fill="#9c7d97"/>
  <path d="M-40 190Q-39 167-7 169H7Q38 167 40 190Z" fill="#5c5489"/>
  <g transform="rotate(-21)">
   <path d="M-42-9Q-46 51 0 51Q45 50 42-9" fill="none" strokeWidth="10"/>
   <rect x="-32" y="-62" width="64" height="94" rx="26" fill="#ffbe47"/>
   <path d="M-21-39H20M-22-24H22M-22-9H22M-19 6H19" fill="none" strokeLinecap="round"/>
   <path d="M-20-48Q-9-61 7-55" stroke="#fffaac" strokeWidth="5" fill="none"/>
  </g>
 </g>
}
const clamp=v=>Math.min(1,Math.max(0,v))
const ease=v=>v*v*(3-2*v)
export function Square({s,voice,elapsed,freeze,spoken}){
 const cue=s.cue,entry=cue.entrance,travel=entry?clamp(elapsed/3.3):1
 const x=entry?-310+625*(1-(1-travel)**1.43)+Math.sin(travel*Math.PI)*32:315
 const zoom=1+.38*ease(clamp((elapsed-3.1)/1.7))
 const ready=elapsed>=3.3
 const mood=cue.closing?'salute':entry?'arrival':cue.answer?['leanIn','amazed','smug'][cue.number%3]:'serious'
 const pace=s.speed||1
 return <svg className="winterShow" viewBox="0 0 1000 500" role="img" aria-label="Дед Мороз у микрофона на заснеженной площади">
   <Scenery/>
   <g transform={'translate(500 20) scale('+zoom+') translate(-500 -20)'}>
    <ellipse cx={x+170} cy="435" rx="144" ry="16" fill="#372574" opacity=".33"/>
    <g transform={'translate('+x+' 39)'}>
     <Performer pose="broadcast" voice={voice} paused={freeze} pace={pace} walk={!ready} reading={ready&&!cue.closing} speaking={spoken} expression={mood}/>
    </g>
    <BroadcastMic/>
   </g>
  </svg>
}

'use client'
import {useLayoutEffect,useRef,useSyncExternalStore} from 'react'
import {rig} from './acting.js'
import {Puppet} from './puppet.jsx'
import {sideStage} from './direction.js'

export function Performer(props){
 const node=useRef(null),latest=useRef(props)
 useLayoutEffect(()=>{latest.current=props})
 useLayoutEffect(()=>rig(node.current,latest),[])
 return <g className="winterActor" ref={node}><Puppet deal={props.question?'question':props.pose==='deal'}/></g>
}

export function Footlights(){
 return <g stroke="#211330" strokeWidth="5" strokeLinejoin="round">
  <ellipse cx="166" cy="413" rx="172" ry="19" fill="#231139" stroke="none" opacity=".37"/>
  <path d="M1 385Q-7 371 27 372L118 359Q208 346 323 373Q351 391 312 411Q167 437 14 410Z" fill="#a788e6"/>
  <path d="M9 398Q-27 381 6 363Q7 340 35 349Q52 327 79 354Q193 331 271 356Q298 328 315 352Q349 349 339 372Q363 400 309 396Q291 416 254 400Q117 418 56 396Q29 412 9 398Z" fill="#fffbed"/>
  <ellipse cx="166" cy="385" rx="110" ry="14" fill="#b5abe7" stroke="none"/>
 </g>
}
const wide=matchMedia('(min-width:901px)')
function watchWidth(update){
 wide.addEventListener('change',update)
 return ()=>wide.removeEventListener('change',update)
}
export function Cameo({s,voice,spot='dedRail',hold=false}){
 const desktop=useSyncExternalStore(watchWidth,()=>wide.matches)
 const rail=spot==='dedRail',side=desktop&&rail&&sideStage(s)
 if(rail&&s.speechPending&&s.opts)return null
 const right=rail&&(side?s.idx%2===1:((s.idx%2===0)===['vote','guess','identify','write','caption'].includes(s.stage)))
 return <span aria-hidden="true" className={'cameo '+spot+' '+(right?'rightSide':'leftSide')+(side?' onFloor':'')+(s.paused||hold?' stopMotion':'')}>
  <svg viewBox={side?'-28 -22 388 462':'-11 -7 355 268'}>
   {side&&<Footlights/>}
   <Performer s={spot==='breakTime'?null:s} pose={spot==='breakTime'?'welcome':undefined} paused={s.paused||hold} voice={voice}/>
  </svg>
 </span>
}

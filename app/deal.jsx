import {useEffect,useRef,useState,useLayoutEffect} from 'react'
import {Performer,Footlights} from './ded.jsx'

// The deal never receives answer text or the correct index.
export function DealArt({voice,paused=false,pace=1,question=false}){
 return <svg className="dealArt" viewBox="-20 -12 545 457" aria-hidden="true">
  <Footlights/>
  <ellipse cx="361" cy="409" rx="131" ry="17" fill="#211239" opacity=".45"/>
  <g stroke="#211330" strokeWidth="7" strokeLinejoin="round">
   <path d="M259 251Q269 218 344 219Q423 212 439 253L422 300H264Z" fill="#ff6372"/>
   <ellipse cx="351" cy="257" rx="86" ry="24" fill="#591346"/>
  </g>
  <Performer question={question} pose="deal" voice={voice} paused={paused} pace={pace}/>
  <g stroke="#211330" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
   <path d="M286 291Q221 311 225 379Q225 419 288 416Q360 426 426 415Q506 419 477 345Q460 307 407 292Z" fill="#f43154"/>
   <path d="M226 365Q249 409 365 398Q462 388 432 306Q507 349 471 400Q449 425 294 415Q223 418 226 365" fill="#b91850" stroke="none"/>
   <path d="M248 358Q251 338 275 327" stroke="#ff98a7" strokeWidth="10" fill="none"/>
   <path d="M263 249Q339 279 434 248Q453 241 443 264L414 295Q363 313 281 296L252 264Q239 241 263 249Z" fill="#fc3b57"/>
   <path d="M301 294L282 275M388 297L410 271M332 297L337 281" fill="none" stroke="#b91850" strokeWidth="8"/>
   <path d="M283 292Q349 310 417 290" strokeWidth="20" fill="none"/>
   <path d="M283 292Q349 310 417 290" stroke="#ffda40" strokeWidth="9" fill="none"/>
   <path d="M409 295Q429 264 446 282Q459 304 412 295Q443 303 437 330Q411 339 409 295" fill="#ffbf3b" strokeWidth="5"/>
   <circle cx="409" cy="295" r="11" fill="#ffe767" strokeWidth="5"/>
   <g transform="translate(347,358)" stroke="#fffae5" strokeWidth="7">
    {[0,60,120].map(a=><path key={a} transform={'rotate('+a+')'} d="M0-35V35M-9-28L0-19L9-28M-9 28L0 19L9 28" fill="none"/>)}
   </g>
  </g>
 </svg>
}

export function AnswerDeal({voice,paused,pace}){
 return <div className="answerDeal" role="status">
  <DealArt voice={voice} paused={paused} pace={pace}/>
  <span>Варианты появятся после озвучки</span>
 </div>
}

// Phones wait for the room's release signal. Only the device playing the
// question can show the precise fraction remaining in the decoded clip.
export function DealClock({mouth,paused}){
 const ring=useRef(null)
 useEffect(()=>{
  if(!mouth||paused)return
  let frame
  const tick=()=>{
   const progress=mouth.current?.progress?.()
   if(progress!=null){
    ring.current.classList.add('measured')
    ring.current.setAttribute('stroke-dasharray',Math.max(.1,138.23*(1-progress))+' 139')
   }
   frame=requestAnimationFrame(tick)
  }
  tick()
  return ()=>cancelAnimationFrame(frame)
 },[mouth,paused])
 return <div className={'timer dealClock'+(paused?' stopped':'')} role="img" aria-label="Дед читает вопрос. Время на ответ ещё не идёт">
  <svg viewBox="0 0 48 48" aria-hidden="true">
   <circle ref={ring} cx="24" cy="24" r="22" fill="none" stroke="#ffdb4a" strokeWidth="3" strokeDasharray="99 40" strokeLinecap="round"/>
   {[10,20,28,16,9].map((h,i)=><path key={i} d={'M'+(12+i*6)+' '+(24-h/2)+'v'+h} stroke="#fff9e9" strokeWidth="3.6" strokeLinecap="round" style={{animationDelay:-i*.18+'s'}}/>)}
  </svg>
 </div>
}

// Mounted across turns. A reconnect, a new ballot and a pause are not new rounds.
export function RoundDeal({s,voice,hold=false}){
 const previous=useRef(s.idx)
 const [turn,setTurn]=useState(null)
 useLayoutEffect(()=>{
  if(previous.current!==s.idx){
   previous.current=s.idx
   if(s.idx>=0&&s.idx<s.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches)setTurn(s.turn)
  }
 },[s.idx,s.turn,s.length])
 if(turn!==s.turn||turn==null)return null
 const paused=!!(hold||s.paused)
 return <div className={'roundDeal'+(s.speechPending?' readingQuestion':'')} aria-hidden="true"
  style={{animationPlayState:paused?'paused':'running'}}
  onAnimationEnd={e=>{if(e.target===e.currentTarget)setTurn(null)}}>
  <div><DealArt question voice={voice} paused={paused} pace={1.65}/>
   <b>Раунд {s.idx+1}</b></div>
 </div>
}

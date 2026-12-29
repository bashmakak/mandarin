import {memo} from 'react'
const snow='#fff9e9',ink='#211330',red='#f6314e',gold='#ffd743'

function Hand({side}){
 return <g className={'mitten '+side}><g transform={side==='left'?'scale(-1 1)':''}>
  <path d="M-19 9C-24 0-22-9-33-16Q-40-32-21-26C-19-61 27-54 25-18Q25 6 17 10Z" fill={red}/>
  <path d="M18-32Q24-12 9 2L17 4Q27-13 18-32" fill="#ca194c" stroke="none"/>
  <path d="M-12-33Q-7-42 2-40" fill="none" stroke="#ff9e99" strokeWidth="4"/>
  <path d="M-20 1Q-32 6-24 22Q-3 28 24 22Q30 9 22 3Q0 6-20 1Z" fill={snow}/>
 </g></g>
}
function Boot({side}){
 return <g className={'boot '+side}><g transform={side==='left'?'scale(-1 1)':''}>
  <path fill="#642d56" d="M-23-76H21V-31Q55-37 55-7L49 0H-24Z"/>
  <path fill="#35213d" d="M-24-11H54L51 1H-24Z"/>
  <path d="M-26-48Q-32-58-25-67H24Q30-59 26-48Z" fill={snow}/>
  <path d="M26-24Q35-29 41-24" fill="none" stroke="#c4636d" strokeWidth="4"/>
 </g></g>
}
function Head(){
 return <g className="skull">
  <path d="M79 76Q62 14 114 11Q192-13 235 28L274 70L211 85Z" fill={red}/>
  <path d="M176 12Q217 25 218 51L263 63Q221 16 176 12" fill="#c5144a" stroke="none"/>
  <path d="M98 41Q108 23 141 21" stroke="#ff9796" strokeWidth="9" fill="none"/>
  <g className="pompom"><path d="M247 61Q249 42 264 50Q281 39 288 55Q307 56 300 74Q310 89 292 94Q285 114 268 100Q249 106 247 89Q229 83 240 69Z" fill={snow}/><path d="M254 86Q273 96 290 76Q290 89 283 90Q280 102 268 94Q257 99 254 86" fill="#e0d7ed" stroke="none"/></g>
  <path d="M89 95Q50 102 64 131Q36 158 70 175Q61 209 104 209Q111 239 142 227Q166 258 190 227Q223 239 230 208Q269 208 262 174Q295 150 268 129Q282 99 241 96Z" fill={snow}/>
  <path d="M76 172Q92 193 112 185Q124 211 148 201Q168 224 185 202Q215 208 223 187Q245 193 255 170Q257 199 226 201Q218 231 188 219Q164 247 144 218Q113 229 111 200Q81 205 76 172" fill="#d9d4f7" stroke="none"/>
  <path d="M82 124Q77 58 122 51H214Q255 65 249 127Q257 164 207 159L166 149L123 157Q73 170 82 124Z" fill="#ffb57d"/>
  <path d="M86 89Q58 92 61 66Q62 39 99 42Q143 27 214 39Q264 38 257 68Q259 91 234 84Q157 70 86 89Z" fill={snow}/>
  <path d="M73 73Q158 49 243 67" stroke="#f2e6df" fill="none" strokeWidth="7"/>
  <g className="features">
  {[-1,1].map(side=><g key={side} transform={'translate('+(166+side*32)+' 109)'}>
   <ellipse cx={side*28} cy="30" rx="14" ry="8" fill="#ff7069" stroke="none"/>
   <g className="eye"><ellipse rx="30.6" ry="32" fill="#fff" strokeWidth="5"/>
    <path d="M-24 7Q0 40 25 6Q15 31-4 28Q-20 26-24 7" fill="#e7e2ff" stroke="none"/>
    <g className="pupil" stroke="none"><circle r="14" fill={ink}/><circle cx="-4" cy="-6" r="4.3" fill="white"/><circle cx="6" cy="3" r="2" fill="#d3cfff"/></g>
   </g>
   <path className={side===1?'brow right':'brow left'} d="M-25-23Q-18-43 9-37Q28-33 20-23Q9-26-5-23Q-29-12-25-23Z" strokeWidth="4.5" fill={snow}/>
  </g>)}
  <g className="jaw">
   <path d="M133 163Q166 173 201 159Q194 204 164 200Q139 197 133 163Z" fill={ink}/>
   <path d="M146 188Q154 177 165 184Q174 177 184 187Q165 208 146 188Z" fill="#ff6282" stroke="none"/>
   <path d="M144 164L148 174Q166 180 188 172L192 162Z" fill="#fff" stroke="none"/>
  </g>
  <g className="whiskers">
   <path d="M166 149C125 111 107 168 73 137Q78 189 147 166Q167 157 185 166Q250 189 258 137C222 168 204 111 166 149Z" fill={snow}/>
   <path d="M99 161Q117 168 138 153M230 161Q214 167 196 153" fill="none" stroke="#e9dbdf" strokeWidth="5"/>
  </g>
  <ellipse cx="166" cy="138" rx="25" ry="19" fill="#ff334b"/>
  <ellipse cx="158" cy="131" rx="9" ry="4.8" fill="#ffeff0" stroke="none"/>
  <g className="specs" stroke="#41244a" strokeWidth="6" fill="#69e8fc" fillOpacity=".24">
   <circle cx="130" cy="116" r="32"/><circle cx="202" cy="116" r="32"/>
   <path d="M162 113H170M98 109L78 94M234 109L254 94" fill="none"/>
   <path d="M108 116L125 96M179 117L196 97" fill="none" stroke="white" opacity=".8"/>
  </g>
  <g className="bubble" strokeWidth="4">
   <path d="M184 142Q200 141 202 124C213 74 280 107 252 144Q237 165 217 151Q200 143 184 146Z" fill="#7ef4ff" fillOpacity=".77"/>
   <path d="M217 121Q226 110 236 116" stroke="white" strokeWidth="7" fill="none"/>
  </g>
  </g>
 </g>
}
function Tools(){
 return <>
 <g className="tool clockwork">
  <path d="M0-11V-130" strokeWidth="14"/>
  <path d="M-34-110Q-7-136 1-113M-50-109Q-24-143-10-118L-33-93Z" fill={gold}/>
  <circle cy="-70" r="48" fill="#ffad2d"/>
  <circle cy="-70" r="37" fill={snow} strokeWidth="4"/>
  <g transform="translate(0 -70)"><path d="M0-30V-25M30 0H25M0 30V25M-30 0H-25M0 0L-14-10"/>
   <path className="hand" d="M0 0V-26" stroke="#f1344c" strokeWidth="6"/><circle r="5" fill={ink} stroke="none"/></g>
 </g>
 <g className="tool mic">
  <path d="M-10 19L-16-48H16L10 19Z" fill="#796fa7"/><circle cy="-62" r="26" fill="#55446c"/>
  <path d="M-23-63H23" stroke="#bcaae1" strokeWidth="5"/><path d="M-13-41H13" stroke={gold} strokeWidth="5"/>
 </g>
 <g className="tool magnifier">
  <path d="M0 18V-85" strokeWidth="20"/><path d="M0 18V-85" stroke={gold} strokeWidth="9"/>
  <circle cy="-99" r="47" fill="#56ddff" fillOpacity=".33" strokeWidth="9"/>
  <path d="M-30-102Q-29-124-9-130" stroke="white" strokeWidth="9" fill="none"/>
 </g>
 <g className="tool brush">
  <path d="M-3 25L-12-90H12L4 25Z" fill={gold}/><path d="M-13-89Q-35-113 1-149Q38-112 13-89Z" fill="#76fcd4"/>
  <rect x="-15" y="-94" width="30" height="22" rx="5" fill="#aaafff"/>
 </g>
 <g className="tool camera">
  <rect x="-45" y="-97" width="95" height="69" rx="14" fill="#8870e4"/>
  <path d="M-32-98L-26-112H7L17-98Z" fill="#ffd850"/>
  <circle cy="-64" r="25" fill="#8de8fa"/><circle cy="-64" r="15" fill="#271940"/>
  <circle cx="-5" cy="-68" r="5" fill="white" stroke="none"/>
  <rect x="22" y="-89" width="16" height="11" fill={snow} stroke="none"/>
  <path className="flash" d="M29-145L37-94L76-118L47-81L86-56L36-71L30-29L22-71L-18-55L13-84L-15-119L23-94Z" fill="#fff7a4" strokeWidth="3"/>
 </g>
 <g className="tool trophy">
  <path d="M-30-103H-57Q-59-58-21-64M30-103H57Q59-58 21-64M0-60V-14" strokeWidth="12"/>
  <path d="M-30-103H-57Q-59-58-21-64M30-103H57Q59-58 21-64M0-60V-14" stroke={gold} strokeWidth="6"/>
  <path d="M-38-114H38Q34-51 0-49Q-34-51-38-114ZM-26-25Q0-34 26-25V-9H-26Z" fill={gold}/>
  <path d="M-19-96L-11-95L-7-82" fill="none" stroke="#fffacc" strokeWidth="7"/>
 </g>
 <g className="tool toast"><path d="M-19-114H19Q21-63 0-60Q-21-63-19-114ZM0-60V-23M-14-23H14" fill="#fffdeb"/><path d="M-12-93H12Q8-69 0-69Q-8-69-12-93" fill={gold} stroke="none"/></g>
 <g className="tool coin"><circle cy="-66" r="41" fill={gold}/><path d="M0-96L8-74 32-74 13-60 20-37 0-52-20-37-13-60-32-74-8-74Z" fill="#fb714c" strokeWidth="4"/></g>
 </>
}
function QuestionCard(){
 return <g className="answerBack" strokeWidth="6">
  <rect x="-56" y="-141" width="112" height="140" rx="14" fill="#fff6dc"/>
  <rect x="-47" y="-132" width="94" height="122" rx="9" stroke="none" fill="#ffdb42"/>
  <text x="0" y="-43" textAnchor="middle" fill="#78ffdc" stroke="#24132e" paintOrder="stroke" style={{font:'bold 98px sans-serif'}}>?</text>
 </g>
}
function AnswerCards(){
 return <g className="answerCards">
  {['#673abb','#bf2867','#166889','#186957'].map((color,i)=>
   <g key={color} className="answerBack">
    <rect x="-32" y="-140" width="64" height="136" rx="11" fill="#fff6dc" strokeWidth="5.5"/>
    <rect x="-25" y="-133" width="50" height="122" rx="6" stroke="none" fill={color}/>
    <text x="0" y="-96" textAnchor="middle" fill="#fff9ee" stroke="none" style={{font:'35px Russo'}}>{'АБВГ'[i]}</text>
    <path d="M0-85L5-73L16-69L5-65L0-53L-5-65L-16-69L-5-73Z" fill="#ffdf51" stroke="none"/>
   </g>)}
 </g>
}

export const Puppet=memo(function Puppet({deal}){
 return <g stroke={ink} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
  <Boot side="left"/><Boot side="right"/>
  <g className="coat">
   {['left','right'].map(side=><g key={side}>
    <path className={'arm '+side} strokeWidth="54"/><path className={'arm '+side} stroke="#cf1741" strokeWidth="41"/>
   </g>)}
   <path d="M91 195Q166 154 241 195Q265 234 266 324Q166 360 65 324Q66 242 91 195Z" fill={red}/>
   <path d="M72 319Q84 222 134 214L173 254Q216 240 229 206Q247 226 261 318Q201 343 72 319" fill="#c5173b" stroke="none"/>
   <path d="M89 206L115 190 169 245 215 190 244 206 222 229 232 244 169 282 102 241 111 228Z" fill="#ff634e"/>
   <path d="M153 224L179 224 181 326H150Z" fill={snow}/>
   <path d="M74 269Q163 285 257 266L261 294Q168 315 70 296Z" fill="#402142"/>
   <rect x="139" y="266" width="54" height="40" rx="7" fill={gold}/><rect x="153" y="278" width="26" height="15" rx="4" fill="#70314b" strokeWidth="4"/>
   <path d="M67 310Q162 328 266 307Q287 336 257 342Q167 359 73 343Q49 338 67 310Z" fill={snow}/>
   <Head/>
   <g className="pageProp">
    <path d="M76 206Q118 193 167 213Q204 201 251 210L237 304Q197 295 167 313Q121 297 93 305Z" fill="#fff2c9"/>
    <path d="M167 219V303M105 228L141 235M108 245L143 252M183 231L226 225M183 248L218 244" stroke="#cd9468" strokeWidth="5"/>
    <circle cx="207" cy="277" r="12" fill={red}/>
   </g>
   <g className="grip">{deal==='question'?<QuestionCard/>:deal?<AnswerCards/>:<Tools/>}</g>
   <Hand side="left"/><Hand side="right"/>
   <g className="jolt" stroke={gold} strokeWidth="9"><path d="M46 69L18 52M44 91L7 96M65 45L61 21M294 36L318 14M303 61L341 57"/></g>
  </g>
 </g>
})

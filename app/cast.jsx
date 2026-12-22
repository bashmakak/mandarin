const ink="#211337"
export const names=['Дед Мороз','Снегурочка','Олень','Мандарин','Снегобоб','Подарок','Пингвин','Ёлочка','Пряник','Кот','Оливье','Заяц']
const shade=['#ff4359','#55daff','#f9a251','#ff9623','#c1fffe','#fa4690','#414670','#58dc91','#cd773c','#eba950','#a5df67','#c9afff']
export function Face({n=0,cls='',puppet=false}) {
 const A=n===0, B=n===1, D=n===2, eyesY=A?97:B?100:D?104:102
 return <svg viewBox="0 0 200 204" className={puppet?'actorHead':'face '+cls} role="img" aria-label={names[n]} xmlns="http://www.w3.org/2000/svg">
 <g stroke={ink} strokeLinecap="round" strokeLinejoin="round" strokeWidth="5.8" fill={shade[n]}>
 {n===11&&[-1,1].map(i=><g key={i} transform={'rotate('+(i*23)+' 100 91)'}><ellipse cx="100" cy="51" rx="20" ry="47"/><ellipse cx="100" cy="51" rx="8" ry="31" stroke="none" fill="#ff87bd"/></g>)}
 {D&&[-1,1].map(i=><g key={i} transform={i===1?'translate(200 0) scale(-1 1)':''}>
 <path fill="#ac562f" d="M72 84 Q36 80 19 49 Q11 31 24 30 Q32 30 38 45 L43 49 Q41 18 50 16 Q64 13 60 54 L71 59 Q59 22 71 20 Q85 20 87 68 Z"/>
 <path d="M65 98 Q30 64 5 81 Q12 118 55 119Z"/><path stroke="#d06042" d="M19 89L42 103"/>
 </g>)}
 {B&&<><path fill="#ffd156" d="M53 89 Q10 101 34 133 Q10 149 28 162 L13 182 L51 175 L49 161 Q67 154 56 139 Q84 126 53 89 M149 89 Q190 101 166 133 Q190 149 172 162 L187 182 L149 175 L151 161 Q133 154 144 139 Q116 126 149 89"/><path fill="#67e7ff" d="M44 122 Q17 68 28 51 L100 8 L172 51 Q180 82 153 127Z"/><path fill="none" stroke="white" d="M39 72L40 59 100 24 159 58 160 72"/><path fill="#fd4a90" d="M88 42L100 27 112 42 100 58Z"/><ellipse fill="#ffe470" cx="100" cy="112" rx="72" ry="61"/></>}
 {n===9&&<path d="M39 98L27 32 88 60H120L173 30 162 108"/>}
 {n===3&&<path fill="#7ee169" d="M96 68Q117 9 167 27 Q151 72 96 68Z"/>}
 {n===5?<><rect x="34" y="65" width="132" height="112" rx="12"/><path fill="#ffca46" d="M87 74H112V177H87ZM99 54C20 59 54 -27 99 54C140 -27 181 62 99 54Z"/><rect x="25" y="49" width="150" height="33" rx="9"/></>:
 n===7?<><path d="M100 25L157 90 143 90 173 131 155 131 184 170 Q100 189 16 170L46 130 28 130 56 89 44 89 Z"/><path fill="#ffca1d" d="M100 5L110 24 132 26 116 41 119 61 100 50 80 61 85 40 68 26 90 24Z"/></>:
 <ellipse cx="100" cy="116" rx={D?58:A?70:B?59:71} ry={D?70:64} fill={A||B?'#ffbe8d':n===4?'#fff':D?'#cd7435':shade[n]}/>}
 {n===6&&<path fill="white" d="M42 128Q35 48 100 87 Q166 48 158 128 Q148 171 100 176Q52 170 42 128Z"/>}
 {n===8&&<ellipse cx="100" cy="116" rx="57" ry="52" fill="none" stroke="#fff" strokeWidth="7" strokeDasharray="8 12"/>}
 {n===10&&<><path fill="#fff" d="M42 100Q8 69 44 63 Q35 33 73 49 Q103 18 119 50 Q158 26 160 62 Q193 72 159 98Z"/><path stroke="#fc8250" strokeWidth="12" d="M62 68l5 -2M116 65l5 2"/><circle cx="90" cy="59" r="7"/><path fill="#66c5ff" d="M25 125H175 Q166 184 100 184Q34 184 25 125Z"/></>}
 {A&&<path fill="#fff9ed" d="M38 99Q6 118 35 141Q23 170 60 170Q60 191 86 183Q100 207 119 181Q148 193 147 169 Q188 165 167 140 Q194 112 159 96L132 118H65Z"/>}
 {D&&<ellipse cx="101" cy="148" rx="58" ry="40" fill="#ffcb86"/>}
 {(A||n===4||n===6)&&<g transform={A?'':'translate(27 -4) rotate(11 90 60) scale(.86)'}>
 <path fill={n===4?'#a374ff':'#ff334e'} d="M34 69Q22 22 61 21 Q111 -9 154 31L181 71 149 67 130 59Z"/>
 <path fill="none" stroke="#ff958d" d="M59 38Q73 28 91 27"/>
 <circle className="pom" cx="173" cy="70" r="20" fill="#fff9eb"/><path fill="#fdfaea" d="M34 83Q4 60 40 48 Q104 31 155 47 Q174 53 155 80 Q98 67 34 83Z"/>
 </g>}
 {B&&<path fill="#ffe46f" d="M44 99 Q40 48 102 59 Q159 56 159 100Q122 88 116 69 Q92 91 44 99Z"/>}
 {n===3&&<><path fill="#68d05c" d="M104 59Q76 23 54 32Q70 63 104 59Z"/><path fill="none" stroke="#ffc953" strokeWidth="8" d="M52 83Q40 94 40 115"/></>}
 {A?[-1,1].map(side=><g key={side} transform={'translate('+(100+side*23)+' 94)'}>
  <g className="dedEye">
   <ellipse rx="21.4" ry="22" fill="#fff" strokeWidth="4.3"/>
   <g className="dedPupil" stroke="none">
    <circle r="10.6" fill={ink}/>
    <path d="M-8 3Q0 10 8 3Q0 14-8 3" fill="#8554af"/>
    <circle cx="-3.3" cy="-4" r="3.3" fill="#fff"/>
    <circle cx="4.6" cy="2.6" r="1.5" fill="#fff"/>
   </g>
  </g>
  <path className="dedBrow" d={side===-1?'M-19-20Q-11-33 6-26Q13-20 1-20Q-11-22-19-16Z':'M-7-23Q9-26 19-16L18-12Q6-19-5-17Z'} fill="#fff7df" strokeWidth="3.8"/>
 </g>):[0,1].map(i=>{
 let dir=i?1:-1,x=100+dir*23,y=eyesY+(i?2:-2),r=(n%3===1?20:23)+(i?2:-1)
 return <g key={i}>
 {B&&<path fill="none" d={i?'M134 84L139 74 M143 89L152 80':'M62 85L56 76M57 94L44 86'}/>}
 <circle cx={x} cy={y} r={r} fill="white" strokeWidth="4.6"/>
 <g><circle cx={x+dir*(D?8:B?7:n%2?-7:5)} cy={y+(i?1:-1)*(D?-7:4)} r={n===3?10:7.5} fill={ink} stroke="none"/>
 <circle cx={x+dir*(D?8:B?7:n%2?-7:5)+2} cy={y+(i?1:-1)*(D?-7:4)-2} r="2.1" fill="white" stroke="none"/></g>
 {!A&&!D&&<ellipse fill="#fb5670" opacity=".78" stroke="none" cx={100+dir*48} cy="124" rx="10" ry="6"/>}
 </g>
 })}
 {A?<><g className="dedMouth"><path fill={ink} d="M74 137Q102 147 128 128 Q124 176 99 174 Q80 172 74 137Z"/><path stroke="none" fill="#f64b81" d="M87 162Q96 151 114 161 Q103 180 87 162Z"/></g><path className="dedWhiskers" fill="#fff" d="M99 120 C62 95 61 140 27 116 Q35 161 99 133 Q159 159 171 113 C135 137 134 97 99 120Z"/></>:
 D?<><path fill={ink} d="M70 150Q104 160 136 146Q113 194 70 150Z"/><path fill="#fff" strokeWidth="3" d="M89 155L111 153 111 166 89 165Z"/><path fill="#ff6096" d="M113 171Q142 201 145 183 Q148 169 127 160Z"/></>:
 n===4?<path fill="#ff7336" d="M94 122L167 137L94 143Z"/>:
 n===6?<path fill="#f8971a" d="M76 125L100 114 126 125 100 150Z"/>:
 n%3===1||B?<><path fill={ink} d="M75 131Q109 143 129 126Q123 169 94 162Z"/><path fill="#ff5e90" strokeWidth="3.5" d="M86 153Q101 141 117 155Q110 172 86 153Z"/><path fill="#fff" strokeWidth="2.8" d="M92 136L107 135 107 146 92 146Z"/></>:
 n%3===2?<ellipse fill={ink} cx="102" cy="141" rx="12" ry="15"/>:<path fill="none" d="M75 134Q106 162 132 130"/>}
 {(A||D)&&<><ellipse cx="100" cy={A?116:132} rx={A?18:26} ry={A?13:18} fill="#ff3653"/><ellipse cx="93" cy={A?112:126} rx="6" ry="3" stroke="none" fill="white"/></>}
 </g></svg>
}
export function Scene(){return <div className="scene" aria-hidden>
<svg viewBox="0 0 1400 800" preserveAspectRatio="none"><defs>
 <path id="tree" d="M0 0l-36 69h16l-42 75h25l-55 92H90l-53-92h23L20 69h16Z"/>
 <path id="spark" d="M0-17 Q2-3 11 0 Q2 2 0 17Q-2 2 -11 0Q-2 -3 0-17"/>
 </defs>
 {Array.from({length:93},(_,i)=><use href="#spark" key={i} fill={i%5?'#f1ebff':'#ffda70'} opacity={i%5===1?.95:.48} transform={'translate('+((i*547+36)%1400)+' '+((i*i*31+120)%770)+') scale('+(i%6===0?.88:.13+i%3*.08)+')'}/>)}
 <path d="M0 595Q340 649 670 773Q1030 564 1400 610V800H0" fill="#563db2"/>
 {Array.from({length:33},(_,i)=><use href="#tree" key={i} fill={i%2?'#37257d':'#261959'} transform={'translate('+(i*46-22)+' '+(490+Math.sin(i/10)*158+(i%4)*30)+') scale('+(i%3===0?1.5:.82)+')'}/>)}
 <path d="M0 631Q148 641 310 724Q712 853 1120 720Q1260 645 1400 660V820H0Z" fill="#bfbcff"/>
 <path d="M0 647Q200 666 391 765Q749 858 1111 742Q1268 659 1400 680V820H0Z" fill="#8974ec"/>
 </svg></div>}

export function LevelCards(){
 return <svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke={ink} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
  <g transform="rotate(13 29 30)">
   <rect x="16" y="7" width="32" height="42" rx="6" fill="#4cdedb"/>
   <path d="M43 15v23" stroke="#bffeff" strokeWidth="2.5"/>
  </g>
  <g transform="rotate(-12 23 29)">
   <rect x="5" y="6" width="34" height="43" rx="6" fill="#dc2460"/>
   <rect x="5" y="4" width="34" height="41" rx="6" fill="#ff5478"/>
   <path d="M10 13v-2q0-2 2-2h9" stroke="#ffc7bf" strokeWidth="2.8"/>
   <path d="m22 12 4.5 8.5 9 1-6.8 6.8 1.9 9.5-8.6-4.7-8.6 4.7 1.9-9.5-6.8-6.8 9-1Z" strokeWidth="2.6" fill="#ffdc37"/>
  </g>
 </svg>
}

export function SantaBot(){
 return <svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
  <g transform="rotate(6 27 33)">
   <rect x="2" y="29" width="51" height="12" rx="4" fill="#ff526c"/>
   <rect x="7" y="19" width="41" height="32" rx="9" fill="#3daaca"/>
   <rect x="7" y="18" width="41" height="29" rx="9" fill="#73f4ee"/>
   <rect x="12" y="24" width="31" height="16" rx="7" fill={ink}/>
   <g stroke="none" fill="#fffaf0"><circle cx="20" cy="32" r="6.8"/><circle cx="35" cy="31" r="5.6"/></g>
   <path d="M22 31v2m11-3v2" strokeWidth="4.3"/>
   <path d="M24 43q4 4 8-1" strokeWidth="2.6"/>
   <path d="M10 18Q31-10 47 11l-6 3-4-3 3 7" fill="#ff3357"/>
   <rect x="7" y="14" width="35" height="9" rx="4.5" transform="rotate(-6 24 18)" fill="#fffaf0"/>
   <circle cx="47" cy="12" r="6" fill="#fffaf0"/>
  </g>
 </svg>
}

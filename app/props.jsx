// Small inked props shared by the lobby and rehearsal tickets.
export function Prop({kind}){
 const group=({switcheroo:'fun',bluff:'odd',hidden:'mix',echo:'fun',quiz:'odd',puzzle:'odd',advice:'fun',joke:'fun',dub:'fun',draw:'art',portrait:'art',artist:'art',chain:'art',meme:'film',battle:'film',whose:'film',remix:'film',story:'film',pixels:'film'})[kind]||kind
 return <svg className="prop" viewBox="0 0 80 74" aria-hidden="true" fill="#fff9df" stroke="#241332" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
 {group==='mix'?<g transform="rotate(-12 40 36)">
 <path d="M56 16Q63 3 73 7L69 19Q62 23 56 16Z" fill="#64ecaa"/>
 <circle cx="49" cy="27" r="15" fill="#ff9621"/><path d="M41 23q1-4 6-5" stroke="white"/>
 <path fill="#f95368" d="M17 29h47l-3 35H20z"/><path d="M11 25h58v13H11z" fill="#ff785c"/>
 <path d="M33 25h12v39H33z" fill="#ffe143"/><path d="m15 17-6-5m18 2-1-8m40 44 8 3"/>
 </g>:group==='art'?<g transform="rotate(36 40 37)"><rect x="28" y="6" width="23" height="43" rx="5" fill="#ff7287"/>
 <path d="M28 17h23v31L39 68 28 48z" fill="#ffce34"/><path d="M28 47h23L39 68zM27 16h25v8H27z"/><path d="M36 58h7l-4 8zM36 28v14"/></g>:
 group==='fun'?<g transform="rotate(8 40 37)">
 <path fill="#fffdf3" d="M10 31C10 0 70-2 70 29Q70 52 47 54L28 67l2-14Q10 49 10 31Z"/>
 <path d="M23 23l8 3-9 4m34-7-8 3 9 4"/><path fill="#f74b72" d="M27 36q13 4 25-2-2 13-13 13-10 0-12-11z"/></g>:
 group==='film'?<g transform="rotate(-11 40 37)"><path d="M9 22h15l5-9h22l5 9h15v37H9z" fill="#6dedda"/><circle cx="40" cy="40" r="16"/><circle cx="40" cy="40" r="9" fill="#523699"/><circle cx="37" cy="37" r="3" fill="white" stroke="none"/><path d="M60 29h3M16 17h4"/></g>:
 <g transform="rotate(10 40 37)"><path d="M23 22C21 2 58 2 57 21c-1 14-13 12-13 23H32c0-17 12-14 12-22 0-6-8-6-9 1Z" fill="#78f8e4"/><circle cx="38" cy="58" r="8" fill="#ff5772"/><path d="m13 34 8 3m39 1 7-5m-7 15 7 3M18 45l-6 4" stroke="#ffda40"/></g>}
 </svg>
}

export function Record({playing}){
 return <svg viewBox="0 0 90 90" aria-hidden="true" className={'record'+(playing?' spinning':'')} stroke="#1b1037" strokeWidth="4">
  <circle cx="45" cy="45" r="42" fill="#302058"/>
  {[31,36].map(r=><circle key={r} cx="45" cy="45" r={r} fill="none" stroke="#7761ab" strokeWidth="3" strokeDasharray={r*.95+' '+r*2.19}/>)}
  <circle cx="45" cy="45" r="24" fill="#ff9827"/><path d="M44 24Q30 9 24 18Q28 32 44 24Z" fill="#61f59d" strokeLinejoin="round"/>
  <circle cx="45" cy="45" r="5" fill="#fff"/>
 </svg>
}

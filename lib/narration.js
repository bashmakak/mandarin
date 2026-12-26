// Optional accessibility setting. The reveal never reads the winning text again.
export function publicLines(s){
 if(!s.screen&&!s.practice)return []
 const first=s.stage==='perform'||s.stage==='vote'&&s.arena?.format!=='stand'
 if(!first)return []
 const answers=(s.pool||[]).filter(a=>typeof a.data==='string'&&a.data.trim())
 return answers.map(a=>({num:a.num,text:a.data.trim()}))
}
export function pageOf(pool,reading){
 const index=pool.findIndex(a=>a.num===reading)
 return index<0?null:Math.floor(index/6)
}

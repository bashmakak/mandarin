// Only public, textual entries from a screen view or a local practice game.
export function publicLines(s){
 if(!s.screen&&!s.practice)return []
 const answers=(s.pool||[]).filter(a=>typeof a.data==='string'&&a.data.trim())
 const line=a=>({num:a.num,text:a.data.trim()})
 if(s.stage==='vote'||s.stage==='defend'){
  // Give both TV pages airtime, even when the players vote quickly.
  if(s.screen&&answers.length>6)return [...answers.slice(0,3),...answers.slice(6,9),...answers.slice(3,6),...answers.slice(9)].map(line)
  return answers.map(line)
 }
 if(s.stage==='verdict'&&s.defense)return [{text:s.defense}]
 if(s.stage!=='show')return []
 if(s.kind==='chain')return (s.gallery||[]).flatMap(row=>row.filter(a=>typeof a.data==='string'&&a.data).map(a=>({text:a.data})))
 if(['court','portrait','draw'].includes(s.kind)||s.opts)return []
 const selected=s.kind==='odd'?answers.filter(a=>a.author===s.oddId):
  s.kind==='story'?answers.filter(a=>a.author===s.by):
  answers.filter(a=>a.votes===answers[0].votes)
 return selected.map(a=>{
  const author=s.players.find(p=>p.id===a.author)?.name
  return {...line(a),text:author?author+'. '+a.data.trim():a.data.trim()}
 })
}

export function pageOf(pool,reading){
 const index=pool.findIndex(a=>a.num===reading)
 return index<0?null:Math.floor(index/6)
}

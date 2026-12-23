// Only public, textual entries from a screen view or a local practice game.
export function publicLines(s){
 if(!s.screen&&!s.practice)return []
 const answers=(s.pool||[]).filter(a=>typeof a.data==='string'&&a.data.trim())
 const line=a=>({num:a.num,text:a.data.trim()})
 if(s.stage==='vote'||s.stage==='defend')return answers.map(line)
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

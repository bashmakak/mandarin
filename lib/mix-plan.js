// Previews do not mark a question seen. Reuse both the text and shuffled
// options on entry. Only the local practice model holds unrevealed answers.
export function mixPlan(deck,make){
 const planned=new Map()
 function get(i){
  if(!planned.has(i)){
   const pick=(tag,items,choose)=>{
    const used=new Set()
    for(const [j,r] of planned){
     if(j>=i)continue
     if(tag==='photos')used.add(r.photoIndex)
     else if(tag===r.kind)used.add(r.index)
    }
    return choose(tag,items,used)
   }
   planned.set(i,make(deck[i],pick))
  }
  return planned.get(i)
 }
 return {
  enter(i){
   for(const j of planned.keys())if(j<i)planned.delete(j)
   return get(i)
  },
  reset(i){
   if(!planned.has(i))planned.clear()
   else for(const j of planned.keys())if(j<i)planned.delete(j)
  },
  refresh(i,r){planned.clear();planned.set(i,r)},
  preview(i){
   const lines=[]
   for(let j=i;j>=0&&j<deck.length&&j<i+3;j++){
    if(['artist','odd'].includes(deck[j].kind))continue
    const r=get(j)
    if(r.text)lines.push(r.text)
   }
   return lines
  }
 }
}
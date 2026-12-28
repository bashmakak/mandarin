// The TV and the rehearsal use the same timeline. All durations here are in seconds.
export function direction(s, seconds, signals={}){
 const elapsed=Math.max(0,seconds), round=s.idx||0, phase=s.stage
 const {talking=false,boostAge=Infinity,cheerAge=Infinity,arrived=Infinity,fallAt=5}=signals
 const left=s.duration-elapsed
 const idle=['task','write','caption','sketch','redraw','describe','compose'].includes(phase)
 const closed=phase==='show'||phase==='unmask'||phase==='reveal'
 if(phase==='lobby')return arrived<1.6?'greet':elapsed<2?'hello':'welcome'
 if(phase==='final')return 'cheer'
 if(!closed&&s.duration>0&&!s.shortened&&boostAge<2.1)return 'rewind'
 if(!closed&&phase!=='upload'&&s.duration>=10&&!s.shortened&&left<=5&&left>0)return 'clock'
 if(closed){
  const first=s.pool?.[0]
  // Do not give away a result during the suspense beat.
  if(s.limit&&elapsed<3.1)return 'drum'
  const won=first?.votes>0
  const possible=first?.possible??(!s.arena&&phase==='show'&&s.pool?.length>1&&s.kind!=='odd'?s.players.length-1:0)
  const longLine=won&&typeof first.data==='string'&&first.data.length>55&&!/^(data:|blob:|https?:)/i.test(first.data)
  if(!won&&!s.players.some(p=>p.gain>0))return 'stare'
  if(talking&&longLine)return 'glasses'
  if(won&&possible>1&&first.votes===possible&&elapsed>=fallAt&&elapsed<fallAt+2.55&&!talking)return 'tumble'
  if(longLine&&elapsed<5.4)return 'glasses'
  if(!talking&&cheerAge<1.8)return 'laugh'
  return 'cheer'
 }
 if(['vote','guess','identify'].includes(phase))return 'inspect'
 if(phase==='bet')return 'bet'
 if(!talking&&cheerAge<1.8)return 'laugh'
 if(idle&&!talking&&left>6&&!s.shortened){
  const nap=16+(Math.abs(round)%3)*3
  if(round%2===0&&elapsed>=nap&&elapsed<nap+4.4)return 'nap'
  if(arrived<1.15&&elapsed>2)return 'nod'
 }
 if(s.drawing||['sketch','redraw'].includes(phase))return 'paint'
 if(s.kind==='meme'||s.film||phase==='upload')return 'camera'
 if(phase==='compose')return 'letter'
 if(['quiz','puzzle','odd'].includes(s.kind))return 'think'
 return elapsed<1.8?'present':'mic'
}
export function sideStage(s){
 return (s.screen||s.practice)&&!s.arena&&['task','compose','caption','bet','sketch','redraw','describe','write','upload'].includes(s.stage)
}
export function emotionStart(s,pose,elapsed){
 if(pose==='nap')return 16+(Math.abs(s.idx||0)%3)*3
 if(pose==='tumble')return 5
 if(pose==='clock')return s.duration-5
 return elapsed
}

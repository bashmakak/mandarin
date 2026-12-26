// 24 kHz mono. Trim long gaps, keeping consonants and joining room tone with an 8 ms crossfade.
export function shortPauses(a){
 const unit=120,fade=192,gap=5160
 let peak=0
 for(const v of a)peak=Math.max(peak,Math.abs(v))
 if(!(peak>.0001))throw Error('silent')
 const active=[]
 for(let i=0;i<a.length;i+=unit){
  for(let j=i;j<i+unit&&j<a.length;j++)if(Math.abs(a[j])>peak*.009){active.push(i);break}
 }
 const out=new Float32Array(a.length)
 let from=Math.max(0,active[0]-1320),at=0
 for(let i=1;i<active.length;i++){
  const lo=active[i-1]+unit,hi=active[i]
  if(hi-lo<=gap+600)continue
  const p=lo+2838,q=hi-2322-fade
  out.set(a.subarray(from,p),at);at+=p-from
  for(let j=0;j<fade;j++){
   const x=j/(fade-1)
   out[at++]=a[p+j]*(1-x)+a[q+j]*x
  }
  from=q+fade
 }
 const tail=a.subarray(from,active.at(-1)+unit+2160)
 out.set(tail,at);at+=tail.length
 for(let j=0;j<Math.min(fade,at/2);j++){out[j]*=j/fade;out[at-1-j]*=j/fade}
 const gain=Math.min(3,.89/peak)
 for(let i=0;i<at;i++)out[i]*=gain
 return out.slice(0,at)
}

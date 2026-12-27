export function dedLine(s,sample,extra){
 if(sample)return {text:typeof extra==='string'&&extra.trim()||'С Новым годом, друзья! Кто из вас заказал доставку мандаринов в половине шестого утра?'}
 if(!(s.screen||s.practice)||!s.turn||s.paused||s.film||s.speed>2)return
 if(s.stage==='task'&&s.kind!=='odd'&&typeof s.question==='string'&&s.question.trim())return {text:s.question.trim(),question:true}
 if(s.stage!=='show'&&!(s.stage==='reveal'&&s.arena&&s.arena.format!=='comic'))return
 if(s.opts||['quiz','puzzle','odd','portrait','draw','chain','artist'].includes(s.kind))return
 const pool=s.pool||[],high=Math.max(0,...pool.map(a=>a.votes||0))
 if(!high||s.arena?.count===0)return
 const seen=new Set()
 const text=pool.filter(a=>a.votes===high&&typeof a.data==='string'&&!/^(data:|blob:|https?:)/i.test(a.data)).map(a=>a.data.trim()).filter(t=>t&&!seen.has(t)&&seen.add(t)).join('. ')
 if(text)return {text}
}
export async function readDed(line,s,sample,h){
 const key=s.code+':'+s.turn
 if(!sample){
  if(h.seen.has(key))return
  try{if(sessionStorage.getItem('ded329-turn')===key)return}catch{}
 }
 h.unlock()
 const c=h.context()
 if(!c)return
 const end=sample||!s.due?Infinity:performance.now()+(s.due-s.server)/(s.speed||1)
 let timer
 h.error('')
 if(sample)h.preview(true)
 try{
  const work=async()=>{
   if(line.question){
    try{
     const b=await h.lookup(line.text)
     if(b)return await c.decodeAudioData(await b.arrayBuffer())
    }catch{}
   }
   return h.prepare(line.text)
  }
  const buf=await Promise.race([work(),new Promise(resolve=>{timer=setTimeout(resolve,Math.min(sample?65000:18000,Math.max(0,end-performance.now()-450)))})])
  if(!h.live())return
  if(!buf){h.error('Дед № 3 не загрузился. Проверь интернет и нажми «Прослушать голос».');return}
  if(c.state!=='running'){h.error('Нажми «Прослушать голос», чтобы разрешить звук.');return}
  const room=(end-performance.now())/1000-.12
  if(room<.45)return
  if(!sample){
   if(h.seen.size>=128)h.seen.delete(h.seen.values().next().value)
   h.seen.add(key)
   try{sessionStorage.setItem('ded329-turn',key)}catch{}
  }
  h.duck(true)
  await new Promise(resolve=>{h.last.current=h.play(c,buf,Math.min(room,buf.duration),Math.min(s.speed||1,2),'grandpa',h.mouth,resolve)})
 }catch{if(h.live())h.error('Не удалось озвучить фразу.')}
 finally{
  clearTimeout(timer)
  if(h.live()){h.last.current=null;h.mouth.current=null;h.duck(false);h.preview(false)}
 }
}

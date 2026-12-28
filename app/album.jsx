import {useState,useRef,useEffect} from 'react'
import {QR,Pic} from './widgets.jsx'
import {request} from './transport.js'
import {picture} from '../lib/memes.js'
import {Download,Share2} from 'lucide-react'
export function AlbumLinks({s,base}){
 const link=id=>base+'?room='+s.code+'&album='+id+(s.screen?'&from=screen':s.remote?'&from=remote':'')
 return <div className="albumLinks">{s.screen&&<QR url={base+'?room='+s.code+'&album='+s.albumId}/>}
 <div>{s.albums.slice().reverse().map((id,i)=><a key={id} href={link(id)} target="_blank" rel="noopener">{i?'Предыдущая партия · '+(s.albums.length-i):'Открыть альбом'}</a>)}</div></div>
}
function Print({title,body,card,auth,consent}){
 const ref=useRef(null),[src,set]=useState(''),[error,warn]=useState('')
 useEffect(()=>{
  if(!card?.photo)return
  if(!/^(level:|[a-f0-9]{8}-)/.test(card.photo)){set(picture(card.photo));return}
  let active=true,url
  request({...auth,action:'albumPhoto',photo:card.photo}).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(blob=>{
   if(active){url=URL.createObjectURL(blob);set(url)}
  }).catch(()=>warn('Снимок недоступен'))
  return()=>{active=false;if(url)URL.revokeObjectURL(url)}
 },[card?.photo])
 async function save(share){
  try{
   const c=document.createElement('canvas');c.width=1080;c.height=5200
   const x=c.getContext('2d');let y=92
   x.fillStyle='#301b63';x.fillRect(0,0,1080,4200)
   function line(text,size,color){
    x.fillStyle=color;x.font=size+'px Russo, sans-serif'
    for(let para of text.split('\n')){
     let row=''
     for(const word of para.split(' ')){
      if(x.measureText(row+' '+word).width>940){x.fillText(row,65,y,950);y+=size*1.32;row=''}
      row+=(row?' ':'')+word
     }
     x.fillText(row,65,y,950);y+=size*1.32
    }
    y+=24
   }
   line('МАНДАРИНОВЫЙ ЗАМЕС',40,'#73ffd4');line(title,51,'#ffdc46')
   const img=ref.current.querySelector('img,canvas')
   if(card?.photo&&!img)throw Error()
   if(img){
    if(img.decode)await img.decode()
    const h=Math.min(990,940*(img.naturalHeight||img.height)/(img.naturalWidth||img.width))
    const w=h*(img.naturalWidth||img.width)/(img.naturalHeight||img.height)
    x.fillStyle='#fff6de';x.fillRect(540-w/2,y,w,h);x.drawImage(img,540-w/2,y,w,h);y+=h+74
   }
   line(body,body.length>250?34:52,'#fff7e3')
   const out=document.createElement('canvas');out.width=c.width;out.height=y+24;out.getContext('2d').drawImage(c,0,0)
   const blob=await new Promise(resolve=>out.toBlob(resolve))
   const file=new File([blob],'mandarin.png',{type:'image/png'})
   if(share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch(e){if(e.name!=='AbortError')warn('Карточка ещё не готова. Попробуй снова.')}
 }
 return <article ref={ref}><h3>{title}</h3>{src&&<img crossOrigin="anonymous" src={src} alt="Кадр вечеринки"/>}
 {(card?.pic||Array.isArray(card?.data))&&<Pic data={card.pic||card.data}/>}<p>{body}</p>
 {card?.own&&<label><input type="checkbox" checked={card.shared} onChange={()=>consent(card)}/> Разрешаю гостям видеть и скачивать это фото</label>}
 <div><button onClick={()=>save(false)}><Download size={19}/> PNG</button>{navigator.share&&<button onClick={()=>save(true)}><Share2 size={19}/> Поделиться</button>}</div><small>{error}</small></article>
}
export function Album({base,api,read,save,token,album}){
 const params=new URLSearchParams(location.search),code=params.get('room'),from=params.get('from')
 const [auth]=useState(()=>{
  const slot='album.'+album
  const key=read((from==='screen'?'screen':from==='remote'?'remote':'guest')+code)||read(slot)||token()
  save(slot,key);return {key,code,album}
 })
 const [data,set]=useState(null),[error,warn]=useState(''),[ticket,type]=useState('')
 const version=useRef(0)
 async function load(action='album',other={}){
  const n=++version.current
  try{
   const result=await api({...auth,action,...other})
   if(n!==version.current)return
   if(result.error){if(action==='album')set(null);warn(result.error);return}
   set(result);warn('');if(action==='approve')type('')
  }catch{warn('Нет связи. Пробуем ещё раз.')}
 }
 useEffect(()=>{load();let h=setInterval(()=>load(),12000);return()=>clearInterval(h)},[])
 const name=id=>data.table.find(p=>p.id===id)?.name||''
 return <main className="scrap"><a href={base}>Мандариновый замес</a><h1>Альбом вечеринки</h1>
 {error&&<p>{error}</p>}{!data&&!error&&<p>Собираем карточки…</p>}
 {data?.pending&&<><p>Покажи код ведущему. Он подтвердит вход в своём альбоме.</p><h2>{data.pending}</h2><button className="tape" onClick={()=>load()}>Проверить доступ</button></>}
 {data?.table&&<>
 <p>Доступ до {new Date(data.expires).toLocaleString('ru-RU')}. Сохранённые копии останутся у гостей после отзыва доступа.</p>
 {data.host&&<form onSubmit={e=>{e.preventDefault();load('approve',{ticket:ticket.trim().toUpperCase()})}}><input placeholder="Код нового устройства" maxLength={6} value={ticket} onChange={e=>type(e.target.value)}/><button className="tape">Разрешить доступ</button></form>}
 <div className="prints">
 <Print title="Итоги партии" body={data.table.map(p=>p.name+'   '+p.points).join('\n')}/>
 {data.cards.map((c,i)=><Print key={c.n+'-'+c.id+'-'+i} title={c.q} body={[typeof c.data==='string'?c.data:'',name(c.id)].filter(Boolean).join('\n')} card={c} auth={auth} consent={v=>load('consent',{photo:v.photo,on:!v.shared})}/>)}
 {data.prizes.map(a=><Print key={a.title} title={a.title} body={a.rows.join('\n')}/>)}
 {data.speech.length>0&&<Print title="Новогоднее обращение" body={data.speech.join('\n')}/>}
 </div></>}</main>
}

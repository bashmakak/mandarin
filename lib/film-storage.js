const prefix='data:image/jpeg;base64,'
export const maxLevelPhotoChars=80000
export const maxLevelRequest=1800000
export const isLevelPhotoData=id=>typeof id==='string'&&id.startsWith(prefix)&&id.length<=maxLevelPhotoChars
export const isLevelPhotoRef=id=>typeof id==='string'&&/^level:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)
export function checkLevelPhoto(id){if(!isLevelPhotoData(id))throw Error('Фото слишком большое.');return readPhoto(id)}
export function readPhoto(src){
 if(typeof src!=='string'||!src.startsWith(prefix)||src.length>230000)throw Error('Фото слишком большое. Выбери другой снимок.')
 const body=atob(src.slice(prefix.length)),n=body.length
 if(!body.startsWith('\xff\xd8\xff')||!body.endsWith('\xff\xd9')||n<100)throw Error('Нужен снимок в формате JPEG.')
 // Accept normal canvas JPEGs only. Reject oversized frames and EXIF-bearing originals.
 let frame=false
 for(let i=2;i<n-4;){
  if(body.charCodeAt(i)!==255)break
  const m=body.charCodeAt(i+1),len=body.charCodeAt(i+2)*256+body.charCodeAt(i+3)
  if(m===218&&frame)return Uint8Array.from(body,x=>x.charCodeAt(0))
  if(len<2||i+2+len>n||m===225||m===237||m===254)break
  if([192,193,194].includes(m)){
   const h=body.charCodeAt(i+5)*256+body.charCodeAt(i+6),w=body.charCodeAt(i+7)*256+body.charCodeAt(i+8)
   if(!h||!w||h>1280||w>1280||len<8)break
   frame=true
  }
  i+=2+len
 }
 throw Error('Не удалось прочитать фото. Попробуй другой снимок.')
}
export const assets=s=>[...new Set([...(s?.albums||[]).flatMap(a=>a.cards.filter(c=>c.owner).map(c=>c.photo)),...(s?.recap||[]).flatMap(e=>e.items.filter(c=>c.owner).map(c=>c.photo)),...Object.values(s?.film?.photos||{}),...(s?.custom?.rounds||[]).map(r=>r.photo).filter(isLevelPhotoRef)])]
export const pathOf=id=>isLevelPhotoRef(id)?'level/'+id.slice(6)+'.jpg':'film/'+id+'.jpg'
export function visiblePhoto(v,id){
 return typeof id==='string'&&!!id&&(isLevelPhotoRef(id)?v.photo===id||Object.values(v.best||{}).some(x=>x?.photo===id):v.frame===id||v.pool?.some(x=>x.frame===id))
}


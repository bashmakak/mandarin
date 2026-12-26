export async function shrinkPhoto(file,{maxChars=228000,level=false}={}){
 if(!file||file.size>25*1024*1024)throw Error("Фото больше 25 МБ.")
 const url=URL.createObjectURL(file),img=new Image()
 try{
  img.src=url;await img.decode()
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  for(const [side,q] of (level?[[1200,.72],[1024,.65],[864,.60],[720,.55],[560,.5],[400,.45]]:[[1200,.82],[1024,.72],[864,.64],[720,.55],[560,.5]])){
   const k=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight))
   c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k))
   ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
   const src=c.toDataURL('image/jpeg',q)
   if(src.startsWith('data:image/jpeg;')&&src.length<=maxChars)return src
  }
  throw Error()
 }finally{URL.revokeObjectURL(url)}
}

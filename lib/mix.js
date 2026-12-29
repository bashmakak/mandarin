// The same catalogue drives the TV, the practice menu and server validation.
export const specials={switcheroo:'Подмена контекста',hidden:'Скрытый вопрос',echo:'Шутка возвращается',bluff:'Убедительная ложь'}
export const selection={
 ...specials,advice:'Стендап',joke:'Дуэль',dub:'Комикс',meme:'Мемодел',odd:'Не тот вопрос',
 quiz:'Квиз',puzzle:'С подвохом',draw:'Кривые ручки',portrait:'Фоторобот',artist:'Подпиши шедевр',chain:'Испорченный художник'
}
export const allKinds=Object.keys(selection)
export const special=k=>Object.hasOwn(specials,k)
export function configure(s,{length,kinds}){
 if(!Number.isInteger(length)||length<1||length>21)throw Error('Выбери от 1 до 21 раунда')
 if(s.mode==='mix'){
  if(!Array.isArray(kinds)||!kinds.length||kinds.length>allKinds.length||new Set(kinds).size!==kinds.length||!kinds.every(k=>allKinds.includes(k)))throw Error('Выбери хотя бы один тип раунда')
  s.kinds=[...kinds]
 }
 s.length=length
}
export function lineUp(kinds,n,shuffle){
 const order=[]
 while(order.length<n){
  let batch=shuffle(kinds)
  if(batch.length>1&&batch[0]===order.at(-1))batch.push(batch.shift())
  order.push(...batch)
 }
 // Make room for all four new games in the standard 14-round party.
 if(n===14&&kinds.length===allKinds.length&&special(order[n])){
  const j=order.findIndex(k=>!special(k))
  ;[order[j],order[n]]=[order[n],order[j]]
 }
 order.length=n
 // Give returning lines a source even in a short selection.
 const sources=['hidden','joke','advice','dub','meme','switcheroo']
 const first=order.indexOf('echo'),available=kinds.filter(k=>sources.includes(k))
 if(first>=0&&n>1&&available.length){
  if(!order.some(k=>sources.includes(k)))order[first===0?1:0]=shuffle(available)[0]
  const source=order.findIndex(k=>sources.includes(k))
  if(source>=first){
   ;[order[first],order[source]]=[order[source],order[first]]
   for(let j=kinds.length;j<n;j+=kinds.length){
    if(order[j]===order[j-1]&&j+1<n)[order[j],order[j+1]]=[order[j+1],order[j]]
   }
  }
  const i=order.indexOf('echo')
  if(i<Math.floor(n/2)&&n>=4&&kinds.length>=n){
   const later=order.findLastIndex((k,j)=>k!=='echo'&&j>i)
   if(later>i)[order[later],order[i]]=[order[i],order[later]]
  }
 }
 return order
}

// The only network synthesis allowed for custom questions is a private editor
// endpoint. Never send the ElevenLabs API key to the browser or store the
// independent editor access code in localStorage / exported level files.
export const ivanVoice='ivan-ivanovich-v1'
let access='',remaining=0
export const ivanConnected=()=>!!access
export const ivanRemaining=()=>remaining
export function disconnectIvan(){access='';remaining=0}
function endpoint(){
 const {supabaseUrl,publishableKey}=window.MANDARIN||{}
 if(!supabaseUrl||!publishableKey)throw Error('Сервис озвучки пока не подключён.')
 return [supabaseUrl.replace(/\/$/,'')+'/functions/v1/ivan-voice',publishableKey]
}
async function call(action,token,text){
 const [url,key]=endpoint()
 let response
 try{response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',apikey:key,'X-Editor-Token':token},body:JSON.stringify({action,...(text?{text}:{})}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout?.(25000)})}
 catch{throw Error('Нет связи с сервисом Ивана Ивановича. Попробуй позже.')}
 if(!response.ok){
  const body=await response.json().catch(()=>({}))
  throw Error(response.status===401?'Неверный код доступа к записи.':response.status===503?'Сервис записи Ивана Ивановича ещё не подключён.':response.status===429?'Лимит записи исчерпан.':body.error||'Не удалось записать вопрос. Повторный запрос может списать кредиты.')
 }
 return response
}
export async function connectIvan(token){
 token=String(token||'').trim()
 if(token.length<32||token.length>128)throw Error('Введи личный код доступа к озвучке.')
 const response=await call('status',token)
 const data=await response.json()
 if(data.voice!==ivanVoice)throw Error('Подключён неверный голос.')
 access=token;remaining=3150 // one maximum-length 21-round level per explicit session
}
export async function generateIvan(text){
 if(!access)throw Error('Подключи запись Ивана Ивановича или загрузи готовое аудио.')
 if(!text||text.length>150||text.length>remaining)throw Error('Лимит этой сессии исчерпан. Подключись заново для дополнительной записи.')
 // Reserve before the request. No automatic retry: a failed delivery can still cost credits.
 remaining-=text.length
 const response=await call('record',access,text)
 if(response.headers.get('X-Mandarin-Voice')!==ivanVoice)throw Error('Сервис вернул другой голос.')
 const bytes=await response.arrayBuffer()
 if(bytes.byteLength<1000||bytes.byteLength>1500000)throw Error('Получена некорректная запись.')
 return bytes
}

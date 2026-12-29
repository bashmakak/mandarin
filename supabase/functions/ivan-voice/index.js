// Separate from the game API. No room/player data, no database access.
// Configure IVAN_ELEVENLABS_KEY (TTS only, hard credit quota) and
// IVAN_EDITOR_TOKEN (random 32+ character code) as Edge Function secrets.
const voice='ivan-ivanovich-v1',voiceId='0vJ96DzHePfGJitmI6UX'
const allowed='https://bashmakak.github.io'
const headers={'Access-Control-Allow-Origin':allowed,'Access-Control-Allow-Headers':'apikey, content-type, x-editor-token','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Expose-Headers':'X-Mandarin-Voice','Cache-Control':'no-store','Vary':'Origin'}
const json=(data,status=200)=>Response.json(data,{status,headers})
const encoder=new TextEncoder()
async function validToken(a,b){
 if(!a||!b||a.length<32||a.length>128||b.length<32||b.length>128)return false
 const [x,y]=await Promise.all([crypto.subtle.digest('SHA-256',encoder.encode(a)),crypto.subtle.digest('SHA-256',encoder.encode(b))])
 let diff=0;const u=new Uint8Array(x),v=new Uint8Array(y)
 for(let i=0;i<u.length;i++)diff|=u[i]^v[i]
 return diff===0
}
export function createHandler({getSecret,request=fetch}){
 let busy=false
 return async req=>{
  if(req.headers.get('origin')!==allowed)return json({error:'Недопустимый источник.'},403)
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(req.method!=='POST')return json({error:'Только POST.'},405)
  const key=getSecret('IVAN_ELEVENLABS_KEY'),token=getSecret('IVAN_EDITOR_TOKEN')
  if(!key||!token||token.length<32||token.length>128)return json({error:'Запись ещё не подключена.'},503)
  if(!await validToken(req.headers.get('x-editor-token'),token))return json({error:'Неверный код доступа.'},401)
  // Read only a bounded JSON request, and only after checking owner access.
  const reader=req.body?.getReader();let total=0,chunks=[]
  if(!reader)return json({error:'Нет запроса.'},400)
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>2048){await reader.cancel();return json({error:'Слишком большой запрос.'},413)}chunks.push(value)}}catch{return json({error:'Некорректный запрос.'},400)}
  let body
  try{const data=new Uint8Array(total);let at=0;for(const c of chunks){data.set(c,at);at+=c.length}body=JSON.parse(new TextDecoder().decode(data))}catch{return json({error:'Некорректный запрос.'},400)}
  if(body?.action==='status')return json({voice})
  const text=body?.text
  if(body?.action!=='record'||typeof text!=='string'||text.length<1||text.length>150||text.includes('@')||!/[\p{L}\p{N}]/u.test(text))return json({error:'Нужен готовый вопрос до 150 символов без подстановки имени.'},400)
  if(busy)return json({error:'Дождись текущей записи.'},429)
  busy=true
  try{
   const result=await request('https://api.elevenlabs.io/v1/text-to-speech/'+voiceId+'?output_format=mp3_44100_128',{method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/mpeg'},body:JSON.stringify({text,model_id:'eleven_multilingual_v2'}),signal:AbortSignal.timeout(20000)})
   if(!result.ok)return json({error:result.status===429?'Лимит ElevenLabs исчерпан.':'ElevenLabs не принял запрос. Проверь доступ к голосу и кредиты.'},result.status===429?429:502)
   const data=await result.arrayBuffer()
   if(data.byteLength<1000||data.byteLength>1500000)return json({error:'Некорректная запись.'},502)
   return new Response(data,{headers:{...headers,'Content-Type':'audio/mpeg','X-Mandarin-Voice':voice}})
  }catch{return json({error:'Сервис записи недоступен. Не повторяй запрос автоматически: кредиты могли списаться.'},502)}
  finally{busy=false}
 }
}
if(typeof Deno!=='undefined')Deno.serve(createHandler({getSecret:name=>Deno.env.get(name)}))

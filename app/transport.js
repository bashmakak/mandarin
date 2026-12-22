import {RealtimeClient} from '@supabase/realtime-js'
const {supabaseUrl='',publishableKey='',apiUrl=''}=window.MANDARIN||{}
const base=supabaseUrl.replace(/\/$/,'')
const usingSupabase=!!(base&&publishableKey)
export function request(body,signal){
 if(!usingSupabase&&!apiUrl)return Promise.resolve(Response.json({error:'Сервер ещё не подключён. Пока можно играть с ботами.'},{status:503}))
 const headers={'Content-Type':'application/json'}
 if(usingSupabase)headers.apikey=publishableKey
 return fetch(usingSupabase?base+'/functions/v1/game':apiUrl,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',credentials:'omit',signal})
}
// Broadcast only marks a revision stale. All actual data comes from an authorized view.
export function listen(topic,notice,status){
 if(!usingSupabase||!topic)return ()=>{}
 let live=true,client
 try{
  client=new RealtimeClient(base.replace(/^https:/,'wss:')+'/realtime/v1',{params:{apikey:publishableKey}})
  client.channel('room:'+topic).on('broadcast',{event:'changed'},({payload})=>{
   if(live)notice(payload?.revision)
  }).subscribe(state=>{if(live)status(state==='SUBSCRIBED')})
 }catch{status(false)}
 return ()=>{live=false;client?.disconnect()}
}

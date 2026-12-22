import {game} from './game.js'
import {assets,pathOf} from '../lib/film-storage.js'
const env=k=>Deno.env.get(k)
const url=env('SUPABASE_URL')
const secret=JSON.parse(env('SUPABASE_SECRET_KEYS')||'{}').default||env('SUPABASE_SERVICE_ROLE_KEY')
const publicKey=JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS')||'{}').default||env('SUPABASE_ANON_KEY')
const table='/rest/v1/mandarin_rooms'
const images='/storage/v1/object/mandarin-photos'
async function call(path,method='GET',body,prefer,missing=false){
 const headers={apikey:secret}
 if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret
 if(prefer)headers.Prefer=prefer
 if(body instanceof Uint8Array)headers['Content-Type']='image/jpeg'
 else if(body){headers['Content-Type']='application/json';body=JSON.stringify(body)}
 const res=await fetch(url+path,{method,headers,body})
 if(missing&&[400,404].includes(res.status)){await res.body?.cancel();return null}
 if(!res.ok){await res.body?.cancel();throw Error('Storage or room service unavailable')}
 return res
}
const db={
 async create(row){
  const res=await call(table+'?on_conflict=code&select=code','POST',row,'resolution=ignore-duplicates,return=representation')
  return (await res.json()).length>0
 },
 async read(code,t){
  const res=await call(table+'?code=eq.'+code+'&expires=gt.'+t+'&select=revision,data,topic')
  return (await res.json())[0]
 },
 async update(code,revision,patch){
  const res=await call(table+'?code=eq.'+code+'&revision=eq.'+revision+'&select=revision','PATCH',patch,'return=representation')
  return (await res.json()).length>0
 },
 async get(path){
  const res=await call('/storage/v1/object/authenticated/mandarin-photos/'+path,'GET',undefined,undefined,true)
  return res?.body
 },
 async put(path,bytes){
  const res=await call(images+'/'+path,'POST',bytes)
  await res.body?.cancel()
 },
 async remove(prefixes){
  if(prefixes.length)await (await call(images,'DELETE',{prefixes})).body?.cancel()
 },
 async cleanup(t){
  const old=await (await call(table+'?expires=lt.'+t+'&select=code,revision,data&limit=10')).json()
  for(const row of old){
   await db.remove(assets(row.data).map(pathOf))
   await (await call(table+'?code=eq.'+row.code+'&revision=eq.'+row.revision+'&expires=lt.'+t,'DELETE')).body?.cancel()
  }
 }
}
Deno.serve(req=>game(req,db,publicKey))

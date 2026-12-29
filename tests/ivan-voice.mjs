import test from 'node:test'
import assert from 'node:assert/strict'
import {createHandler} from '../supabase/functions/ivan-voice/index.js'
import {unpackAudio,wavFromBuffer,editorPhrase,importAudio,lookupQuestion} from '../app/question-voice.js'
import {ivanVoice,connectIvan,disconnectIvan,generateIvan,ivanRemaining} from '../app/ivan-voice.js'
const secret='test_only_'.repeat(4),provider='synthetic-key-for-mock',origin='https://bashmakak.github.io'
const make=(body,code=secret,from=origin)=>new Request('https://example.test/functions/v1/ivan-voice',{method:'POST',headers:{origin:from,'X-Editor-Token':code,'content-type':'application/json'},body:JSON.stringify(body)})
test('Private editor function fails closed; only owner text reaches fixed ElevenLabs voice',async()=>{
 let calls=0,last
 const handler=createHandler({getSecret:name=>name==='IVAN_EDITOR_TOKEN'?secret:provider,request:async(url,params)=>{calls++;last={url,params};return new Response(new Uint8Array(1001))}})
 assert.equal((await handler(make({action:'record',text:'Тест'},'wrong'))).status,401)
 assert.equal((await handler(make({action:'record',text:'Тест'},secret,'https://other.invalid'))).status,403)
 assert.equal((await handler(make({action:'status'}))).status,200)
 assert.equal((await handler(make({action:'record',text:'@'}))).status,400)
 assert.equal((await handler(make({action:'record',text:'а'.repeat(151)}))).status,400)
 assert.equal(calls,0)
 const result=await handler(make({action:'record',text:'Что было сказано за секунду до кадра?'}))
 assert.equal(result.status,200);assert.equal(result.headers.get('X-Mandarin-Voice'),ivanVoice);assert.equal(calls,1)
 assert.match(last.url,/\/0vJ96DzHePfGJitmI6UX\?/);assert.deepEqual(JSON.parse(last.params.body),{text:'Что было сказано за секунду до кадра?',model_id:'eleven_multilingual_v2'});assert.equal(last.params.headers['xi-api-key'],provider)
 const absent=createHandler({getSecret:()=>undefined,request:async()=>assert.fail('provider called')})
 assert.equal((await absent(make({action:'record',text:'Тест'}))).status,503)
})
test('Editor generates only with a private access code and does not retry failed delivery',async()=>{
 globalThis.window={MANDARIN:{supabaseUrl:'https://example.test',publishableKey:'public'}}
 const prev=globalThis.fetch;let calls=0
 globalThis.fetch=async(url,params)=>{calls++;assert.equal(params.headers['X-Editor-Token'],secret);const p=JSON.parse(params.body);if(p.action==='status')return Response.json({voice:ivanVoice});return new Response(new Uint8Array(1001),{headers:{'X-Mandarin-Voice':ivanVoice}})}
 try{
  disconnectIvan();await assert.rejects(generateIvan('Тест'));assert.equal(calls,0)
  await connectIvan(secret);assert.equal(ivanRemaining(),3150)
  assert.equal((await generateIvan('Тест')).byteLength,1001);assert.equal(ivanRemaining(),3146);assert.equal(calls,2)
  globalThis.fetch=async()=>{calls++;throw Error('offline')};await assert.rejects(generateIvan('Тест'));assert.equal(calls,3);assert.equal(ivanRemaining(),3142)
 }finally{globalThis.fetch=prev;disconnectIvan();delete globalThis.window}
})
test('Only explicitly marked recordings of exact text are adopted; legacy remains untouched',async()=>{
 const rounds=[{kind:'meme',text:'Что было сказано за секунду до кадра?'}]
 const pcm=new Float32Array(24000).fill(.1),blob=wavFromBuffer({duration:1,numberOfChannels:1,sampleRate:24000,getChannelData:()=>pcm}),wav=Buffer.from(await blob.arrayBuffer()).toString('base64')
 const record={index:0,text:rounds[0].text,wav}
 assert.equal(unpackAudio(rounds,[record])[0][2],null)
 await importAudio(unpackAudio(rounds,[record]));assert.equal(await lookupQuestion(record.text),null)
 assert.equal(unpackAudio(rounds,[{...record,voice:ivanVoice}])[0][2],ivanVoice)
 assert.equal(unpackAudio(rounds,[{...record,text:'Иной текст',voice:ivanVoice}]).length,0)
 assert.equal(editorPhrase({kind:'joke',text:'@'}),'')
})

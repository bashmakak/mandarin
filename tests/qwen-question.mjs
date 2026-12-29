import test from 'node:test'
import assert from 'node:assert/strict'
import {createQuestionSynth} from '../app/qwen-question.js'
test('Qwen editor worker is lazy, single-queued, reports progress, and preserves output',async()=>{
 const messages=[],progress=[],workers=[]
 const synth=createQuestionSynth({makeWorker:()=>{
  const worker={postMessage:m=>messages.push(m),terminate(){this.stopped=true}}
  workers.push(worker);return worker
 },onProgress:s=>progress.push(s)})
 assert.equal(workers.length,0)
 const a=synth.prepare('Первый вопрос'),b=synth.prepare('Второй вопрос')
 assert.deepEqual(messages,[{text:'Первый вопрос'}])
 workers[0].onmessage({data:{progress:71}})
 assert.equal(progress.at(-1),'Загрузка голоса · 71%')
 workers[0].onmessage({data:{output:Uint8Array.of(1,2,3).buffer}})
 assert.deepEqual(new Uint8Array(await (await a).arrayBuffer()),Uint8Array.of(1,2,3))
 assert.deepEqual(messages,[{text:'Первый вопрос'},{text:'Второй вопрос'}])
 workers[0].onmessage({data:{output:Uint8Array.of(4,5,6).buffer}})
 assert.deepEqual(new Uint8Array(await (await b).arrayBuffer()),Uint8Array.of(4,5,6))
 synth.dispose();assert.equal(workers[0].stopped,true)
})
test('cancel and failure reject pending work; next question restarts original worker',async()=>{
 let count=0,current
 const synth=createQuestionSynth({makeWorker:()=>{count++;return current={postMessage(){},terminate(){}}}})
 const a=synth.prepare('Один'),b=synth.prepare('Два')
 const pa=assert.rejects(a,/остановлена/),pb=assert.rejects(b,/остановлена/)
 synth.cancel();await Promise.all([pa,pb])
 const c=synth.prepare('Три');assert.equal(count,2)
 const pc=assert.rejects(c,/Не удалось озвучить/)
 current.onmessage({data:{failed:true}});await pc
 synth.dispose()
})

// Qwen is used only while preparing fixed questions in the level editor.
// The exact original worker, reference recording, model revision and seed
// from 26 December are preserved. No speech request leaves this device.
export function createQuestionSynth({makeWorker=()=>new Worker('./public/ded3/worker.js?v=2612studio3',{type:'module'}),onProgress=()=>{},timeout=900000,idleTimeout=90000}={}){
 let worker,current,idle,timer,closed=false
 const queue=[]
 function release(){clearTimeout(timer);clearTimeout(idle);worker?.terminate();worker=null}
 function stop(reason='Подготовка остановлена.'){
  release()
  const pending=[current,...queue.splice(0)].filter(Boolean)
  current=null
  for(const job of pending)job.reject(Error(reason))
  onProgress('')
 }
 function next(){
  if(current||closed)return
  clearTimeout(idle)
  if(!queue.length){idle=setTimeout(release,idleTimeout);return}
  current=queue.shift()
  onProgress('Готовлю исходный голос Деда №3…')
  try{
   if(!worker){
    const active=worker=makeWorker()
    active.onerror=()=>{if(worker===active)stop('Не запустился голос. Попробуй Chrome на компьютере.')}
    active.onmessage=({data})=>{
     if(worker!==active||!current)return
     if(data.failed){stop('Не удалось озвучить. Проверь интернет и свободную память.');return}
     if(data.output){
      const job=current
      clearTimeout(timer);current=null
      job.resolve(new Blob([data.output],{type:'audio/wav'}))
      onProgress('');next();return
     }
     if(data.progress!=null)onProgress('Загрузка голоса · '+data.progress+'%')
     else if(data.seconds!=null)onProgress('Озвучиваю… '+data.seconds+' с')
    }
   }
   timer=setTimeout(()=>stop('Голос загружается слишком долго. Повтори запись в Chrome на компьютере.'),timeout)
   worker.postMessage({text:current.text})
  }catch{stop('Не удалось запустить исходный голос.')}
 }
 return {
  prepare(text){return new Promise((resolve,reject)=>{if(closed){reject(Error('Голос закрыт.'));return}queue.push({text,resolve,reject});next()})},
  cancel(){stop()},
  dispose(){closed=true;stop()}
 }
}

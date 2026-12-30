import {jokes,advice,sketches,dubbing,memeTasks,relayTasks,quiz,puzzles} from '../lib/prompts.js'
import {hidden,original,again,facts} from '../lib/twist-bank.js'
const groups=[quiz.map(row=>row[0]),puzzles.map(row=>row[0]),advice,jokes,dubbing.map(row=>row[1]),memeTasks,relayTasks,sketches,hidden.map(row=>row[0]),original,again,facts.map(row=>row.q),['Кто на портретах?','У каждого на телефоне свой вопрос']]
const phrases=new Set()
for(let i=0;i<Math.max(...groups.map(a=>a.length));i++){
 for(const group of groups){
  const t=group[i]
  if(t&&!t.includes('@'))phrases.add(t.replace(/\s+/g,' ').trim())
 }
}
export default [...phrases]
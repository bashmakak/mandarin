import {media} from '../lib/media.js'
export async function clip(name){
 const response=await fetch(media+name+'.mp3')
 if(!response.ok)throw Error('audio')
 return response.arrayBuffer()
}

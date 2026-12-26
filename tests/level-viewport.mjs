import assert from 'node:assert/strict'
import {followKeyboard} from '../app/level-viewport.js'

// Safari sends two separate events when it shrinks the visible area and then
// pans the layout viewport to move a focused field away from the keyboard.
const viewport=Object.assign(new EventTarget(),{height:844,offsetTop:0,scale:1})
globalThis.window=Object.assign(new EventTarget(),{visualViewport:viewport})
globalThis.document={activeElement:null}
let next
globalThis.requestAnimationFrame=fn=>{next=fn;return 1}
globalThis.cancelAnimationFrame=()=>{next=null}
const css=new Map()
const panel=Object.assign(new EventTarget(),{
 parentElement:{style:{setProperty:(name,value)=>css.set(name,value)},classList:{toggle(){}}},
 contains:field=>!!field,
 querySelector:()=>({offsetHeight:59}),
 getBoundingClientRect:()=>({top:viewport.offsetTop,bottom:viewport.offsetTop+viewport.height}),
 scrollTop:0
})
function fire(target,event){
 target.dispatchEvent(new Event(event))
 const fn=next
 next=null
 fn?.()
}
const stop=followKeyboard(panel)
assert.equal(css.get('--lvViewport'),'844px')
const field=document.activeElement={
 matches:()=>true,closest:()=>null,
 getBoundingClientRect(){
  const top=viewport.offsetTop+420-panel.scrollTop
  return {top,bottom:top+88,height:88}
 }
}
viewport.height=380
fire(viewport,'resize')
assert.equal(css.get('--lvViewport'),'380px')
assert.ok(field.getBoundingClientRect().bottom<=380)
viewport.offsetTop=288
fire(viewport,'scroll')
assert.equal(css.get('--lvOffset'),'288px')
panel.scrollTop=405
fire(viewport,'scroll')
assert.equal(panel.scrollTop,405) // manual scrolling must still work
fire(panel,'focusin')
assert.ok(field.getBoundingClientRect().top>=288+59)
document.activeElement=null
viewport.offsetTop=0
viewport.height=844
fire(viewport,'resize')
assert.equal(css.get('--lvOffset'),'0px')
assert.equal(css.get('--lvViewport'),'844px')
stop()
viewport.dispatchEvent(new Event('resize'))
assert.equal(next,null)

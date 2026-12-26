// Mobile Safari can pan the visual viewport after shrinking it. Move the
// editor and its dialogs together, leaving the full-screen scenery in place.
export function followKeyboard(panel){
 const frame=panel.parentElement,viewport=window.visualViewport
 let raf,settle,previousHeight=0,focusChanged=false
 function sync(){
  raf=0
  // Leave native pinch zoom and panning alone.
  if(viewport&&viewport.scale>1.01)return
  const height=viewport?.height||window.innerHeight
  const top=Math.max(0,viewport?.offsetTop||0)
  frame.style.setProperty('--lvViewport',height+'px')
  frame.style.setProperty('--lvOffset',top+'px')
  frame.classList.toggle('lvShort',height<250)
  const reveal=focusChanged||previousHeight!==height
  previousHeight=height
  focusChanged=false
  const field=document.activeElement
  if(!reveal||!panel.contains(field)||!field.matches('textarea,input:not([type=checkbox],[type=file])'))return
  // Scroll only the editing surface. scrollIntoView can move the page again.
  const box=field.closest('.lvDialog')||panel
  const bounds=box.getBoundingClientRect()
  const header=box===panel&&height>=250?panel.querySelector('.lvTop').offsetHeight:0
  const start=bounds.top+header+12,end=bounds.bottom-(height>=280?44:16)
  const rect=(field.closest('.lvOption')||field).getBoundingClientRect()
  if(rect.top<start||rect.height>end-start)box.scrollTop+=rect.top-start
  else if(rect.bottom>end)box.scrollTop+=rect.bottom-end
 }
 function schedule(){
  if(!raf)raf=requestAnimationFrame(sync)
 }
 function focus(){
  focusChanged=true
  schedule()
  // iOS may finish moving the caret after the last viewport event.
  clearTimeout(settle)
  settle=setTimeout(()=>{focusChanged=true;schedule()},420)
 }
 sync()
 viewport?.addEventListener('resize',schedule)
 viewport?.addEventListener('scroll',schedule)
 window.addEventListener('resize',schedule)
 panel.addEventListener('focusin',focus)
 panel.addEventListener('focusout',focus)
 return ()=>{
  cancelAnimationFrame(raf)
  clearTimeout(settle)
  viewport?.removeEventListener('resize',schedule)
  viewport?.removeEventListener('scroll',schedule)
  window.removeEventListener('resize',schedule)
  panel.removeEventListener('focusin',focus)
  panel.removeEventListener('focusout',focus)
 }
}

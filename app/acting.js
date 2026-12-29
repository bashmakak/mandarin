import {direction,emotionStart} from './direction.js'
const unit=x=>Math.max(0,Math.min(1,x))
const ease=x=>unit(x)**2*(3-2*unit(x))
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const arc=(t,a,b)=>Math.sin(Math.PI*unit((t-a)/(b-a)))
const r=x=>Math.round(x*10)/10
const move=(x,y)=>'translate('+r(x)+' '+r(y)+')'
const turn=(angle,x=0,y=0)=>'rotate('+r(angle)+' '+x+' '+y+')'
const scale=(x,y=x)=>'scale('+r(x)+' '+r(y)+')'
const props={mic:'mic',inspect:'magnifier',clock:'clockwork',rewind:'clockwork',camera:'camera',paint:'brush',cheer:'trophy',bet:'coin',toast:'toast'}

// Pose the head, face, sleeves and hand-held objects in one coordinate system.
// No React state changes per animation frame and no layout reads in this loop.
export function rig(root,params){
 const one=q=>root.querySelector(q), all=q=>[...root.querySelectorAll(q)]
 const part=Object.fromEntries(['boot.left','boot.right','coat','skull','features','pompom','jaw','whiskers','brow.left','brow.right','specs','bubble','grip','mitten.left','mitten.right','pageProp','hand','jolt','flash'].map(k=>[k,one('.'+k)]))
 const backs=all('.answerBack'),eyes=all('.eye'),pupils=all('.pupil'),arms=[all('.arm.left'),all('.arm.right')],tools=all('.tool')
 const transform=(node,value)=>{if(node.getAttribute('transform')!==value)node.setAttribute('transform',value)}
 const set=(name,value)=>transform(part[name],value)
 const visible=(name,yes)=>{const value=yes?'':'none';if(part[name].style.display!==value)part[name].style.display=value}
 const preference=matchMedia('(prefers-reduced-motion: reduce)')
 let raf,last=0,local=0,began=0,pose='',jaw=0,heard=-10,join=-10,react=-10,fallAt=5,fallen=false,ready,clock=0,boost=-10,stamp,stop=false
 let oldState,oldServer,oldBoost,wasFrozen=false
 const smooth={}
 function update(now){
  const {s,voice,paused,pace=1,speaking,walk,reading,expression}=params.current
  const reduce=preference.matches
  const elapsed=last?(now-last)/1000:0,dt=Math.min(.1,elapsed)
  if(last&&dt<1/35)return
  last=now
  if(paused&&wasFrozen)return
  wasFrozen=paused
  const speed=s?.speed||pace
  if(!paused){local+=elapsed*speed;clock+=elapsed*speed}
  if(s&&(!oldState||oldServer!==s.server||oldState.turn!==s.turn||oldState.paused!==s.paused||oldState.due!==s.due)){
   oldState=s;oldServer=s.server
   if(s.duration)clock=Math.max(0,s.duration-(s.paused?s.left:s.due-s.server)/1000)
   if(s.boostAt&&oldBoost!==s.boostAt){
    oldBoost=s.boostAt;boost=local-Math.max(0,(s.server-s.boostAt)/1000)
   }
   const count=s.stage==='lobby'?s.players.length:s.players.filter(p=>p.ready).length
   if(ready!=null&&count>ready&&local-join>2)join=local
   ready=count
   const fx=s.burst||[]
   if(fx.length>=2&&fx.at(-1).t!==stamp){
    stamp=fx.at(-1).t
    if(local-react>5&&fx.some(a=>[0,2,3].includes(a.n)))react=local
   }
  }
  const sample=paused?0:voice?.mouth?.current?.()??(speaking?.4+.32*Math.sin(local*28):0)
  if(sample>.06)heard=local
  const talking=!!voice?.mouth?.current||local-heard<.26
  if(!fallen&&talking)fallAt=Math.max(fallAt,clock+.35)
  jaw+=(unit(sample*1.17)-jaw)*Math.min(1,dt*(sample>jaw?32:15))
  let next=params.current.pose
  if(s)next=direction(s,s.duration?clock:local,{talking,fallAt,arrived:local-join,cheerAge:local-react,boostAge:local-boost})
  if(next==='broadcast')next=walk?'walk':expression==='salute'?'toast':'letter'
  if(!s&&talking&&['nap','laugh','tumble','stare'].includes(next))next='mic'
  if(next==='tumble')fallen=true
  if(reduce&&['nap','tumble','rewind','laugh','nod'].includes(next))next='welcome'
  if(next!==pose){
   pose=next;began=local
   if(s&&s.duration&&local<.15)began-=clock-emotionStart(s,next,clock)
   root.setAttribute('data-pose',pose)
   for(const node of tools)node.style.display=props[pose]&&node.classList.contains(props[pose])?'':'none'
  }
  const t=reduce?2:local-began,f=reduce?0:local,w=Math.sin(f*2.7),gaze=Math.sin(f*1.6)
  const blend=(key,value,speed=14)=>smooth[key]=reduce||smooth[key]===undefined?value:smooth[key]+(value-smooth[key])*(1-Math.exp(-dt*speed))
  const opening=reduce?0:arc(local,0,.8)
  let tilt=3*w-2,dx=2*gaze,dy=2*w,angle=0,bob=2*w,squash=1,jump=0
  let lx=65,ly=260,la=-16,rx=268,ry=254,ra=14
  let px=3.5,py=1,brow=-2,ask=2,eye=1,mouth=.12+mouthScale(),width=1,bubble=0,burst=false
  let glasses=false,paper=false,flash=false
  function mouthScale(){return reduce?0:jaw*.88}
  const look=reduce?0:ramp(f%5.3,1.3,1.48)-ramp(f%5.3,3.8,4)
  px-=5*look
  if(talking){dy-=jaw*4;tilt+=jaw*4;ask+=jaw*5}
  switch(pose){
   case 'greet':case 'hello':case 'present':{
    const wave=1-ramp(t,1.1,1.75)
    rx=278+22*Math.sin(13*t)*wave;ry=231-111*wave;ra=8+27*Math.sin(13*t)*wave
    tilt=-9*wave;px=6;py=-2;brow=-6;mouth+=.22*wave;jump=13*arc(t,.08,.56)
    break
   }
   case 'mic':
    rx=228+6*w;ry=253-jaw*11;ra=-23;px=talking?0:5;py=talking?0:4
    if(talking){lx=47;ly=196+15*Math.sin(6*f);la=-49;tilt-=6}
    break
   case 'deal':{
    // Bury the mitten behind the rim, pull up the stack, then spread the cards.
    const reach=ramp(t,.04,.43),pull=ramp(t,.67,1.19),dip=reach-pull
    const fan=ramp(t,1.08,1.56),shake=Math.sin(29*t)*arc(t,.31,.83)
    const high=arc(t,1.03,1.46),show=fan*Math.sin(3.9*f)
    dx=17*dip;dy+=16*dip;tilt=12*dip-8*pull+2*w
    px=6-5*pull*look;py=6-10*pull+5*look*pull;brow=5*dip-8*high;ask=6*pull
    rx=257+84*reach+11*shake+18*pull;ry=208+104*reach-122*pull-22*high+6*show
    ra=4-9*dip+6*pull+4*show;lx=72+28*dip;ly=246-25*pull;la=-18+12*dip
    for(const [i,card] of backs.entries()){
     const spread=backs.length===1?0:(i-1.5)*(31*fan+3*high)
     card.style.display=t<.69?'none':''
     transform(card,turn(spread)+move(0,89*(1-ramp(t,.69,1.04))))
    }
    burst=t>1.16&&t<1.53
    break
   }
   case 'think':
    lx=113;ly=211;la=27;tilt=-8+3*w;py=-6;px=gaze>0?5:-4;ask=8;break
   case 'inspect':
    rx=208+8*w;ry=209;ra=-5;tilt=5;px=5-11*look;py=4;lx=100;ly=236;ask=6;break
   case 'paint':
    rx=276;ry=235+10*w;ra=13+10*Math.sin(f*4);tilt=-6;px=6;py=-2;ly=217;la=28;break
   case 'camera':{
    const snap=ramp(t,.36,.91)-ramp(t,1.57,2.1)
    rx=267-63*snap;ry=266-78*snap;ra=4-4*snap;lx=68+62*snap;ly=245-59*snap
    flash=t>1.17&&t<1.28;eye=1-.92*arc(t,1.1,1.52);tilt=-4+4*snap;py=5;break
   }
   case 'bet':rx=273;ry=220-56*arc(t,.3,.9);px=6;py=-3;ask=7;break
   case 'nap':{
    const doze=ramp(t,0,.7)-ramp(t,3.24,3.36),pop=arc(t,3.22,3.71)
    const breath=Math.sin(4.5*t)
    tilt=14*doze-12*pop;dy=doze*(20+4*breath)-pop*10;dx=6*doze;eye=1-.98*doze
    bob=11*doze;squash=1-.046*doze;ly=268-78*pop;ry=269-80*pop;rx=270+15*pop
    mouth=.17+doze*.35+pop*.65;width=.55;px=0;py=1;brow=5*doze-13*pop
    bubble=doze*(.68+.21*breath+.16*ramp(t,2.75,3.2));burst=pop>.46;jump=18*pop
    break
   }
   case 'nod':
    dy+=15*arc(t,0,.46);tilt=-6;px=6;ry=223;brow=-8;break
   case 'clock':case 'rewind':{
    const back=pose==='rewind',surprise=arc(t,0,.53)
    rx=266;ry=205+4*w;ra=2;px=back?6:5-8*look;py=3-9*look
    tilt=back?-9:6;ask=8;brow=-5-6*surprise
    lx=back?147+24*Math.sin(t*7):81;ly=back?199:250;la=back?58:9
    mouth+=surprise*.46;burst=back&&t>.68&&t<1.16
    set('hand',turn(back?60-300*ramp(t,.2,1.42):72*Math.min(5,Math.floor(t)),0,0))
    break
   }
   case 'drum':
    px=Math.sin(f*7)>0?6:-6;py=4;ly=221+12*Math.sin(f*35);ry=221-12*Math.sin(f*35)
    lx=114;rx=220;la=33;ra=-33;tilt=-2;dy=7;brow=3;ask=0;break
   case 'glasses':{
    const put=ramp(t,0,.46)-ramp(t,.57,.99)
    glasses=true;lx=73+17*put;ly=244-128*put;la=-6;tilt=5;dx=6;dy=5;py=5;px=4-9*look;ask=7
    set('specs',move(0,105*(1-ramp(t,0,.5)))+turn(-12*(1-ramp(t,0,.5)),166,108))
    break
   }
   case 'laugh':
    bob=8*Math.sin(t*17);tilt=10;eye=.11;lx=122;rx=210;ly=244;ry=241;mouth=.78+.17*w;burst=t<.44;break
   case 'stare':
    tilt=0;dx=0;dy=0;px=0;py=0;ask=0;brow=t>1.4?-10:0;mouth=.06;width=.66;bob=0;break
   case 'tumble':{
    const drop=ramp(t,.28,.8)-ramp(t,1.47,2.23)
    angle=-43*drop+10*arc(t,0,.35);tilt=-9;px=0;py=-6;ly=247-115*drop;ry=250-140*drop
    bob=14*drop;dx=-6;eye=1-.94*arc(t,.76,1.12);mouth=.12+.75*drop;width=.62;burst=t>.73&&t<1.25
    break
   }
   case 'cheer':
    rx=276;ry=207-65*arc(t,.21,1)-14*w;ra=12;ly=201;la=-35
    jump=23*arc(t,.16,.79)+9*arc(t,.84,1.15);tilt=-9;burst=t>.32&&t<1.2;mouth+=.23;break
   case 'walk':
    bob=6*Math.sin(f*21.66);angle=3*w;lx=67+32*Math.sin(f*10.83);rx=267-32*Math.sin(f*10.83);px=6;break
   case 'letter':
    paper=true;lx=82;rx=249;ly=249;ry=246;la=11;ra=-11
    if(expression==='serious'||!reading){py=6-6*look;px=-4+8*look;dy=10-11*look;tilt=-5}
    else{px=0;py=0;tilt=expression==='smug'?-12:expression==='amazed'?8:-3;ask=expression==='smug'?10:2;brow=expression==='amazed'?-9:-2}
    break
   case 'toast':rx=273;ry=186+6*Math.cos(t*3);ra=8;px=0;py=0;tilt=-7;break
  }
  if(reduce){jump=0;eye=1;burst=false;flash=false;angle=0}
  const blink=reduce?0:Math.max(arc(f%4.77,2.23,2.41),arc(f%8.3,6.17,6.3))
  const blinkY=Math.max(.025,eye*(1-.98*blink))
  const tip=blend('tilt',tilt),lift=blend('bob',bob,21)-jump
  const fall=blend('fall',angle,24)
  transform(root,move(-fall*1.98,-jump+Math.min(0,fall)*.52)+turn(fall,166,348))
  set('coat',move(0,lift+jump)+turn(-opening*4,166,300)+move(166,329)+'scale(1 '+squash+')'+move(-166,-329))
  set('skull',move(blend('dx',dx),blend('dy',dy))+turn(tip,166,196))
  set('features',move(blend('face',px*.73),py*.25))
  set('pompom',turn(4*Math.sin(f*3.4)-tip*.36+12*opening,234,50))
  const gazeX=blend('px',px,23),gazeY=blend('py',py,23)
  for(const p of pupils)transform(p,move(gazeX,gazeY))
  for(const e of eyes)transform(e,'scale(1 '+blinkY.toFixed(2)+')')
  set('brow.left',move(0,blend('bl',brow-ask))+turn(-ask,0,-24))
  set('brow.right',move(0,blend('br',brow+ask*.4))+turn(ask+9,0,-24))
  set('jaw',move(166,163)+'scale('+width+' '+Math.min(1,mouth).toFixed(2)+')'+move(-166,-163))
  set('whiskers',move(0,-jaw*4.4)+turn(jaw*2,166,153))
  visible('specs',glasses);visible('bubble',bubble>.1);if(part.flash)visible('flash',flash)
  if(bubble>.1)set('bubble',move(184,143)+scale(bubble)+move(-184,-143))
  visible('jolt',burst);visible('pageProp',paper)
  if(paper)set('pageProp',move(0,4*w+32*(1-ramp(t,0,.52)))+turn(2*w,166,280))
  for(const [i,side] of ['left','right'].entries()){
   const x=blend('handX'+i,i?rx:lx,23),y=blend('handY'+i,i?ry:ly,23),a=blend('handA'+i,i?ra:la,22)
   const d='M'+(i?229:103)+' 210Q'+(i?310:22)+' '+r(262+(y-240)*.36)+' '+r(x)+' '+r(y+8)
   for(const el of arms[i])if(el.getAttribute('d')!==d)el.setAttribute('d',d)
   const hand=move(x,y)+turn(a)
   set('mitten.'+side,hand)
   if(i)set('grip',hand)
   const step=walk&&!reduce?Math.sin(f*10.83+i*Math.PI):0
   set('boot.'+side,move((i?207:125)+step*24,394-Math.max(0,step)*20)+turn(-step*12))
  }
 }
 function frame(now){if(stop)return;update(now);raf=requestAnimationFrame(frame)}
 frame(performance.now())
 return ()=>{stop=true;cancelAnimationFrame(raf)}
}

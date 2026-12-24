import * as T from 'three'
import {createWorld,addLife} from './world.js'
import {V,room,clamp,pushOut} from './field.js'
import {createPilot} from './pilot.js'
import {plan} from './navigation.js'
import {byId,sideText,target,region} from './atlas.js'
import {softwareCompositor} from './render.js'
import {hud} from './hud.js'

const $=id=>document.getElementById(id)
const player={p:target('entry'),velocity:V(),yaw:.091,pitch:.073,flight:null}
const {p,velocity}=player
const shared={height:{value:innerHeight},time:{value:0},explorer:{value:p},scan:{value:0}}
const camera=new T.PerspectiveCamera(63,1,.024,108)
const scene=new T.Scene(),canvas=$('scene')
let compositor,ui,renderer,pilot,t=0,arm=1,drive=0,bank=0,pulseAt=-9,pixelRatio=1
const press=new Set(),tapped=new Map(),stick={x:0,y:0}
let drag,stickID
const flyButtons=['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
const labels={KeyW:'W',KeyA:'A',KeyS:'S',KeyD:'D',Space:'Space',ShiftLeft:'Shift',ShiftRight:'Shift'}
const key=(...codes)=>Number(codes.some(c=>press.has(c)||tapped.has(c)))
function toggle(code,state){
  if(state){cancel();press.add(code);tapped.set(code,.05)}else press.delete(code)
  if(labels[code])for(let k of document.querySelectorAll('#keys kbd')){
    if(k.textContent===labels[code])k.classList.toggle('active',state)
  }
}
function release(){
  tapped.clear()
  for(let code of press)toggle(code,false)
  drag=null;stickID=null;stick.x=stick.y=0
  $('stick').firstElementChild.style.transform=''
  $('rise').classList.remove('active');$('fall').classList.remove('active')
}
function touchMode(on){
  document.body.classList.toggle('touch',on)
  ui.refresh()
}
function input(){
  touchMode(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0)
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const c=e.code
    if(ui.paused){
      if((ui.mode==='notes'&&c==='KeyN')||(ui.mode==='chart'&&c==='KeyM'))ui.close()
      return
    }
    if(flyButtons.includes(c)){
      if(e.target instanceof HTMLButtonElement&&c==='Space'&&e.target.matches(':focus-visible'))return
      e.preventDefault();if(!e.repeat)toggle(c,true);return
    }
    if(e.repeat)return
    if(c==='Escape'||c==='KeyP'){e.preventDefault();ui.menu()}
    if(c==='KeyE')ui.scan()
    if(c==='KeyM')ui.chart()
    if(c==='KeyN')ui.journal()
    if(c==='KeyR')home()
  })
  window.addEventListener('keyup',e=>toggle(e.code,false))
  window.addEventListener('blur',release)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'&&!document.body.classList.contains('touch'))touchMode(true)
    if(e.pointerType==='mouse'&&document.body.classList.contains('touch'))touchMode(false)
  },true)
  document.addEventListener('click',e=>{
    if(!ui.paused&&e.detail>0)document.activeElement?.blur()
  })
  canvas.addEventListener('pointerdown',e=>{
    if(drag||ui.paused)return
    canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  })
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.abs(dx)+Math.abs(dy)>0)cancel()
    const gain=e.pointerType==='touch'?.0062:.0045
    player.yaw+=dx*gain;player.pitch=clamp(player.pitch-dy*gain,-1.48,1.48)
    drag.x=e.clientX;drag.y=e.clientY
  })
  canvas.addEventListener('lostpointercapture',()=>drag=null)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  const pad=$('stick')
  const handle=e=>{
    if(e.pointerId!==stickID)return
    const {x,y,width}=pad.getBoundingClientRect()
    const dx=e.clientX-x-width/2,dy=e.clientY-y-width/2
    const r=width*.335,d=Math.max(r,Math.hypot(dx,dy))
    stick.x=dx/d;stick.y=-dy/d
    pad.firstElementChild.style.transform='translate('+stick.x*r+'px,'+-stick.y*r+'px)'
  }
  pad.onpointerdown=e=>{
    cancel();stickID=e.pointerId;pad.setPointerCapture(stickID);handle(e)
  }
  pad.onpointermove=handle
  pad.onlostpointercapture=()=>{stickID=null;stick.x=stick.y=0;pad.firstElementChild.style.transform=''}
  for(let [btn,code] of [['rise','Space'],['fall','ShiftLeft']]){
    const el=$(btn)
    el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);toggle(code,true);el.classList.add('active')}
    el.onlostpointercapture=()=>{toggle(code,false);el.classList.remove('active')}
  }
}
function cancel(){
  if(player.flight){player.flight=null;velocity.set(0,0,0);ui.flight(null)}
}
function home(){
  cancel();release();ui.flight(null);p.copy(target('entry'));velocity.set(0,0,0)
  player.yaw=.091;player.pitch=.073;arm=1;drive=bank=0;pulseAt=-9;ui.refresh();render(0)
}
function travel(id,s){
  cancel()
  const cross=id==='entry'&&region(p)!=='throat'&&p.x*s<0
  const junction=target('throat')
  const path=plan(p,cross?junction:target(id,s))
  const next=cross?plan(junction,target(id,s)):null
  if(!path.length||(cross&&!next.length)){ui.notify('<p>ここからの経路が見つかりません。壁から少し離れてください。</p>');return}
  velocity.set(0,0,0)
  const goal=byId[id].name
  player.flight={id,s,path,next,cross,elapsed:0}
  ui.flight(id==='throat'?goal:sideText(s)+'の'+goal)
}
function aim(dir,dt){
  const goal=Math.atan2(dir.x,-dir.z)
  const a=goal-player.yaw
  if(Math.hypot(dir.x,dir.z)>.035)player.yaw+=clamp(Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-5.5*dt)),-2.65*dt,2.65*dt)
  const pitch=Math.atan2(dir.y,Math.hypot(dir.x,dir.z))
  player.pitch+=(clamp(pitch,-1.46,1.46)-player.pitch)*(1-Math.exp(-4.1*dt))
}
function auto(dt){
  const f=player.flight
  const {path,id}=f
  f.elapsed+=dt
  if(f.arrived){
    aim(f.final,dt)
    if(f.next&&f.elapsed>3.85){
      f.arrived=false;f.elapsed=0;f.path=f.next;f.next=null
      ui.flight(sideText(f.s)+'の鼻前庭')
    }else if(!f.next&&f.elapsed>1.4){
      player.flight=null;ui.refresh()
    }
    return
  }
  let focus=p.clone(),ahead=3.3
  for(const point of path){
    const d=point.distanceTo(focus)
    if(d>ahead){focus.lerp(point,ahead/d);break}
    focus.copy(point);ahead-=d
  }
  const dir=focus.sub(p)
  if(dir.lengthSq()>.02)aim(dir,dt)
  const speed=(5.25+clamp(room(p)-1.1,0,2)*1.6)*clamp((f.elapsed-.26)*1.8)
  let step=speed*dt
  while(path.length&&step>0){
    const distance=path[0].distanceTo(p)
    if(distance<=step){p.copy(path.shift());step-=distance}
    else{p.lerp(path[0],step/distance);break}
  }
  drive=speed/8.6;bank=0
  if(!path.length){
    drive=0
    const place=f.next?'throat':id
    const facing={
      throat:[Math.PI,0],entry:[-f.s*.091,.073],
      cheek:[-f.s*1.76,.425],brow:[-f.s*1.97,-1.4],
      cells:[-f.s*3.035,-.84],deep:[-f.s*2.81,-.102],
      middle:[f.s*.18,-.27],superior:[-f.s*.02,.1],
      septum:[-f.s*.34,0],inferior:[f.s*.03,.17]
    }[place]
    f.arrived=true;f.elapsed=0
    const [a,b]=facing
    f.final=V(Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b))
    if(!f.next)ui.flight(null)
    ui.discover(place,true)
  }
}
function manual(dt){
  player.yaw+=(key('ArrowRight')-key('ArrowLeft'))*1.67*dt
  player.pitch=clamp(player.pitch+(key('ArrowUp')-key('ArrowDown'))*dt*1.36,-1.48,1.48)
  const {yaw,pitch}=player
  const forward=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
  const right=V(Math.cos(yaw),0,Math.sin(yaw))
  bank=stick.x+key('KeyD')-key('KeyA')
  const dir=forward.multiplyScalar(stick.y+key('KeyW')-key('KeyS')).addScaledVector(right,bank)
  dir.y+=key('Space')-key('ShiftLeft','ShiftRight')
  dir.clampLength(0,1)
  const speed=4.25+clamp(1.35*(room(p)-.7),0,2.45)
  velocity.lerp(dir.multiplyScalar(speed),1-Math.exp(-dt*10.4))
  if(velocity.lengthSq()<.0001)velocity.set(0,0,0)
  p.addScaledVector(velocity,dt)
  pushOut(p,velocity)
  drive=velocity.length()/6.7
}
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.fov=camera.aspect<.83?74:63
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(pixelRatio)
  renderer.setSize(innerWidth,innerHeight,false)
  shared.height.value=canvas.height
  ui?.refresh()
  if(ui?.paused)render(0)
}
function render(dt=.016){
  camera.rotation.set(player.pitch,-player.yaw,0,'YXZ')
  const offset=V(0,camera.aspect<.83?.695:.905,4.28).applyQuaternion(camera.quaternion)
  // Sphere-trace the spring arm; shorten the arm before it can cross a wall.
  let limit=1
  const probe=V()
  for(let k=0;k<=1.04;k+=.04){
    probe.copy(p).addScaledVector(offset,k)
    if(room(probe)<.18){limit=Math.max(.085,k-.04);break}
  }
  arm=Math.min(limit,arm+(limit-arm)*(1-Math.exp(-5*dt)))
  camera.position.copy(p).addScaledVector(offset,arm)
  camera.updateMatrixWorld()
  pilot(p,camera,t,(camera.aspect<.83?.81:.935)*arm,bank,drive,dt)
  shared.time.value=t
  shared.scan.value=t-pulseAt<1.55?(t-pulseAt)*16:0
  ui.update(dt)
  if(compositor)compositor();else renderer.render(scene,camera)
}
let prevTime=0,slow=0
function tick(now){
  requestAnimationFrame(tick)
  const elapsed=(now-prevTime)*.001
  if(elapsed<.013&&elapsed>0)return
  prevTime=now
  if(ui.paused||document.hidden)return
  const dt=clamp(elapsed,0,compositor?.24:.1)
  t+=dt
  for(let left=dt;left>0;left-=1/60){
    const step=Math.min(1/60,left)
    if(player.flight)auto(step);else manual(step)
    // Preserve taps that begin and end between rendering frames.
    for(const [code,left] of tapped){
      if(left<=step)tapped.delete(code);else tapped.set(code,left-step)
    }
  }
  render(dt)
  if(elapsed>.045)slow++;else slow=Math.max(slow-1,0)
  if(!compositor&&slow>9&&pixelRatio>.69&&(drive>.05||drag)){
    pixelRatio=Math.max(.68,pixelRatio*.82)
    slow=0;resize()
  }
}
async function init(){
  renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  pixelRatio=Math.max(.85,Math.min(1.65,devicePixelRatio,Math.sqrt(2580000/(innerWidth*innerHeight))))
  resize()
  window.addEventListener('resize',resize)
  const g=await createWorld(scene,shared)
  addLife(scene,g,shared)
  const gl=renderer.getContext()
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const software=ext&&/swiftshader|llvmpipe|software raster/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  const actors=software?new T.Scene():scene
  pilot=createPilot(actors)
  if(software)compositor=softwareCompositor(renderer,scene,actors,camera,shared)
  ui=hud(player,camera,{release,cancel,home,travel,pulse(){pulseAt=t}})
  input()
  render()
  $('loading').hidden=true;window.ready=true
  if(DEBUG)window.game={camera,scene,p,player,ui,shared,room,render,home,travel,manual,auto,renderer,look:(a,b)=>{player.yaw=a;player.pitch=b;render()}}
  requestAnimationFrame(tick)
}
init().catch(e=>{
  $('loadText').textContent='3Dの読み込みに失敗しました。WebGL 2 が有効な新しいブラウザで開いてください。'
  console.error(e)
})

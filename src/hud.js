import {clamp,free,P,V} from './field.js'
import {places,byId,target,sideText,region,location} from './atlas.js'
import {mapMarkup,moveMarker} from './maps.js'

const $=id=>document.getElementById(id)
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>'
const sideOf=p=>p.x>0?1:-1
const tags=[
  ['inferior',7.75,2.53,12.48,-1],['septum',1.25,4.64,8.6,1],
  ['middle',8.3,10.7,18.85,-1],['inferior',6.5,2.52,19,-1],['septum',1.36,5.6,24,1],
  ['cheek',12.7,7.14,27.9,-1],['cells',14,13.3,21.4,-1],['brow',10,17,15,1],
  ['middle',6.65,9,28,-1],['superior',4.3,18.15,40,-1],['deep',5,22,55,1],
  ['throat',0,3,65,-1],['entry',6.2,1.9,1.9,-1],['septum',1.2,6.9,42,1],
  ['septum',1.25,3,57,1]
]
function makeTag(){
  const t=document.createElement('div');t.className='tag'
  t.innerHTML='<svg width="1" height="1"><path stroke="#fff" stroke-opacity=".88" stroke-width="1.2" fill="none"/><circle r="8.8" fill="#70ffe932" stroke="#c5fffa" stroke-width="1.35"/><circle r="4.2" fill="#78ffec" stroke="white" stroke-width="1"/></svg><button class="nameplate"></button>'
  $('labels').append(t)
  return {root:t,line:t.querySelector('path'),button:t.querySelector('button')}
}
function compass(yaw){
  const ctx=$('compass').firstElementChild.getContext('2d')
  ctx.setTransform(2,0,0,2,0,0)
  ctx.clearRect(0,0,340,48)
  ctx.fillStyle='#68ffea'
  ctx.beginPath();ctx.moveTo(164,1);ctx.lineTo(176,1);ctx.lineTo(170,8);ctx.fill()
  const a=yaw*180/Math.PI
  ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 14px sans-serif'
  for(let i=Math.floor(a/5)-18;i<Math.floor(a/5)+19;i++){
    const x=170+(i*5-a)*1.89
    const big=i%18===0
    ctx.globalAlpha=clamp((163-Math.abs(x-170))*.014)* (big?1:(i%3===0?.8:.46))
    if(big)ctx.fillText(['奥','左','前','右'][((i/18)%4+4)%4],x,39)
    ctx.fillRect(x-.65,14,big?2:1.3,big?8:i%3===0?9:5)
  }
  ctx.globalAlpha=1
}
const storageKey='nasal-voyage-notes-v1'
export function hud(player,camera,actions){
  const nodes=[makeTag(),makeTag()]
  const prev=V(1000,0,0)
  let prevYaw=-99,prevPitch=-99,lastSide=-1,lastW=0
  const panel=$('panel'),info=$('info')
  let mode='',paused=false,timer=0,showLabels=true,scanTime=0
  let found=new Set(['entry'])
  try{for(let id of JSON.parse(localStorage.getItem(storageKey)||'[]'))if(byId[id])found.add(id)}catch{}
  function count(){
    $('count').innerHTML=found.size+' <i>/ '+places.length+'</i>'
    try{localStorage.setItem(storageKey,JSON.stringify([...found]))}catch{}
  }
  count()
  $('sideMap').innerHTML=mapMarkup('mini')
  let mini=$('sideMap').querySelector('.marker'),axial=false
  function notify(html,secs=5){
    info.innerHTML=html
    info.hidden=false;timer=secs
    info.onclick=()=>{info.hidden=true;timer=0}
    info.animate([{opacity:.86,translate:'0 -8px'},{opacity:1,translate:'0 0'}],{duration:260})
  }
  function discover(id,force=false){
    const isNew=!found.has(id)
    if(!isNew&&!force)return
    if(isNew){found.add(id);count();prev.x=999}
    const o=byId[id]
    const head=isNew?(found.size===places.length?'全10部位を発見！':'新発見'):'観察中'
    notify('<div><em>'+head+'</em><strong>'+o.name+'</strong><small>'+o.kana+'</small></div><p>'+o.desc+'</p>',isNew?6.5:5.5)
  }
  function placeTags(){
    nodes.forEach(el=>el.root.hidden=true)
    if(!showLabels||player.flight&&!player.flight.arrived)return
    const {p}=player,s=sideOf(p),w=innerWidth,h=innerHeight
    const small=w<=740||h<=530
    const place=region(p)
    const portals={
      cheek:[16.6,7.2,29],brow:[8.26,25,15.4],cells:[14.8,15.5,22.8],deep:[5.2,22.5,57.2]
    }
    const choices=place==='throat'?[['left',4.35*s,3.7,55,s],['right',-4.35*s,3.7,55,-s]]:
      portals[place]?[['exit',...portals[place],-1]]:tags
    const used=new Set(),bounds=[]
    const map=$('mini').getBoundingClientRect()
    let shown=0
    for(const [id,x,y,d,dir] of choices){
      if(shown>=nodes.length)break
      if(used.has(id))continue
      const v=P(s*x,y,d),distance=v.distanceTo(p)
      if(distance<(choices===tags?2.1:.86)||distance>18)continue
      const q=v.clone().project(camera)
      if(q.z>1||q.z< -1||Math.abs(q.x)>.86||Math.abs(q.y)>.7)continue
      if(!free(camera.position,v.clone().lerp(camera.position,.083),-.05))continue
      const u=(q.x+1)*w*.5,b=(1-q.y)*h*.5
      let sign=dir*(-s)
      if(w<640)sign=u>w*.5?1:-1
      const bw=small?92:116
      const ex=clamp(u+sign*(small?47:Math.min(w*.057,82))+(sign<0?-bw:0),12,w-bw-12)
      const ey=b-(small?59:82)
      if(ey<(small?71:93)||ey>h-102||ex<map.right+5&&ey+44>map.top&&ey<map.bottom+4)continue
      if(bounds.some(([x,y])=>Math.abs(x-ex)<bw+12&&Math.abs(y-ey)<74))continue
      bounds.push([ex,ey]);used.add(id)
      const node=nodes[shown++]
      node.root.hidden=false
      node.root.style.transform='translate('+u.toFixed(1)+'px,'+b.toFixed(1)+'px)'
      const tx=ex-u,ty=ey-b
      const endX=tx+(.5-.24*sign)*bw
      const endY=ty+(small?22:29)
      node.line.setAttribute('d','M0 0L'+(endX*.54)+' '+endY+'H'+endX)
      node.button.style.transform='translate('+tx+'px,'+ty+'px)'
      node.button.classList.toggle('found',found.has(id))
      if(byId[id]){
        node.button.textContent=byId[id].name
        node.button.onclick=()=>scan(id)
      }else{
        const way=id==='right'?-1:id==='left'?1:s
        node.button.textContent=(id==='exit'?'':sideText(way))+'鼻腔へ'
        node.button.onclick=()=>route(id==='exit'?(place==='deep'?'superior':'middle'):'entry',way)
      }
    }
  }
  function scan(id){
    if(paused||scanTime>0)return
    scanTime=1.5
    $('scanner').classList.add('live')
    actions.pulse()
    if(!id){
      const {p}=player,s=sideOf(p),zone=region(p)
      const visible=nodes.filter(e=>!e.root.hidden).map(n=>places.find(o=>o.name===n.button.textContent))
      const local=places.map(o=>{
        const dest=target(o.id,s)
        return {o,d:p.distanceTo(dest),clear:free(p,dest,.13)}
      }).filter(({d,clear})=>clear&&d<10.5).sort((a,b)=>a.d-b.d)
      const options=[byId[zone],...visible,...local.map(t=>t.o)].filter(Boolean)
      id=(options.find(o=>!found.has(o.id))||options[0])?.id
    }
    if(id)discover(id,true)
    else notify('<div>'+icon('scan')+'<strong>'+location(player.p)+'</strong></div><p>近くに観察ポイントはありません。マップで次の行き先を選べます。</p>',3.5)
  }
  function update(dt){
    const {p,yaw,pitch}=player
    if(timer>0){timer-=dt;if(timer<=0)info.hidden=true}
    if(scanTime>0){scanTime-=dt;if(scanTime<=0)$('scanner').classList.remove('live')}
    if(p.distanceToSquared(prev)<.000003&&prevYaw===yaw&&prevPitch===pitch&&innerWidth===lastW)return
    lastW=innerWidth;prev.copy(p);prevYaw=yaw;prevPitch=pitch
    const showBoth=region(p)==='throat'||!!player.flight?.cross
    if(axial!==showBoth){
      axial=showBoth
      $('sideMap').innerHTML=mapMarkup('mini',axial)
      mini=$('sideMap').querySelector('.marker')
    }
    moveMarker(mini,p,yaw,pitch,axial)
    compass(yaw);placeTags()
    $('location').textContent=location(p)
    if(region(p)!=='throat')lastSide=sideOf(p)
    const key=region(p)
    if(key&&key!=='entry'&&key!==player.flight?.id&&!(player.flight?.next&&key==='throat'))discover(key)
    for(let i=1;i<=4;i++){
      const o=places[i]
      if(found.has(o.id)||player.flight?.id===o.id)continue
      const dest=target(o.id,lastSide)
      if(p.distanceTo(dest)<2.65&&free(p,dest,.25))discover(o.id)
    }
  }
  function flight(change){
    const el=$('inFlight')
    el.hidden=!change;prev.x=999;info.hidden=true
    if(!change)return
    el.innerHTML=icon('launch')+'<span>'+change+'へ自動飛行中</span><b>中止</b>'
    el.onclick=actions.cancel
  }
  function close(){
    paused=false;mode='';panel.close()
    document.activeElement?.blur()
    actions.release();prev.x=999
  }
  function open(title,ico,kind,html){
    paused=true;mode=kind;actions.release()
    panel.className=kind
    panel.innerHTML='<div class="dialog-head"><h2>'+icon(ico)+title+'</h2><button class="circle" aria-label="閉じる" data-close>'+icon('close')+'</button></div><div class="content">'+html+'</div>'
    panel.querySelectorAll('[data-close]').forEach(e=>e.onclick=close)
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
  }
  function route(id,side){
    close();actions.travel(id,side)
  }
  const goButton=label=>'<button class="primary" id="travel">'+icon('launch')+label+'</button>'
  function chart(axial=true){
    const {p,yaw,pitch}=player
    const way=sideText(-lastSide)
    open('鼻腔マップ','world','chart',`
      <div class="switch"><button data-mode="a" class="${axial?'selected':''}">左右のつながり</button><button data-mode="s" class="${!axial?'selected':''}">横から見た断面</button></div>
      <div class="drawing">${mapMarkup('big',axial)}</div>
      <div class="where">${icon('pin')}現在地 <b>${location(p)}</b></div>
      <p>${axial?'下が鼻先、上がのどの方向です。左右の空気の通り道は鼻中隔で仕切られ、奥の上咽頭で合流します。':'鼻腔の外側の壁には3段のひだがあります。点線の上顎洞は、ひだのさらに外側、頬の奥にあります。'}</p>
      ${goButton('上咽頭を通って'+way+'の入口へ')}
      <button class="secondary" id="dest">${icon('book')}探検ノートから行き先を選ぶ</button>
      <small>模式図です。左右は鼻の持ち主から見た向きです。</small>`)
    moveMarker(panel.querySelector('.marker'),p,yaw,pitch,axial)
    panel.querySelector('[data-mode="a"]').onclick=()=>chart(true)
    panel.querySelector('[data-mode="s"]').onclick=()=>chart(false)
    $('travel').onclick=()=>route('entry',-lastSide)
    $('dest').onclick=()=>journal()
  }
  function journal(selected='throat',side=lastSide){
    const id=selected,o=byId[id],known=found.has(id)
    const options=places.map((obj,i)=>(i===0?'<h3>鼻腔とのど</h3>':i===6?'<h3>副鼻腔</h3>':'')+
      '<button data-id="'+obj.id+'" class="'+(obj.id===id?'selected':'')+'"><span class="'+(found.has(obj.id)?'seen':'')+'">'+(found.has(obj.id)?icon('check'):'')+'</span>'+obj.name+'</button>').join('')
    open('探検ノート','book','notes',`
      <div class="progress"><b>${found.size} / 10 部位を発見</b><span><i style="width:${found.size*10}%"></i></span></div>
      <div class="notebook"><div class="list">${options}</div>
      <section>
        <em>${known?'発見済み':'未発見'}</em>
        <h3>${o.name}</h3>
        <small>${o.kana}</small>
        <p>${o.desc}</p>
        <div class="hint">${icon('pin')}<span>${o.hint}</span></div>
        ${id==='throat'?'<div class="joint">左右共通の空間</div>':'<div class="switch"><button data-side="-1" class="'+(side<0?'selected':'')+'">右側</button><button data-side="1" class="'+(side>0?'selected':'')+'">左側</button></div>'}
        ${goButton(o.name+'へ飛ぶ')}
      </section></div>
      <small>部位に近づくか、周りをスキャンすると発見として記録されます。</small>`)
    panel.querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>journal(el.dataset.id,side))
    panel.querySelectorAll('[data-side]').forEach(el=>el.onclick=()=>journal(id,Number(el.dataset.side)))
    $('travel').onclick=()=>route(id,side)
  }
  function menu(){
    const touch=document.body.classList.contains('touch')
    open('一時停止','turn','menu',`
      <p>鼻の中を飛び回って、10か所の観察ポイントを見つけましょう。</p>
      <div class="how">
        <span>前後左右に移動</span><b>${touch?'左のスティック':'W A S D'}</b>
        <span>視点を変える</span><b>${touch?'画面をスワイプ':'ドラッグ / 矢印キー'}</b>
        <span>上昇 / 下降</span><b>${touch?'↑ / ↓':'Space / Shift'}</b>
        <span>スキャン</span><b>${touch?'右下のボタン':'E / 部位をクリック'}</b>
        <span>マップ / 探検ノート</span><b>${touch?'地図 / 本のボタン':'M / N'}</b>
      </div>
      <button id="toggle">部位名を表示<span class="slider ${showLabels?'on':''}"></span></button>
      <button class="primary" data-close>探検を続ける</button>
      <button class="secondary" id="home">${icon('turn')}右の入口に戻る</button>
      <small>このゲームは鼻の構造を学ぶための模式モデルです。開口部を広げ、篩骨洞の小部屋や粘膜の細部を簡略化しています。実際の形には個人差があります。</small>`)
    $('toggle').onclick=()=>{showLabels=!showLabels;$('toggle').firstElementChild.classList.toggle('on',showLabels)}
    $('home').onclick=()=>{close();actions.home()}
  }
  panel.oncancel=e=>{e.preventDefault();close()}
  panel.onclick=e=>{
    if(e.target===panel){
      const r=panel.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
    }
  }
  $('scanner').onclick=()=>scan()
  $('pause').onclick=menu
  $('mini').onclick=()=>chart()
  $('journal').onclick=()=>journal()
  return {update,flight,discover,notify,scan,menu,chart,journal,close,
    get mode(){return mode},get paused(){return paused},refresh(){prev.x=999}}
}

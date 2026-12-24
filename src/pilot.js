import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {V} from './field.js'

// View-space soft boxes, warm edge lights and a blue bounce from the jets.
const vs=`
  varying vec3 vN,v;
  void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    vN=normalMatrix*normal; v=-eye.xyz;
    gl_Position=projectionMatrix*eye;
  }`
const fs=`
  varying vec3 vN,v;
  uniform vec3 base;
  uniform float gloss;
  float sat(float a){return clamp(a,0.,1.);}
  void main(){
    vec3 n=normalize(vN);
    vec3 toEye=normalize(v);
    vec3 r=reflect(-toEye,n);
    float fres=pow(1.-sat(dot(n,toEye)),3.);
    float key=sat(dot(n,normalize(vec3(-.65,1.,.59))));
    float back=sat(dot(n,normalize(vec3(.74,.65,-.38))));
    float light=.45+.49*key+.16*n.y;
    vec3 fill=vec3(.81,.88,1.)*light+vec3(.34,.14,.1)*sat(-n.x)+vec3(.61,.32,.24)*back;
    vec3 c=base*fill+vec3(.0,.48,.69)*pow(sat(-n.y),3.)*(.45+.55*base);
    c+=vec3(.71,.89,1.)*gloss*.7*smoothstep(.48,.98,r.y);
    c+=vec3(1.,.92,.83)*pow(sat(dot(r,normalize(vec3(-.47,1.,.0)))),31.)*.58;
    c+=vec3(1.,.9,.68)*smoothstep(.87,.97,dot(r,normalize(vec3(.72,.36,-.74))))*(gloss+.3);
    c+=vec3(.16,.32,.44)*gloss*smoothstep(.22,.29,-r.y);
    c+=vec3(.63,.88,.98)*pow(sat(dot(r,normalize(vec3(-.34,-.53,-.67)))),9.)*.48;
    c+=fres*mix(vec3(.32,.72,.8),vec3(1.,.75,.52),sat(n.y+.26));
    gl_FragColor=vec4(gloss<0.?base:c,1.);
  }`
function paint(hex,gloss=.18){
  const base=new T.Color(hex).convertLinearToSRGB()
  return new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{base:{value:base},gloss:{value:gloss}}})
}
export function halo(size,color,alpha=1,stretch=1){
  if(!halo.map){
    const cvs=document.createElement('canvas');cvs.width=cvs.height=128
    const ctx=cvs.getContext('2d')
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    for(let [r,k] of [[0,1],[.12,.89],[.25,.48],[.46,.20],[.74,.046],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+k+')')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
    halo.map=new T.CanvasTexture(cvs)
  }
  const spr=new T.Sprite(new T.SpriteMaterial({map:halo.map,blending:T.AdditiveBlending,transparent:true,color,opacity:alpha,depthWrite:false}))
  spr.scale.set(size,size*stretch,1)
  return spr
}

export function createPilot(scene){
  const main=new T.Group()
  scene.add(main)
  const cream=paint('#fff9e8'),shell=paint('#fffefe',.26),dark=paint('#172137',.32),rubber=paint('#12132a',.065)
  const metal=paint('#455266',.54),blue=paint('#075e80',.8),orange=paint('#ff6909',.19),yellow=paint('#ffae21',.2)
  const led=paint('#7cffff',-1),white=paint('#efffff',-1)
  const ball=new T.SphereGeometry(1,28,18)
  const unit=new T.CylinderGeometry(1,1,1,22)
  function add(part,group,x,y,z){
    group.add(part);part.position.set(x,y,z);return part
  }
  const group=(par,x,y,z)=>add(new T.Group(),par,x,y,z)
  function piece(geo,m,par,x,y,z,w=1,h=1,d=1){
    const o=add(new T.Mesh(geo,m),par,x,y,z);o.scale.set(w,h,d);return o
  }
  const smallBall=new T.SphereGeometry(1,14,10)
  const sphere=(par,m,...s)=>piece(s[3]>.21?ball:smallBall,m,par,...s)
  const box=(par,m,x,y,z,w,h,d,r)=>piece(new RoundedBoxGeometry(w,h,d,1,r),m,par,x,y,z)
  function ring(par,m,x,y,z,rad,length,axis='y',bottom=1){
    const o=piece(bottom===1?unit:new T.CylinderGeometry(1,bottom,1,36),m,par,x,y,z,rad,length,rad)
    if(axis==='x')o.rotation.z=Math.PI*.5
    if(axis==='z')o.rotation.x=Math.PI*.5
    return o
  }
  const head=group(main,0,.305,-.116)
  sphere(head,dark,0,0,-.045,.324,.29,.329)
  sphere(head,shell,0,.018,.031,.316,.290,.305)
  // Equatorial seal, ceramic panels, vivid rescue stripe over the crown
  sphere(head,rubber,0,-.002,-.066,.329,.297,.266)
  sphere(head,blue,0,-.002,-.089,.32,.291,.29)
  const stripe=piece(new T.SphereGeometry(1,48,7,0,Math.PI*2,1.427,.288),orange,head,0,.018,.031,.292,.318,.307)
  stripe.rotation.z=Math.PI/2
  // identification plate on the helmet
  box(head,dark,0,.016,.316,.244,.118,.051,.024)
  box(head,metal,0,.016,.337,.213,.082,.012,.006)
  box(head,rubber,0,.017,.345,.194,.066,.011,.005)
  box(head,led,0,.016,.352,.154,.026,.009,.004)
  add(halo(.31,0x23ecff,.46,.41),head,0,.015,.365)
  for (let side of [-1,1]){
    const ear=group(head,.297*side,-.013,-.002)
    ring(ear,dark,0,0,0,.134,.065,'x')
    ring(ear,orange,.033*side,0,0,.116,.059,'x')
    ring(ear,shell,.066*side,0,0,.084,.016,'x')
    box(ear,dark,.025*side,0,.109,.057,.075,.02,.01)
    box(ear,led,.025*side,.001,.12,.028,.046,.011,.005)
    for(let j=0;j<3;j++)box(head,metal,side*(.161+.02*j),-.075,.272-.014*j,.011,.042,.019,.005).rotation.y=side*.61
  }
  const antenna=group(head,.244,.154,-.004)
  antenna.rotation.z=-.235
  ring(antenna,dark,0,.096,0,.011,.19)
  ring(antenna,orange,0,.048,0,.024,.097)
  ring(antenna,dark,0,.18,0,.021,.03)
  sphere(antenna,led,0,.221,0,.034,.034,.034)
  add(halo(.26,0x23ecff,.9),antenna,0,.22,.03)
  ring(main,rubber,0,.066,-.067,.213,.092)
  ring(main,orange,0,.086,-.067,.217,.04)
  sphere(main,dark,0,-.133,0,.212,.232,.187)
  box(main,cream,0,-.065,-.048,.434,.235,.34,.092)
  box(main,dark,0,-.228,.009,.361,.117,.305,.051)
  // Central avionics block
  const pack=group(main,0,-.072,.178)
  box(pack,rubber,0,0,0,.354,.328,.204,.071)
  box(pack,orange,0,0,.057,.352,.319,.155,.064)
  box(pack,cream,0,0,.113,.301,.291,.098,.042)
  box(pack,metal,0,-.002,.159,.237,.217,.046,.046)
  ring(pack,dark,0,.006,.19,.099,.033,'z')
  ring(pack,led,0,.006,.208,.076,.011,'z')
  ring(pack,rubber,0,.006,.217,.057,.012,'z')
  ring(pack,led,0,.006,.226,.034,.009,'z')
  add(halo(.27,0x09adff,.72),pack,0,.006,.23)
  const limbs=[]
  for(let k of [-1,1]){
    const arm=group(main,k*.216,-.04,-.056)
    arm.rotation.z=k*1.04
    sphere(arm,dark,0,-.055,0,.097,.16,.098)
    sphere(arm,shell,0,-.045,0,.104,.114,.106)
    ring(arm,orange,0,-.068,0,.103,.066)
    ring(arm,dark,0,-.145,0,.076,.056)
    const elbow=group(arm,0,-.145,0)
    elbow.rotation.x=.35
    sphere(elbow,cream,0,-.053,0,.079,.109,.077)
    ring(elbow,orange,0,-.103,0,.077,.051)
    ring(elbow,dark,0,-.14,0,.074,.034)
    sphere(elbow,dark,0,-.192,0,.071,.087,.066)
    sphere(elbow,rubber,-k*.055,-.185,-.046,.032,.054,.033)
    const leg=group(main,k*.102,-.227,.012)
    leg.rotation.z=k*.31
    sphere(leg,rubber,0,-.065,0,.092,.124,.103)
    ring(leg,cream,0,-.114,0,.095,.108)
    ring(leg,orange,0,-.156,0,.098,.056)
    const knee=group(leg,0,-.18,0)
    knee.rotation.x=-.38
    sphere(knee,dark,0,-.047,0,.094,.122,.098)
    box(knee,cream,0,-.105,-.009,.194,.166,.218,.061)
    box(knee,orange,0,-.137,-.019,.199,.106,.243,.039)
    box(knee,dark,0,-.187,-.022,.205,.066,.248,.03)
    box(knee,rubber,0,-.216,-.021,.161,.023,.186,.011)
    for(let j=-1;j<=1;j++) box(knee,metal,0,-.23,j*.046-.02,.127,.012,.022,.004)
    const jet=group(main,.226*k,-.093,.154)
    jet.rotation.z=.34*k
    jet.rotation.x=-.15
    ring(jet,dark,0,0,0,.097,.274)
    sphere(jet,orange,0,.137,0,.087,.081,.087)
    ring(jet,shell,0,.048,0,.098,.175)
    ring(jet,orange,0,-.001,0,.1,.047)
    ring(jet,metal,0,-.092,0,.087,.08,'y',1.13)
    ring(jet,led,0,-.087,0,.094,.019)
    ring(jet,rubber,0,-.138,0,.101,.036)
    ring(jet,white,0,-.16,0,.08,.016)
    const flame=group(jet,0,-.16,0)
    const glow=add(halo(.53,0x00daff,.84,1.25),flame,0,-.054,.044)
    add(halo(.27,0x18edff,1.0,2.25),flame,0,-.12,.015)
    const plume=piece(new T.PlaneGeometry(.38,.72),new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 tex; void main(){float t=tex.y;
        float dx=abs(tex.x-.5)*2.; float k=exp(-dx*dx/(.002+t*.19))*pow(t,1.3);
        gl_FragColor=vec4(mix(vec3(.0,.46,1.),vec3(.92,1.,1.),smoothstep(.23,.76,k)),k*1.16);
      }`}),flame,0,-.36,0)
    limbs.push({k,leg,arm,glow,flame})
  }
  let bank=0,thrust=0
  return function update(p,camera,t,scale,side,speed,dt){
    bank+=(side-bank)*(1-Math.exp(-6*dt))
    thrust+=(speed-thrust)*(1-Math.exp(-5*dt))
    main.scale.setScalar(scale)
    main.position.copy(p).addScaledVector(V(0,1,0).applyQuaternion(camera.quaternion),scale*Math.sin(t*2.4)*.031)
    main.quaternion.copy(camera.quaternion)
    main.rotateZ(-bank*.285+.028*Math.sin(t*1.5))
    main.rotateX(-.29-.41*thrust)
    main.rotateY(-bank*.25)
    head.rotation.x=.27+thrust*.23
    head.rotation.y=-bank*.33+Math.sin(t*1.33)*.044
    for(let {k,leg,arm,glow,flame} of limbs){
      leg.rotation.x=-.3-k*(.26*Math.sin(3.86*t)+.11)
      arm.rotation.z=k*(1+.086*Math.cos(t*2.4)+.285*thrust)
      arm.rotation.x=-.05+k*.125*Math.sin(t*2.6)
      flame.scale.y=1.23+.085*Math.sin(27*t+k)+thrust*.79
      glow.material.opacity=.76+.136*Math.sin(37*t+k)
    }
  }
}

import * as T from 'three'
import {V,loadField,sdf} from './field.js'
import tissueMap from '../art/tissue.jpg'
import tissueShader from './tissue.glsl'
const vs=`
attribute vec3 light;
attribute float reach;
varying float lightReach;
varying vec3 vPos,vNormal,lit;
void main(){
  lightReach=reach;
  lit=light;vPos=position;vNormal=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
export async function createWorld(scene,shared){
  const [g,texture]=await Promise.all([loadField(),new T.TextureLoader().loadAsync(tissueMap)])
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  const material=new T.ShaderMaterial({uniforms:{...shared,tissue:{value:texture}},vertexShader:vs,fragmentShader:tissueShader})
  scene.add(new T.Mesh(g,material))
  return g
}

import {halo} from './pilot.js'
let seed=143
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}

export function addLife(scene,mesh,shared){
  const {position:P0,normal:N0,light:L,reach}=mesh.attributes
  const roots=[],curl=[],length=[],light=[],parts=[],bits=[]
  const v=V(),n=V(),dir=V()
  for(let i=0;i<P0.count;i++){
    if(reach.getX(i)<.97)continue
    v.fromBufferAttribute(P0,i);n.fromBufferAttribute(N0,i)
    const {x,y,z}=v
    const l=L.getY(i),a=L.getX(i),c=L.getZ(i)
    if(rand()<.117){
      const size=(.021+rand()**3*.083)*(rand()>.96?1.83:1)
      parts.push(x+n.x*size*.32,y+n.y*size*.32,z+n.z*size*.32)
      bits.push(size,1.2+rand()*.5,rand()*6.28)
    }
    const vestibule=z>-9
    const patch=Math.sin(1.47*x-.47*z+.93*y)+Math.sin(2*y+.46*z)+Math.cos(z*1.19-x*.8)
    const down=y<.8&&n.y>-.1
    if(z> -61&&Math.abs(x)<14&&(vestibule? (patch>(down?-.35:.51)&&n.y>-.56):patch>1.33&&n.y>-.25)&&rand()<.41){
      const base=(vestibule?.77:.31)*(.6+.8*rand())*(down?1:.72)
      const number=vestibule?12:8
      for(let j=0;j<number;j++){
        const size=base*(.45+.73*rand())
        dir.set(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.57)
        dir.addScaledVector(n,-dir.dot(n)-.155).add(v)
        roots.push(dir.x,dir.y,dir.z)
        curl.push(n.x+(rand()-.5)*.6,n.y+(rand()-.5)*.58,n.z+(rand()-.5)*.64)
        length.push(size,.006+rand()*.012,rand()*6.28)
        light.push(a,l,c)
      }
    }
  }
  // Tapered, flexible ribbons in small tufts on the lining.
  const g=new T.InstancedBufferGeometry()
  const vert=[],idx=[]
  for(let i=0;i<=5;i++){
    vert.push(-1,i/5,0,1,i/5,0)
    const j=i*2
    if(i<5)idx.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(vert,3));g.setIndex(idx)
  for(const [name,arr] of Object.entries({root:roots,axis:curl,shape:length,light})){
    g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(arr),3))
  }
  const hairs=new T.Mesh(g,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:shared,vertexShader:`
      attribute vec3 root,axis,shape,light;
      uniform float time;
      varying vec3 color;
      void main(){
        float t=position.y;
        float d=length(cameraPosition-root);
        if(d>21.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 f=normalize(axis);
        vec3 side=normalize(cross(f,cameraPosition-root));
        float wiggle=sin(time*1.45+shape.z*.43+root.y*.92+root.z*1.14);
        vec3 p=root+f*shape.x*t+vec3(.2*wiggle,.21*sin(shape.z)+.33,-.52-.23*wiggle)*shape.x*t*t;
        p+=side*position.x*shape.y*(1.-.94*t*t);
        float l=light.y+.8/(1.+.12*d*d);
        vec3 base=vec3(.32,.051,.087)+l*vec3(.56,.128,.115);
        vec3 end=vec3(.72,.276,.225)+vec3(1.,.61,.43)*l*1.1+light.z*vec3(.26,.42,.65);
        color=mix(base,end,smoothstep(.04,1.,t)*(.68+.27*cos(shape.z)))+vec3(.26,.18,.16)*(1.-abs(position.x*.6-.39))*t;
        color=mix(color,vec3(.44,.167,.239),smoothstep(8.,24.,d));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}'
  }))
  hairs.frustumCulled=false;scene.add(hairs)
  // Suspended motes and bubbles, anchored beads of moisture
  for(let i=0;i<8000;i++){
    const x=(rand()-.5)*27,y=rand()*22-6,d=rand()*78-6
    if(sdf(x,y,-d)<.4)continue
    parts.push(x,y,-d)
    bits.push(.012+rand()**4*.046,rand(),rand()*6.28)
  }
  for(let i=0;i<4600;i++){
    const x=(rand()-.5)*69,y=rand()*57-12,d=rand()*78
    if(sdf(x,y,-d)<.6)continue
    parts.push(x,y,-d)
    bits.push(.017+rand()**5*.058,rand(),rand()*6.28)
  }
  const dust=new T.BufferGeometry()
  dust.setAttribute('position',new T.Float32BufferAttribute(parts,3))
  dust.setAttribute('prop',new T.Float32BufferAttribute(bits,3))
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:shared,
    vertexShader:`
      attribute vec3 prop;
      varying float type,alpha;
      uniform float time;
      uniform float height;
      void main(){
        vec3 p=position;
        type=prop.y;
        float phase=time*.54+prop.z;
        if(type<1.)p+=vec3(.18*cos(phase*.9),.3*sin(phase),.54*cos(phase*.74));
        vec4 mv=viewMatrix*vec4(p,1.);
        float dist=-mv.z;
        float size=prop.x*height/max(.3,dist);
        gl_PointSize=clamp(size*(type<.79?6.:2.1),1.,170.);
        gl_Position=projectionMatrix*mv;
        alpha=smoothstep(.42,1.62,dist)*(1.-smoothstep(14.,26.,dist))*smoothstep(.1,1.15,size);
        if(type<1.)alpha*=.64+.34*sin(phase*3.+prop.z);
      }`,fragmentShader:`
      varying float type,alpha;
      void main(){
        vec2 c=2.*gl_PointCoord-1.;
        float r=length(c);
        if(r>1.)discard;
        if(type>.79){
          float rim=pow(r,5.)*.34;
          float spot=exp(-44.*dot(c+vec2(.32,.46),c+vec2(.32,.46)));
          float shine=pow(max(dot(c,vec2(.52,.84)),0.),6.);
          float ring=exp(-30.*abs(r-.86));
          vec3 col=mix(vec3(.57,.88,1.),vec3(1.,.7,.61),smoothstep(.92,1.5,type));
          gl_FragColor=vec4(col,(rim+.93*spot+.51*shine+.11*ring+.028)*alpha*.72*(1.-smoothstep(.89,1.,r)));
        }else{
          vec3 col=mix(vec3(.26,.86,1.),vec3(1.,.69,.32),step(.24,type));
          col+=vec3(.29,.31,.34)*exp(-16.*r*r);
          float strength=.95*exp(-44.*r*r)+.28*exp(-4.*r*r);
          gl_FragColor=vec4(col,alpha*strength);
        }
      }`
  })
  scene.add(new T.Points(dust,mat))
  for(let s of [-1,1]){
    for(let [x,y,d,size,tint,power] of [
      [4.1,5.8,21,10,0x55dfff,.31],[5.5,6,23,5,0x9fffff,.3],[8.2,12.1,16,6,0xff8f52,.2],
      [5,19,33,8,0xffab83,.22],[3.65,2.35,53,10,0x8feaff,.31],[25,-3,36,13,0x61caff,.22],
      [10,36,17,10,0xffc084,.22],[6,22,65,9,0xb1eaff,.23],[7,3.4,12,7,0xff793e,.175]
    ]){
      const spr=halo(size,tint,power)
      spr.position.set(s*x,y,-d);scene.add(spr)
    }
  }
}

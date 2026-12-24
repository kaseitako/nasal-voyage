import * as T from 'three'
import model from '../art/model.gz'
export const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const P = (x,y,d)=>V(x,y,-d)
export const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(x,b))
export const mix = (a,b,x)=>a+(b-a)*x
let grid

// Positive on the playable side of the two sloping nostrils and the throat.
// The horizontal throat limit only applies behind the nasal passages.
export function exitClearance(y,z){
  return Math.min(5.85+.6*y-.8*z,11.5+y+Math.max(0,z+54))
}

export async function loadField() {
  const bytes = Uint8Array.from(atob(model),c=>c.charCodeAt(0))
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const [n,t] = new Uint32Array(buf,0,2)
  const pos = Float32Array.from(new Int16Array(buf,8,3*n),v=>v/350)
  const nor = new Int8Array(buf,8+6*n,3*n)
  const light = new Uint8Array(buf,8+9*n,3*n)
  const tri = new Uint16Array(buf,8+12*n,3*t)
  grid = new Int8Array(buf,8+12*n+6*t)
  const reach=new Float32Array(n)
  for(let i=2;i<pos.length;i+=3){
    pos[i]*=-1;nor[i]*=-1
    const gap=exitClearance(pos[i-1],pos[i])
    // Allow a longer falloff down the throat than in the shorter nares.
    reach[(i-2)/3]=1+(gap-.6)/(pos[i]<-54?9:5.25)
  }
  for(let i=0;i<tri.length;i+=3){const tmp=tri[i];tri[i]=tri[i+1];tri[i+1]=tmp}
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position',new T.BufferAttribute(pos,3))
  mesh.setAttribute('normal',new T.BufferAttribute(nor,3,true))
  mesh.setAttribute('light',new T.BufferAttribute(light,3,true))
  mesh.setAttribute('reach',new T.BufferAttribute(reach,1))
  mesh.setIndex(new T.BufferAttribute(tri,1))
  return mesh
}

const A=139*181,B=181
export function sdf(x,y,z) {
  const limit=exitClearance(y,z)
  x=(x+37)*2;y=(y+21)*2;z=(11-z)*2
  if(x<0||y<0||z<0||x>=148||y>=138||z>=180)return -1
  const i=(x|0)*A+(y|0)*B+(z|0)
  x%=1;y%=1;z%=1
  const wall=mix(mix(mix(grid[i],grid[i+1],z),mix(grid[i+B],grid[i+B+1],z),y),
    mix(mix(grid[i+A],grid[i+A+1],z),mix(grid[i+A+B],grid[i+A+B+1],z),y),x)/32
  return Math.min(wall,limit)
}
export function room(p){return sdf(p.x,p.y,p.z)}
export function free(a,b,r=.1) {
  const n=Math.ceil(a.distanceTo(b)*3)
  for(let i=0;i<=n;i++){
    const k=n?i/n:0
    if(sdf(mix(a.x,b.x,k),mix(a.y,b.y,k),mix(a.z,b.z,k))<r)return false
  }
  return true
}
export function pushOut(p,vel,rad=.68) {
  for(let i=0;i<4;i++){
    const {x,y,z}=p,d=room(p)
    if(d>=rad)break
    const n=V(sdf(x+.18,y,z)-sdf(x-.18,y,z), sdf(x,y+.18,z)-sdf(x,y-.18,z), sdf(x,y,z+.18)-sdf(x,y,z-.18)).normalize()
    p.addScaledVector(n,rad-d+.001)
    if(vel.dot(n)<0)vel.addScaledVector(n,-vel.dot(n))
  }
}

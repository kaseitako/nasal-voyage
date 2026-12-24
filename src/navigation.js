import {V,room,free} from './field.js'

// Integer lattice over the same air volume used by manual flight. Using only
// the six axial edges keeps the route from cutting across a thin partition.
const W=75, H=70, D=91, S=W*H, N=S*D
const indices=[1,-1,W,-W,S,-S]
const pack=(x,y,z)=>(x+37)+(y+21)*W+(11-z)*S
const unpack=i=>V(i%W-37,Math.floor(i/W)%H-21,11-Math.floor(i/S))
let clearance
function nearest(p){
  const at=p.clone().round()
  let best=-1,cost=Infinity
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
    const idx=pack(at.x+i,at.y+j,at.z+k)
    if(clearance[idx]<.82)continue
    const v=unpack(idx),score=v.distanceToSquared(p)-.38*clearance[idx]
    if(score<cost&&free(v,p,.56)){cost=score;best=idx}
  }
  return best
}
function push(heap,item){
  let i=heap.length
  while(i>0){
    const j=(i-1)>>1
    if(heap[j][0]<=item[0])break
    heap[i]=heap[j];i=j
  }
  heap[i]=item
}
function pop(heap){
  const first=heap[0],last=heap.pop()
  if(!heap.length)return first
  let i=0
  while(2*i+1<heap.length){
    let j=i*2+1
    if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++
    if(last[0]<=heap[j][0])break
    heap[i]=heap[j];i=j
  }
  heap[i]=last
  return first
}
export function plan(start,end){
  if(!clearance)clearance=Float32Array.from({length:N},(_,i)=>room(unpack(i)))
  const a=nearest(start),b=nearest(end)
  if(a<0||b<0)return []
  const cost=new Float32Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1)
  const todo=[[0,a]]
  cost[a]=0
  while(todo.length){
    const [,i]=pop(todo)
    if(i===b)break
    for(let step of indices){
      const j=i+step, r=clearance[j]
      if(r<.8)continue
      const price=cost[i]+1+2.9/(r*r)
      if(price>=cost[j]-.00001)continue
      prev[j]=i;cost[j]=price
      const h=unpack(j).distanceTo(end)
      push(todo,[price+1.1*h,j])
    }
  }
  if(!Number.isFinite(cost[b]))return []
  const raw=[end.clone()]
  for(let i=b;i!==-1;i=prev[i])raw.push(unpack(i))
  raw.push(start.clone())
  const points=[]
  for(let i=raw.length-1;i>=0;){
    points.push(raw[i])
    if(!i)break
    let next=i-1
    const r=Math.min(room(raw[i])-.035,1.39)
    for(let j=0;j<i-1;j++){
      if(free(raw[i],raw[j],Math.min(r,room(raw[j])-.03))){next=j;break}
    }
    i=next
  }
  // round each corner inside its local clearance
  const smooth=[]
  for(let i=1;i<points.length-1;i++){
    const p=points[i],a=points[i-1],b=points[i+1]
    const s=Math.min((room(p)-.62)*1.42,1.72)
    const u=p.clone().lerp(a,Math.min(.43,s/p.distanceTo(a)))
    const v=p.clone().lerp(b,Math.min(.43,s/p.distanceTo(b)))
    for(let t=0;t<=1;t+=.25)smooth.push(u.clone().lerp(p,t).lerp(p.clone().lerp(v,t),t))
  }
  smooth.push(end.clone())
  return smooth
}

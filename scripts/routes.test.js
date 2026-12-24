import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster} from 'three'
import {exitClearance,free,loadField,pushOut,room,P,V} from '../src/field.js'
import {places,region,target} from '../src/atlas.js'
import {plan} from '../src/navigation.js'

const walls=new Mesh(await loadField(),new MeshBasicMaterial({side:DoubleSide}))
const points=places.flatMap(({id})=>(id==='throat'?[-1]:[-1,1]).map(s=>[id,s,target(id,s)]))
let count=0
for(const [a,side,p] of points){
  assert(room(p)>.72, a+' has insufficient clearance')
  if(['throat','cheek','brow','deep','cells'].includes(a))assert.equal(region(p),a)
  for(const [b,other,q] of points){
    if(p===q)continue
    let v=p, crossed=false
    const path=plan(p,q)
    assert(path.length,'Missing route '+a+' -> '+b)
    for(const w of path){
      assert(free(v,w,.6),'Clearance '+a+' -> '+b+' '+side+' / '+other)
      if(v.x*w.x<=0&&Math.abs(v.x-w.x)>1e-7){
        const hit=v.clone().lerp(w,v.x/(v.x-w.x))
        assert(-hit.z>56,'Route penetrates septum')
        crossed=true
      }
      v=w
    }
    if(side!==other&&p.x*q.x<0)assert(crossed)
    assert(v.distanceTo(q)<.01)
    count++
  }
}
assert(!free(P(-4,3,12),P(4,3,12)))
assert(free(P(-4,3,66),P(4,3,66)))

// Each exit must be open to a sightline but closed to flight in the same direction.
for(const [from,out] of [
  [P(-6.55,0,0),V(0,-.6,.8)],
  [P(6.55,0,0),V(0,-.6,.8)],
  [P(0,0,69.4),V(0,-1,0)]
]){
  assert.equal(new Raycaster(from,out,0,24).intersectObject(walls).length,0)
  const p=from.clone(),vel=V()
  for(let i=0;i<240;i++){
    vel.copy(out).multiplyScalar(6)
    p.addScaledVector(vel,1/60)
    pushOut(p,vel)
    assert(exitClearance(p.y,p.z)>.67)
  }
  assert(Math.abs(exitClearance(p.y,p.z)-.68)<.01)
  assert(vel.length()<.01)
  assert(!free(p,p.clone().addScaledVector(out,1)))
  assert(free(p,from,.6))
  assert(plan(p,target('entry',p.x>0?1:-1)).length)
}
console.log('Verified '+count+' routes, partition, nasopharynx and three open flight boundaries.')

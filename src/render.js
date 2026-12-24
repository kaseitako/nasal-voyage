import * as T from 'three'
import {V} from './field.js'

// On machines without hardware acceleration, draw the terrain to an
// independent target. Keep the explorer and text crisp as the camera moves.
export function softwareCompositor(renderer,scene,hero,camera,uniforms){
  const backdrop=new T.Scene()
  const flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const full=new T.WebGLRenderTarget(1,1)
  const moving=new T.WebGLRenderTarget(1,1)
  const display=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{bg:{value:full.texture}},
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D bg; varying vec2 v; void main(){gl_FragColor=texture2D(bg,v);}'
  }))
  display.frustumCulled=false
  backdrop.add(display)
  const last=V(1000,0,0),angle=new T.Quaternion()
  let width=0,height=0,redraw=false
  const reduce=visibleGeometry(scene,camera)
  return ()=>{
    const w=renderer.domElement.width,h=renderer.domElement.height
    const resized=w!==width||h!==height
    const active=uniforms.scan.value>0||last.distanceToSquared(camera.position)>.000025||angle.angleTo(camera.quaternion)>.001
    if(resized||active||redraw){
      const quick=active&&!resized
      width=w;height=h
      const scale=quick?Math.min(1,Math.sqrt(172800/(w*h))):1
      const buffer=quick?moving:full
      buffer.setSize(Math.round(w*scale),Math.round(h*scale))
      uniforms.height.value=buffer.height
      reduce(quick)
      renderer.setRenderTarget(buffer)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      display.material.uniforms.bg.value=buffer.texture
      last.copy(camera.position);angle.copy(camera.quaternion)
      redraw=quick
    }
    renderer.render(backdrop,flatCam)
    renderer.autoClear=false
    renderer.render(hero,camera)
    renderer.autoClear=true
  }
}

// Bin the high-resolution cast and lining into spatial blocks. Submit only
// blocks intersecting the camera frustum, front to back to limit overdraw.
function visibleGeometry(scene,camera){
  const [wall,hair,dust]=scene.children
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  const chunks=(array,stride,index,step,margin)=>{
    const list=new Map()
    for(let k=0;k<index.length;k+=step){
      const i=index[k]*stride
      const x=Math.floor(array[i]/6),y=Math.floor(array[i+1]/6),z=Math.floor(array[i+2]/6)
      const id=10000*x+100*y+z
      if(!list.has(id))list.set(id,{sphere:new T.Sphere(V(6*x+3,6*y+3,6*z+3),5.2+margin),idx:[]})
      const blk=list.get(id)
      for(let a=0;a<step;a++)blk.idx.push(index[k+a])
    }
    return [...list.values()].map(b=>({...b,idx:Uint16Array.from(b.idx)}))
  }
  const g=wall.geometry
  const terrain=chunks(g.attributes.position.array,3,g.index.array,3,2.5)
  const target=new T.BufferAttribute(new Uint16Array(g.index.count),1).setUsage(T.DynamicDrawUsage)
  g.setIndex(target)
  const h=hair.geometry,attrs=['root','axis','shape','light']
  const arrays=attrs.map(k=>h.attributes[k].array.slice())
  const tufts=chunks(arrays[0],3,Uint16Array.from({length:arrays[0].length/3},(_,i)=>i),1,2)
  const filter=(list,maxDist)=>{
    const visible=[]
    for(const b of list){
      b.d=b.sphere.center.distanceTo(camera.position)
      if(b.d<maxDist&&frustum.intersectsSphere(b.sphere))visible.push(b)
    }
    return visible.sort((a,b)=>a.d-b.d)
  }
  return quick=>{
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let n=0
    for(const b of filter(terrain,Infinity)){
      target.array.set(b.idx,n);n+=b.idx.length
    }
    g.setDrawRange(0,n);target.clearUpdateRanges();target.addUpdateRange(0,n);target.needsUpdate=true
    const visible=filter(tufts,quick?14:21)
    const c=camera.position
    for(let j=0;j<arrays.length;j++){
      const a=h.attributes[attrs[j]],source=arrays[j]
      n=0
      for(const b of visible){
        for(let l=0;l<b.idx.length;l+=quick?3:1){
          const t=b.idx[l]*3,r=arrays[0]
          if((r[t]-c.x)**2+(r[t+1]-c.y)**2+(r[t+2]-c.z)**2> (quick?102:289))continue
          a.array[n++]=source[t];a.array[n++]=source[t+1];a.array[n++]=source[t+2]
        }
      }
      a.clearUpdateRanges();a.addUpdateRange(0,n);a.needsUpdate=true
    }
    h.instanceCount=n/3
    dust.geometry.setDrawRange(0,quick?7800:Infinity)
  }
}

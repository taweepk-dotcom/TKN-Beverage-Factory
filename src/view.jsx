import * as T from 'three'
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { makeFactory } from './model.js'
import { inspections } from './production.js'
import { spaces, levels, meetingRoom } from './departments.js'
import { roadNorth, roadOutline } from './road.js'
import { estateOutline, plantLot, plantViews, mixingDrainViews, valveViews } from './estate.js'
import plantURL from './wastewater.bin?url&inline'
import sprayURL from './spray.bin?url&inline'
import drainURL from './drain.bin?url&inline'
import { lightAt } from './lighting.js'
import cipURL from './cip.bin?url&inline'
import mixerURL from './mixer.bin?url&inline'
import productionURL from './production.bin?url&inline'
import receptionURL from './reception.bin?url&inline'
import scadaURL from '../TKN-SCADA-Control-Room.png?inline'

const V = (x,y,z)=>new T.Vector3(x,y,z)
const smooth=t=>t*t*(3-2*t)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function createStudio(){
  const scene=new T.Group()
  const key=new T.DirectionalLight(0xfff2dc,2.16)
  key.position.set(-23,47,33)
  scene.add(key.target)
  key.castShadow=true
  Object.assign(key.shadow.camera,{top:40,bottom:-39,left:-41,right:41,near:.5,far:195})
  key.shadow.mapSize.set(2048,2048)
  key.shadow.normalBias=.022
  key.shadow.bias=-.00023
  key.shadow.radius=3
  const fill=new T.DirectionalLight(0xe5f3ff,.94)
  fill.position.set(12,6,2)
  const sky=new T.HemisphereLight(0xffffff,0xd1d9f2,1.99)
  scene.add(key,fill,sky)
  const ground = new T.Mesh(new T.PlaneGeometry(260,260),new T.ShadowMaterial({opacity:.108,color:0x28344f}))
  ground.rotation.x=-Math.PI/2
  ground.position.y=-1.08
  ground.receiveShadow=true
  scene.add(ground)
  const contact=document.createElement('canvas')
  contact.width=1024; contact.height=768
  const ctx=contact.getContext('2d')
  ctx.fillStyle='#263958'
  for(const [blur,opacity] of [[48,.21],[19,.21],[6,.14]]){
    ctx.filter='blur('+blur+'px)'
    ctx.globalAlpha=opacity
    ctx.beginPath()
    ctx.roundRect(115,35,794,698,196)
    ctx.fill()
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(84,63),new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2;shadow.position.set(0,-1.047,1)
  scene.add(shadow)

  function illuminate({daylight,direct,amber,elevation,sunX,sunY,sunZ}){
    // At night keep a soft, cool key so the cutaway still has depth.
    const moon=Math.max(0,1-daylight*1.7)
    key.position.set(sunX,sunY+moon,sunZ).normalize().multiplyScalar(100).add(key.target.position)
    key.intensity=direct*(1.73+.29*elevation)+.54*moon
    key.color.set(0xfff3df).lerp(new T.Color(sunX>0?0xffc080:0xff9754),amber).lerp(new T.Color(0x91afff),moon)
    sky.intensity=.62+1.29*daylight
    sky.color.set(0x799cda).lerp(new T.Color(0xffffff),daylight)
    sky.groundColor.set(0x526799).lerp(new T.Color(0xd1d9f2),daylight)
    fill.position.set(-sunX*15,7,3)
    fill.color.set(0x809dfa).lerp(new T.Color(0xe5f3ff),daylight)
    fill.intensity=.27+.64*daylight
    ground.material.opacity=.055+.055*direct
  }
  function surroundings(enabled,isolated=false){
    const center=isolated?V(plantLot.x-2.55,0,plantLot.z):V()
    key.position.sub(key.target.position).add(center)
    key.target.position.copy(center)
    key.shadow.camera.zoom=isolated?2.65:enabled ? .49 : 1
    key.shadow.camera.updateProjectionMatrix()
    ground.position.y=isolated?-1.119:enabled?-1.37:-1.08
    shadow.position.set(enabled?5:0,enabled?-1.36:-1.047,1)
    shadow.scale.set(enabled?1.72:1,enabled?1.91:1,1)
  }
  return {scene,shadow,ground,illuminate,surroundings}
}

function DigitalTwin({start}){
  const {gl,camera,invalidate}=useThree()
  const factory=useMemo(()=>{
    const bytes=url=>Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
    const scadaPhoto=new T.TextureLoader().load(scadaURL,()=>invalidate())
    scadaPhoto.colorSpace=T.SRGBColorSpace
    scadaPhoto.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy())
    return makeFactory(bytes(mixerURL),scadaPhoto,bytes(productionURL),bytes(receptionURL),bytes(cipURL),bytes(plantURL),bytes(drainURL),bytes(sprayURL))
  },[gl,invalidate])
  const studio=useMemo(createStudio,[])
  const frame=useRef(null)
  useLayoutEffect(()=>{
    const controller=start(factory,studio,gl,camera,invalidate)
    frame.current=controller.frame
    return ()=>controller.dispose()
  },[factory,studio,gl,camera,start,invalidate])
  useFrame((_,dt)=>frame.current?.(Math.min(dt,.1)))
  return <>
    <primitive object={studio.scene}/>
    <primitive object={factory.estate.group}/>
    <primitive object={factory.mixer.inspector}/>
    {factory.floors.map((floor,i)=><primitive key={i} object={floor}/>)}
  </>
}

export function viewport(stage,callbacks){
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,280)
  camera.manual=true
  const start=(...args)=>setup(stage,callbacks,...args)
  createRoot(stage).render(
    <Canvas flat frameloop="demand" shadows={{type:T.PCFShadowMap}} camera={camera} dpr={[1,2]}
      gl={{antialias:true,alpha:true,powerPreference:'high-performance'}}
      fallback={<div>{callbacks.error()}</div>}>
      <DigitalTwin start={start}/>
    </Canvas>
  )
}

function setup(stage,{onSelect,onInterior,onEquipment,onMove,onRotate,onMinute,onPlant,ready},factory,studio,renderer,camera,invalidate){
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const canvas=renderer.domElement
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=true
  controls.dampingFactor=.13
  controls.maxPolarAngle=Math.PI*.47
  controls.minPolarAngle=.0001
  controls.zoomSpeed=.85
  controls.panSpeed=1
  controls.rotateSpeed=.65
  controls.screenSpacePanning=true
  const overlay=stage.nextElementSibling
  let width,height,inset,flight,dirty=true,opts,playing=true,elapsed=0
  let plan=false,selected=-1,visible=0,stack=null
  let minutes=474,speed=2,jobs=[],lastLight=-1,tracking=null
  function simulate(){
    jobs=factory.animate(elapsed,opts?.logistics?minutes:null)
    if(opts?.logistics){
      // Update the shadows with the sun, without recalculating the static
      // shadow map on every frame of a slow flight.
      if(Math.floor(minutes)!==lastLight){
        lastLight=Math.floor(minutes)
        setTime(minutes)
        onMinute(lastLight)
      }
      dirty=true
    }
    invalidate()
  }
  function subject(){
    const active=jobs.filter(j=>j.active)
    const chosen=active.find(j=>j.code===tracking)
    if(chosen)return chosen
    tracking=null
    return active.find(j=>j.code==='FG'&&j.phase>=26)??active.find(j=>j.code!=='FG')??active[0]
  }
  function truckTarget(){
    const p=subject()?.pose
    if(!p)return V(0,1,-16)
    return V(p.x-1.55*Math.sin(p.trailer),1,p.z-1.55*Math.cos(p.trailer))
  }
  function floorPositions(top,exploded){
    const gap=width<550&&height>width*1.3?12:7.65
    const northShift=levels[0].z-levels[0].depth/2-roadNorth+1.7
    return levels.map((f,i)=>V(0,f.y+(exploded?i*gap:0),top&&i?-northShift-i*(exploded?14:10):0))
  }
  function moveFloors(positions,instant=false){
    stack={origins:factory.floors.map(g=>g.position.clone()),positions,start:performance.now(),duration:instant||reduced.matches?0:850}
  }
  function size(){
    width=overlay.clientWidth;height=stage.clientHeight
    const full=stage.clientWidth
    inset=full-width
    camera.left=-full/2;camera.right=full/2
    camera.top=height/2;camera.bottom=-height/2
    camera.setViewOffset(full,height,-inset/2,0,full,height)
    controls.minZoom=Math.min(width/180,height/170)
    controls.maxZoom=Math.max(170,width/3)
    camera.updateProjectionMatrix()
  }
  function fly(options,instant=false){
    const changed=!!opts?.logistics!==options.logistics
    opts={...options}
    if(changed){lastLight=-1;simulate()}
    if(width!==overlay.clientWidth||height!==stage.clientHeight)size()
    const {floor,id,top,exploded,lines,inspect,inside,estate}=opts
    const route=id===2&&mixingDrainViews[opts.equipment]
    const plant=route?opts.equipment:opts.plant
    selected=id;visible=floor;plan=top
    const d=spaces[id]
    const preset=inspections[id]?.find(([key])=>key===opts.equipment)
    const section=id===5?(preset?'reception':'hr'):id===1?'packing':opts.equipment==='spraySupply'?'spraySupply':preset?.[0].startsWith('cip')?preset[0]:preset?.[0]==='controlRoom'?'scada':preset?.[0]==='pumps'?'pumps':null
    const portrait=width<550&&height>width*1.23
    // In plan view the upper storeys spread north, clear of the ground floor.
    const positions=floorPositions(top&&!floor,exploded)
    const moved=factory.floors.some((group,i)=>!group.position.equals(positions[i]))
    factory.mixer.show(!!inspect,inside,opts.spraying)
    const surroundings=plant||(!d&&!lines&&!exploded&&(!floor||floor===1)&&(!top||floor===1))
    factory.estate.group.visible=surroundings
    factory.estate.plant.visible=plant!=='drainValve'
    factory.estate.focusValve(!!valveViews[plant])
    const isolated=plant==='overview'||plant==='inletMixer'
    for(const obj of factory.estate.group.children){
      if(obj!==factory.estate.plant&&obj!==factory.estate.bridge)obj.visible=!isolated
    }
    if(isolated)factory.estate.bridge.visible=false
    stage.style.background=isolated?'white':''
    studio.surroundings(surroundings,isolated)
    const cutaway=plant==='drainRoute'||plant==='drainPump'
    factory.floors.forEach((group,i)=>{group.visible=!isolated&&!inspect&&(!cutaway||i===0)&&(!floor||floor===i+1)})
    factory.focusProduction(plant==='drainPump'?'drainPump':section)
    studio.ground.visible=isolated||factory.floors[0].visible
    studio.shadow.visible=!isolated&&studio.ground.visible&&!section
    if(moved)moveFloors(positions,instant)
    else stack=null
    renderer.shadowMap.needsUpdate=true
    const azimuth=plan ? 0 : estate||opts.logistics ? .27 : inspect ? .52 : d ? (id===0 ? .083 : id===1 ? .415 : id===2 ? -.226 : .248)
      : floor===1 ? .39 : floor ? .257 : portrait ? .22 : .339
    // Look steeply over the north parapet so it doesn't hide the loading bay.
    const elevation=opts.logistics ? (opts.follow?1.535:1.495) : plan ? Math.PI/2-.0002 : estate ? .71 : inspect ? .235 : d ? (id===0 ? .953 : id===1 ? .414 : .599)
      : floor===1 ? .764 : floor ? .57 : portrait ? .62 : exploded ? .388 : .476
    const meeting=d===meetingRoom&&!plan
    const angle=new T.Spherical(126,Math.PI/2-(meeting?.737:elevation),meeting?.166:azimuth)
    if(opts.spraying&&!plan){angle.theta=.07;angle.phi=Math.PI/2-.055}
    if(preset&&!plan){angle.theta=preset[6];angle.phi=Math.PI/2-preset[7]}
    const [dx,dz,w,depth,h,yaw,pitch,minY]=route||valveViews[plant]||plantViews[plant]||[]
    if(plant&&!plan){angle.theta=yaw;angle.phi=Math.PI/2-pitch}
    const dir=V().setFromSpherical(angle)
    const basis=new T.Matrix4().lookAt(dir,V(0,0,0),V(0,1,0))
    const inverse=basis.clone().transpose()
    const bounds=new T.Box3()
    if(!plant&&!d && (!floor || floor===1)){
      for(const point of estate?estateOutline:roadOutline)bounds.expandByPoint(V(...point).applyMatrix4(inverse))
      if(surroundings&&!floor&&!estate&&!opts.logistics)bounds.expandByVector(V(8,6,0))
    }
    const aabb=plant?[{id:1,x:plantLot.x+dx,z:plantLot.z+dz,width:w,depth,height:h}]:preset?[{id:1,x:d.equipmentX+preset[1],z:d.z+preset[2],width:preset[3],depth:preset[4],height:preset[5]}]:
      opts.spraying?[{id:1,z:.15,width:2.35,depth:1.9,height:4.55}]:
      inspect?[{id:1,z:0,width:3.3,depth:3.3,height:4.85}]:
      d?[{...d,id:d.level,height:meeting?4.82:d.level===2?3.4:id===1?5.56:4.85}]:levels.filter(f=>!floor||f.id===floor)
    for(const f of aabb){
      const offset=positions[f.id-1]
      const x=f.x??0
      for(const a of [-1,1])for(const b of [-1,1])for(const y of [minY??(plant==='drainValve'?2.93:opts.spraying?2.52:inspect||preset?-.08:-.86),f.height]){
        bounds.expandByPoint(V(x+a*f.width/2,y,f.z+b*f.depth/2).add(offset).applyMatrix4(inverse))
      }
    }
    const dim=bounds.getSize(V())
    const mobile=innerWidth<=760
    const topSpace=(mobile?55:0)+(lines?151:0)+(d?18:9)
    const bottom=plant?64:(inspect||preset)&&!mobile?60:mobile?16:d?23:43
    const zoom=opts.logistics&&opts.follow?Math.min(width/24,height/19):
      Math.max(1,Math.min((width-(mobile?29:d?92:55))/dim.x,(height-bottom-topSpace-22)/dim.y))
    const target=bounds.getCenter(V())
    target.y+=(topSpace-bottom)/2/zoom
    target.applyMatrix4(basis)
    if(opts.logistics&&opts.follow)target.copy(truckTarget())
    const from=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    angle.theta+=Math.round((from.theta-angle.theta)/(2*Math.PI))*2*Math.PI
    flight={target,angle,zoom,from,start:performance.now(),origin:controls.target.clone(),z0:camera.zoom,
      duration:instant||reduced.matches?0:850}
    dirty=true
    if(!flight.duration)advance(performance.now())
    invalidate()
  }
  function advance(now){
    const progress=state=>state.duration?smooth(T.MathUtils.clamp((now-state.start)/state.duration,0,1)):1
    if(stack){
      const t=progress(stack)
      factory.floors.forEach((group,i)=>group.position.lerpVectors(stack.origins[i],stack.positions[i],t))
      if(t===1)stack=null
      renderer.shadowMap.needsUpdate=true
      dirty=true
    }
    if(!flight)return
    const f=flight,t=progress(f)
    const mix=(a,b)=>T.MathUtils.lerp(a,b,t)
    camera.zoom=mix(f.z0,f.zoom)
    camera.updateProjectionMatrix()
    controls.target.lerpVectors(f.origin,opts.logistics&&opts.follow?truckTarget():f.target,t)
    camera.position.setFromSpherical(new T.Spherical(f.angle.radius,mix(f.from.phi,f.angle.phi),mix(f.from.theta,f.angle.theta))).add(controls.target)
    if(t===1)flight=null
    dirty=true
  }
  function zoomBy(factor){
    flight=null
    camera.zoom=T.MathUtils.clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom)
    camera.updateProjectionMatrix();dirty=true;invalidate()
  }
  controls.addEventListener('start',()=>flight=null)
  controls.addEventListener('change',()=>{dirty=true;invalidate()})
  const ray=new T.Raycaster()
  const abort=new AbortController()
  const listen=(event,fn)=>canvas.addEventListener(event,fn,{signal:abort.signal})
  function point(e){
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
  }
  let start,dragged
  function roomAtPointer(){
    for(const group of [...factory.floors].reverse()){
      if(!group.visible)continue
      const p=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-group.position.y-.88),V())
      if(!p)continue
      const f=levels[factory.floors.indexOf(group)]
      if(Math.abs(p.x)>f.width/2||Math.abs(p.z-f.z-group.position.z)>f.depth/2)continue
      return spaces.findIndex(d=>(selected!==1||d.id===1)&&d.level===f.id&&Math.abs(p.x-d.x)<d.width/2&&Math.abs(p.z-d.z-group.position.z)<d.depth/2)
    }
    return -1
  }
  listen('pointerdown',e=>{
    if(e.isPrimary){start=[e.clientX,e.clientY];dragged=false}
    else dragged=true
  })
  listen('pointermove',e=>{
    if(e.buttons){
      if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)dragged=true
      canvas.style.cursor='grabbing';return
    }
    point(e)
    const hover=roomAtPointer()
    canvas.style.cursor=hover<0?'grab':'pointer'
    onMove(null,hover)
  })
  listen('pointerleave',()=>onMove(null,-1))
  listen('pointerup',e=>{
    canvas.style.cursor='grab'
    if(!start||dragged||e.button!==0)return
    point(e)
    if(opts.id===2&&mixingDrainViews[opts.equipment]){
      const hit=ray.intersectObjects(factory.estate.bridge.children.filter(o=>o.visible),false)[0]
      if(hit)return onEquipment(['drainValve','valveOpen','valveClosed'].includes(hit.object.name)?'drainValve':'pipeRack')
      if(factory.estate.plant.visible&&ray.intersectObject(factory.estate.plant,true).length)return onEquipment('inlet')
      if(ray.intersectObjects(factory.pickables.filter(o=>o.visible&&o.userData.cip),false).length)return onEquipment('drainPump')
      return
    }
    if(!opts.plant&&factory.estate.group.visible&&ray.intersectObject(factory.estate.bridge,true).length)return onPlant('pipeRack')
    if(!opts.plant&&factory.estate.group.visible&&ray.intersectObject(factory.estate.plant,true).length)return onPlant()
    const hit=ray.intersectObjects(factory.pickables.filter(m=>m.visible&&m.parent.visible),false)[0]
    const id=hit?.object.userData.rooms[hit.instanceId]
    if(opts.id===2&&hit?.object.geometry.name.startsWith('TKN/spray'))return onEquipment('spraySupply')
    if(opts.id===2&&hit?.object.userData.cip)return onEquipment('cip')
    if(opts.id===5&&hit?.object.userData.reception){
      if(opts.equipment)return onInterior()
      return onEquipment('lobbyView')
    }
    if(opts.id===1&&id===1){
      const equipment=hit.object.geometry.userData.inspection||hit.object.material.userData.inspection
      if(equipment)return onEquipment(equipment)
    }
    if((opts.id===1&&id===1&&hit.point.y>.1)||(opts.id===2&&!opts.inspect&&hit?.object.userData.controlRoom?.[hit.instanceId])){
      onInterior()
      return
    }
    const target=id>=0?id:roomAtPointer()
    if(target>=0)onSelect(target)
  })
  function redraw(){
    camera.updateMatrixWorld()
    factory.tiltSigns(opts.logistics?Math.PI/2-controls.getPolarAngle():0)
    function project(x,y,z,level){
      const group=factory.floors[level-1]
      if(!group.visible)return null
      const p=V(x,y,z).add(group.position).project(camera)
      return [(1+p.x)*(width+inset)/2-inset,(1-p.y)*height/2]
    }
    if(opts.logistics){
      const markers=jobs.map(({active,pose:p})=>{
        if(opts.follow||!active||p.scale<=.35)return null
        const x=p.x-2.45*Math.sin(p.trailer)
        const point=project(x,2,p.z-2.45*Math.cos(p.trailer),1)
        // Keep badges below trucks passing the west sign, clear of its text.
        return [...point,x< -43]
      })
      onMove(markers)
      return
    }
    if(opts.plant){onMove([]);return}
    if(opts.estate){onMove([project(0,14,-10,1),project(plantLot.x,8,plantLot.z-4,1)]);return}
    const points=spaces.map(d=>{
      if(opts.inspect||opts.equipment||selected>=0&&d.id!==selected)return null
      if(d===meetingRoom&&opts.lines)return null
      if(d===meetingRoom&&selected===d.id)return project(d.x,4.68,d.z-3.95,2)
      // Keep the same cabinet anchor in factory, floor and department views.
      if(d.name==='hr')return project(d.equipmentX-4.04,2.20,d.z-3.39,d.level)
      if(plan)return project(d.x,0,d.z-d.depth*.18,d.level)
      if(visible===2)return project(d.x,3.65,d.z-2.69,d.level)
      if(selected===1)return project(d.x,5.54,d.z-4.8,d.level)
      if(selected>=0)return project(d.x,d.id===0?4.66:3.86,d.z-d.depth*.37,d.level)
      const y=d.id===0 ? (visible||opts.exploded ? 4.73 : 1.71)
        : d.id===2 ? 3.419 : d.id===1 ? 3.025 : d.level===2 ? 1.47 : 1.849
      const z=d.id===0&&!visible&&!opts.exploded ? 2.699 : d.level===2 ? .834 : -d.depth*.15
      return project(d.x,y,d.z+z,d.level)
    })
    points.push(project(0,3.799,-11.433,3))
    if(visible===3)for(const x of [-11.85,-5.845,-.559,3.688,7.936,12.236])points.push(project(x,3.91,-13.32,3))
    onMove(points)
  }
  size()
  const observer=new ResizeObserver(()=>{
    if(width===overlay.clientWidth&&height===stage.clientHeight)return
    size()
    if(opts)fly(opts,true)
  })
  observer.observe(overlay)
  function setTime(minutes){
    const lighting=lightAt(minutes)
    studio.illuminate(lighting)
    factory.setLights(lighting.lamps)
    renderer.shadowMap.needsUpdate=true
    invalidate()
  }
  factory.animate(0)
  ready({fly,zoomBy,setTime,rate(value){speed=value},track(code){tracking=code},seek(value){
    minutes=value
    tracking=null
    lastLight=-1
    simulate()
  },setPlantValve(tag,open){
    factory.estate.setPlantValve(tag,open)
    renderer.shadowMap.needsUpdate=true
    invalidate()
  },setDrainOpen(open){
    factory.estate.setDrainOpen(open)
    renderer.shadowMap.needsUpdate=true
    invalidate()
  },cutaway(inside){
    opts.inside=inside
    factory.mixer.show(true,inside)
    renderer.shadowMap.needsUpdate=true
    invalidate()
  },play(value){playing=value;invalidate()},translate(tr){factory.translate(tr);dirty=true;invalidate()}})
  let prev=0
  return {
    frame(dt){
      if(flight||stack)advance(performance.now())
      controls.update()
      if(plan&&!flight&&controls.getPolarAngle()>.01){
        plan=false;opts.top=false;onRotate()
        if(!visible&&!opts.lines&&!opts.exploded){
          factory.estate.group.visible=true
          studio.surroundings(true,opts.plant==='overview')
          renderer.shadowMap.needsUpdate=true
        }
        if(!visible)moveFloors(floorPositions(false,opts.exploded))
      }
      if(playing){
        elapsed+=dt
        if(elapsed-prev>=1/60){
          if(opts.logistics)minutes=(minutes+(elapsed-prev)*speed)%1440
          simulate()
          if(opts.inspect&&opts.inside)renderer.shadowMap.needsUpdate=true
          prev=elapsed
        }
      }
      if(!flight&&opts.logistics&&opts.follow){
        const shift=truckTarget().sub(controls.target)
        if(shift.lengthSq()>.00001){
          // Smooth the handoff between the outbound and inbound trucks.
          shift.multiplyScalar(1-Math.exp(-dt*9)).clampLength(0,dt*34)
          controls.target.add(shift)
          camera.position.add(shift)
          dirty=true
          invalidate()
        }
      }
      if(dirty)redraw()
      if(playing||flight||stack)invalidate()
      dirty=false
    },
    dispose(){observer.disconnect();abort.abort();controls.dispose()}
  }
}

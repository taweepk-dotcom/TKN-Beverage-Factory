import * as T from 'three'
import valveLayout from './plant-valves.json' with {type:'json'}
import motion from './plant-motion.json' with {type:'json'}
export const valveTags=Object.keys(valveLayout)
import {cityEnd, roadNorth, roadEast} from './road.js'
import {productionAssets} from './production.js'

// Local +Z faces the road. Keep each yard and its planting inside its own lot.
const pi=Math.PI
const lawn=-.855

// Combine sine and cosine shapes so each ripple travels across the basin.
// Only four weights change per frame. Foam and water sample the same waves.
function aerationWaves(surface){
  const waves=[
    {x:1.8,z:4.3,height:.022,speed:1.7},
    {x:7.1,z:-2.6,height:.013,speed:2.35}
  ]
  for(const mesh of surface.children){
    const g=mesh.geometry,base=g.attributes.position
    g.morphTargetsRelative=true
    g.morphAttributes.position=[]
    g.morphAttributes.normal=[]
    for(const wave of waves)for(const phase of [0,pi/2]){
      const position=new T.BufferAttribute(new Float32Array(base.count*3),3)
      const normal=new T.BufferAttribute(new Float32Array(base.count*3),3)
      for(let i=0;i<base.count;i++){
        const a=wave.x*base.getX(i)+wave.z*base.getZ(i)+phase
        const slope=wave.height*Math.cos(a)
        position.setY(i,wave.height*Math.sin(a))
        normal.setXYZ(i,-wave.x*slope,0,-wave.z*slope)
      }
      g.morphAttributes.position.push(position)
      g.morphAttributes.normal.push(normal)
    }
    mesh.updateMorphTargets()
    mesh.material=mesh.material.clone()
    mesh.material.roughness=.3
  }
  return t=>{
    for(const mesh of surface.children){
      const weights=mesh.morphTargetInfluences
      for(let i=0;i<waves.length;i++){
        const phase=t*waves[i].speed
        weights[2*i]=Math.cos(phase)
        weights[2*i+1]=-Math.sin(phase)
      }
    }
  }
}

export const plantLot={x:56,z:11,width:24,depth:18,height:9}
// Inspection centres relative to the Blender foundation, followed by the
// visible width, depth, height and camera angles.
export const plantViews={
  overview:[-2.55,0,18,18,3.51,pi/4,.402,-1.117],
  cipInlet:[-11.31,-3.18,2.35,3.15,2.95,-1.81,.46,.21],
  inletMixer:[-7.65,6.25,7.2,4.2,2.67,pi/4,.382,-.76],
  inlet:[-8.2,2.95,7.2,12,3.7,.51,.64],
  reactor:[-7.29,-5.64,5.9,5.9,5.45,pi/4,.34],
  aeration:[1.85,3.15,7.6,10,2.5,.88,.36],
  clarifier:[-.69,-6.44,4.75,4.8,4.24,pi/4,.35],
  sludgePress:[4.02,-5.74,4.1,6.5,3.1,.8,.44],
  pipeRack:[-19.5,-8,19,8,7,-.36,.34],
  drainRoute:[-44,-8,77,16,7,.055,1.12],
  drainPump:[-75.2,-6.8,3.8,3.4,5.9,.87,.59],
  drainValve:[-11.72,-7.99,1.3,.94,3.95,.39,.34]
}
// Mixing uses the same world-space close-ups as Wastewater. Include both
// the complete skid and the treatment yard in the end-to-end view.
export const mixingDrainViews={
  drainRoute:[-35,-7,99,34,10,.065,1.05],
  drainPump:plantViews.drainPump,
  pipeRack:plantViews.pipeRack,
  drainValve:plantViews.drainValve,
  cipInlet:plantViews.cipInlet,
  inlet:plantViews.inlet
}
// Coordinates and radii come directly from the Blender pipe runs.
export const valveViews={}
for(const [tag,[x,y,z,r]] of Object.entries(valveLayout)){
  const h=lawn+.17+y
  valveViews[tag]=[x,z+2.2*r,8*r,6*r,h+3.75*r,.30,.24,h-3.75*r]
}
const front=12.85,rear=-10.05
export const lots=[
  {x:-19,z:-45,yaw:0,gate:9,width:32,span:20,height:5.6,bays:2,color:'#39768c',kind:'mill'},
  {x:18,z:-45,yaw:0,gate:-9,width:31,span:21,height:4.7,bays:3,color:'#b96232',kind:'saw'},
  {x:58.5,z:-16.5,yaw:-pi/2,gate:9,width:32,span:23,height:5.7,bays:2,color:'#356890',kind:'solar'},
  {x:18,z:47,yaw:pi,gate:10,width:32,span:20,height:4.4,bays:1,color:'#a66235',kind:'mill'},
  {x:-20,z:47,yaw:pi,gate:-8,width:31,span:20,height:4.9,bays:2,color:'#487967',kind:'solar'}
]
const width=131, length=118, radius=10
const cx=cityEnd+width/2,cz=1
export const estateOutline=Array.from({length:64},(_,i)=>{
  const a=2*pi*(i+.5)/64
  return [cx+Math.sign(Math.cos(a))*(width/2-radius)+radius*Math.cos(a),-1.26,
    cz+Math.sign(Math.sin(a))*(length/2-radius)+radius*Math.sin(a)]
})

export function makeEstate(shade,plantBytes,steel,drain){
  const group=new T.Group()
  group.name='Industrial estate'
  // Batch repeated geometry across all five plots, separate from TKN picking.
  const solid=new T.MeshLambertMaterial()
  const windows=new T.MeshBasicMaterial()
  const cube=new T.BoxGeometry()
  const tube=new T.CylinderGeometry(.5,.5,1,12)
  const trunk=new T.CylinderGeometry(.37,.55,1,8)
  const crown=new T.IcosahedronGeometry(.5,1)
  const oval=new T.CircleGeometry(.5,36)
  const plane=new T.PlaneGeometry()
  const batches=new Map()
  let base=new T.Matrix4(),seed=783
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  function place(shape,x,y,z,w,h,d,color,rot,material=solid){
    const matrix=new T.Matrix4().compose(
      new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),
      new T.Vector3(w,h,d)).premultiply(base)
    const key=shape.uuid+material.uuid
    if(!batches.has(key))batches.set(key,{shape,material,items:[]})
    batches.get(key).items.push({matrix,color:new T.Color(color)})
  }
  const box=(...args)=>place(cube,...args)
  const drum=(...args)=>place(tube,...args)
  const shadow=(x,z,w,d,y=.013)=>place(plane,x,y,z,w,d,1,'#ffffff',[-pi/2,0,0],shade)
  const glow=(x,y,z,w,h,d,color='#ffe6a6')=>box(x,y,z,w,h,d,color,null,windows)
  const sceneBase=new T.Shape()
  estateOutline.forEach(([x,,z],i)=>i?sceneBase.lineTo(x,-z):sceneBase.moveTo(x,-z))
  sceneBase.closePath()
  const ground=new T.Mesh(new T.ExtrudeGeometry(sceneBase,{depth:.43,bevelSegments:2,
    bevelThickness:.07,bevelSize:.07}),new T.MeshLambertMaterial({color:'#94ba74'}))
  ground.rotation.x=-pi/2
  ground.position.y=lawn-.50
  ground.receiveShadow=true
  ground.name='Estate greenspace'
  group.add(ground)

  const greens=['#397748','#529547','#699e41','#589142','#80ae46','#43875c']
  function tree(x,z,scale=1){
    const s=scale*(.86+rand()*.32)
    const tall=rand()<.23
    const color=Math.floor(rand()*greens.length)
    shadow(x,z,4.7*s,4.4*s)
    place(trunk,x,s,z,.25*s,2*s,.25*s,'#634d36')
    const angle=rand()*pi
    for(let i=0;i<4;i++){
      const a=angle+i*2*pi/3,r=i===3?0:s*(tall?.33:.58)
      const size=s*(tall?1.41:1.79)*(.94+rand()*.17)
      place(crown,x+r*Math.sin(a),s*((i===3?2.94:2.02)+(tall?.43:0)+rand()*.22),
        z+r*Math.cos(a),size,size*(tall?1.85:1.13),size,
        greens[(color+(i===3?1:0))%greens.length],[0,a,.17])
    }
  }
  function bushes(x,z,s){
    for(let i=-1;i<=1;i++)place(crown,x+i*s*.54,.34*s,z+rand()*.33,s, (.65+rand()*.38)*s,s,
      ['#78a847','#629946','#6f9e40'][i+1])
  }
  const wall='#dbe3e5', concrete='#bbc6c7',dark='#405366',trim='#eef3f4'
  function shed({span,height,bays,color,kind}){
    const w=span,h=height,f=3.18,back=-7.32,mid=(back+f)/2
    box(0,h/2,mid,w,h,f-back,wall)
    box(0,.37,mid,w+.09,.58,f-back+.09,'#8b9ca4')
    box(0,h-.48,mid,w+.12,.52,f-back+.12,color)
    // Wall seams and continuous high windows, also on the rear facing the
    // viewer on the south side of the campus.
    for(const s of [-1,1]){
      const z=s===1?f:back
      for(let i=0;i<=12;i++)box((i/12-.5)*(w-.16),h/2,z+s*.05,.116,h,.14,'#a8b6bc')
      for(let i=0;i<12;i++){
        const x=((i+.5)/12-.5)*(w-.16)
        if(s===1&&i<9)continue
        box(x,h-1.47,z+s*.065,w/12-.2,.92,.14,dark)
        glow(x,h-1.47,z+s*.145,w/12-.35,.66,.04,i%4===2?'#a3ccda':'#ffde95')
      }
      for(let i=0;i<5;i++){
        const x=s*(w/2+.039),z=back+1.05+i*2.1
        box(x,h-1.48,z,.12,1.04,1.82,dark)
        glow(x+s*.071,h-1.48,z,.052,.79,1.56)
        box(x,h/2,z+.99,.2,h,.135,'#a6b6bc')
      }
    }

    const bay=w/bays
    for(let j=0;j<bays;j++){
      const x=-w/2+(j+.5)*bay
      const rise=kind==='saw'?1.4:bays===1?1.05:.91
      const slopes=kind==='saw'?[1]:[-1,1]
      const run=bay/slopes.length
      const angle=Math.atan2(rise,run)
      // Pitched metal roofs with raised seams, ridge caps and rooflights.
      for(const s of slopes){
        const dx=x+(slopes.length===1?0:s*run/2)
        const pitch=-s*angle, len=Math.hypot(run,rise)
        box(dx,h+rise/2,mid,len+.09,.18,11.16,'#a8bcc9',[0,0,pitch])
        for(let i=0;i<=10;i++)box(dx,h+rise/2+.112,mid+i-5,len,.048,.069,trim,[0,0,pitch])
        for(const dz of [-2.25,2.25]){
          const panel=kind==='solar',ww=len*(panel?.78:.56),dd=panel?3.45:1.31
          box(dx,h+rise/2+.18,mid+dz,ww,.083,dd,panel?'#345374':'#74a8b7',[0,0,pitch])
          if(panel)for(const k of [-1,0,1])box(dx,h+rise/2+.23,mid+dz+k*.84,ww,.022,.037,'#9babbd',[0,0,pitch])
        }
        // Fill each gable with a triangular prism, batched with its neighbours.
        place(gable,dx,h,mid,run,rise,f-back,wall,[0,s===1?0:pi,0])
      }
      box(x-(kind==='saw'?bay/2:0),h+rise+.076,mid,.199,.17,11.25,trim)
    }
    for(let j=0;j<3;j++){
      const x=-w/2+2.48+j*4.21
      box(x,1.71,f+.085,3.42,3.24,.17,dark)
      box(x,1.68,f+.181,2.98,2.95,.09,'#82939d')
      for(let k=0;k<7;k++)box(x,.48+k*.38,f+.235,2.91,.047,.035,concrete)
      for(const s of [-1,1])drum(x+s*1.64,.491,f+.68,.14,.85,.14,'#f3b344')
      glow(x,3.48,f+.23,1.22,.109,.18)
    }
    box(-w/2+6.74,3.68,f+.69,13.49,.19,1.6,color)
    // Low glazed administration wing.
    const ax=w/2-2.69
    box(ax,1.74,4.41,5.46,3.32,2.63,trim)
    box(ax,3.44,4.41,5.88,.2,3.04,color)
    box(ax,1.9,5.77,5.27,1.74,.134,dark)
    for(let i=-2;i<=2;i++)glow(ax+i,1.91,5.85,.846,1.43,.046,'#afdbec')
    for(const sx of [-1,1])box(ax+1.55*sx,3.74,4.4,1.23,.46,1.29,concrete)
    if(kind==='mill'){
      for(let i=0;i<2;i++){
        const x=w/2+1.57,z=-4.57+i*2.72
        drum(x,3.61,z,2.15,6.87,2.15,'#c2cdd2')
        for(const y of [1.28,5.93,6.98])drum(x,y,z,2.25,.19,2.25,color)
        drum(x,7.16,z,1.49,.197,1.49,'#899fa9')
        drum(x,7.42,z,.53,.415,.53,dark)
      }
    }else{
      for(const x of [-w/2+.69,w/2-.69]){
        drum(x,h+.64,back+.6,.72,2.31,.72,'#677988')
        drum(x,h+1.89,back+.6,.89,.224,.89,trim)
      }
    }
  }

  const wedge=new T.BufferGeometry()
  wedge.setAttribute('position',new T.Float32BufferAttribute(
    [-.5,0,-.5,.5,0,-.5,-.5,1,-.5, -.5,0,.5,.5,0,.5,-.5,1,.5],3))
  wedge.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3])
  const gable=wedge.toNonIndexed()
  gable.computeVertexNormals()
  function driveway(gate,rim){
    // Follow the change from concrete yard to sidewalk, then descend
    // to the asphalt across the shoulder outside the painted lane edge.
    const path=[[10,.082],[rim-.65,.082],[rim,.213],[rim+1.24,.213],[rim+1.52,.052]]
    for(let i=1;i<path.length;i++){
      const [a,y0]=path[i-1],[b,y1]=path[i]
      const tilt=-Math.atan2(y1-y0,b-a)
      box(gate,(y0+y1)/2-.022,(a+b)/2,4.55,.044,Math.hypot(b-a,y1-y0),
        i===3?'#acbac2':'#94a4ac',[tilt,0,0])
    }
    for(const s of [-1,1]){
      box(gate+s*2.29,.102,(10+rim)/2,.115,.17,rim-10,trim)
      box(gate+s*2.49,.8,front,.45,1.6,.45,dark)
      glow(gate+s*2.49,1.66,front,.48,.17,.48)
    }
  }
  function yard(lot,i){
    const {x,z,yaw,width:w,gate,color,span}=lot
    base=new T.Matrix4().makeRotationY(yaw).setPosition(x,lawn,z)
    const edge=w/2-1.65
    const roadDistance=yaw===0?roadNorth-z:yaw===pi?z-(2-roadNorth):x-roadEast
    box(0,.04,.71,w-6,.08,18.62,concrete)
    driveway(gate,roadDistance)
    for(const s of [-1,1]){
      box(s*(w/2-3),.16,.71,.16,.17,18.62,trim)
      for(let j=0;j<6;j++)tree(s*edge,(-7.1+j*3.32)+rand()*.49,.9+rand()*.21)
    }
    for(let j=0;j<8;j++){
      const u=(j/7-.5)*(w-4.8)
      tree(u,rear,.87+rand()*.26)
      if(Math.abs(u-gate)>3.47)tree(u,front-.7,.72+rand()*.21)
    }
    for(let j=-w/2+2;j<w/2-1;j+=2.65){
      if(Math.abs(j-gate)>3.35)bushes(j,front+.31,1.1)
    }
    shadow(0,-1.65,span+11,19,.094)
    shed(lot)
    // A box truck backed up to one of the three dock doors.
    const dock=-span/2+2.48+(gate<0?2:i%2)*4.21
    shadow(dock,6.15,3.7,6.1,.114)
    box(dock,1.41,5.53,1.85,1.99,3.47,'#ebf1f2')
    box(dock,1.22,7.99,1.79,1.65,1.39,color)
    box(dock,1.58,8.49,1.68,.635,.49,'#334c60')
    for(const s of [-1,1]){
      box(dock+s*.929,1.47,5.53,.04,.33,3.43,color)
      for(const zz of [4.53,7.97])drum(dock+s*.827,.434,zz,.691,.27,.691,'#273545',[0,0,pi/2])
    }
  }
  lots.forEach(yard)
  const plant=new T.Group()
  plant.name='TKN Beverage Factory | Wastewater Treatment'
  plant.position.set(plantLot.x,lawn+.17,plantLot.z)
  group.add(plant)
  const assemblies=new Map()
  const brushed=Object.assign(steel.clone(),{roughness:.37,metalness:.74})
  const machined=Object.assign(steel.clone(),{roughness:.2,metalness:.9})
  for(const [name,parts] of productionAssets(plantBytes,brushed)){
    const assembly=new T.Group()
    assembly.name=name
    for(const {geometry,material} of parts){
      let finish=material
      if(material===brushed&&motion[name])finish=machined
      if(name==='wwInlet'&&material.transparent)finish=Object.assign(material.clone(),{opacity:.33})
      const mesh=new T.Mesh(geometry,finish)
      mesh.castShadow=mesh.receiveShadow=!material.transparent&&!material.isMeshBasicMaterial
      assembly.add(mesh)
    }
    plant.add(assembly)
    assemblies.set(name,assembly)
  }
  function setPlantValve(tag,open){
    assemblies.get(tag+'Open').visible=open
    assemblies.get(tag+'Closed').visible=!open
  }
  for(const tag of valveTags)setPlantValve(tag,true)
  function focusValve(active){
    // Cut away the tanks and platforms in front of the pipe rack.
    for(const [key,assembly] of assemblies){
      if(!key.startsWith('XV-'))assembly.visible=!active||key==='wwPipes'
    }
    bridge.visible=!active
  }
  const bubbles=assemblies.get('wwBubbles')
  const ripple=aerationWaves(assemblies.get('wwWaves'))
  // Restore the local Blender pivots. Travel vectors encode the full screen stroke.
  const drives=Object.entries(motion).map(([name,spec])=>{
    const part=assemblies.get(name)
    const origin=new T.Vector3(...spec.origin),axis=new T.Vector3(...spec.axis)
    part.position.copy(origin)
    if(spec.travel){
      part.position.addScaledVector(axis,spec.phase)
      return t=>part.position.copy(origin).addScaledVector(axis,(spec.phase+t*spec.speed)%1)
    }
    axis.normalize()
    return t=>part.quaternion.setFromAxisAngle(axis,t*spec.speed)
  })
  const bridge=new T.Group()
  bridge.name='CIP drain to treatment'
  group.add(bridge)
  // Restore the Blender export pivots. The pump belongs to the CIP cutaway.
  for(const [key,x] of Object.entries({drainWest:-9,drainEast:14,drainSpan:37,rack:37,drainValve:37,valveOpen:37,valveClosed:37})){
    for(const {geometry,material} of drain.get(key)){
      const mesh=new T.Mesh(geometry,material)
      mesh.position.x=x
      mesh.name=key
      mesh.castShadow=mesh.receiveShadow=!material.isMeshBasicMaterial
      bridge.add(mesh)
    }
  }
  // Moving bands indicate flow direction on the two straight runs.
  const bands=new T.InstancedMesh(new T.CylinderGeometry(.149,.149,.34,20),
    new T.MeshBasicMaterial({color:'#ffdb75'}),12)
  bands.frustumCulled=false
  bands.name='Discharge flow'
  bridge.add(bands)
  function setDrainOpen(open){
    for(const mesh of bridge.children){
      if(mesh.name==='valveOpen')mesh.visible=open
      if(mesh.name==='valveClosed')mesh.visible=!open
    }
    bands.visible=open
  }
  setDrainOpen(true)
  const bandPose=new T.Matrix4().makeRotationZ(pi/2)
  function animate(t){
    ripple(t)
    for(const drive of drives)drive(t)
    bubbles.position.y=.086*Math.sin(t*5)
    bubbles.position.x=.033*Math.sin(t*3)
    for(let i=0;i<12;i++){
      const inside=i<9
      const x=inside?-18+(i*4.75+t*1.65)%42.75:26.4+((i-9)*5.8+t*1.65)%17.4
      bands.setMatrixAt(i,bandPose.setPosition(x,5.51,inside?4.78:2.72))
    }
    bands.instanceMatrix.needsUpdate=true
  }
  base=new T.Matrix4().makeRotationY(-pi/2).setPosition(plantLot.x,lawn,plantLot.z)
  driveway(-4.5,plantLot.x-roadEast)
  base=new T.Matrix4().makeTranslation(0,lawn,0)
  for(let i=0;i<7;i++)tree(70,2+i*3,.87)
  // Keep the city approach clear. Woodland and two small balancing ponds
  // fill the wider verges between the factories.
  for(const side of [-1,1]){
    const pondX=55,pondZ=side<0?-45:36
    for(const [w,h,y,tint] of [[15,19,.01,'#779959'],[13.6,17.6,.02,'#bad198'],[13,17,.032,'#5299a3']]){
      place(oval,pondX,y,pondZ,w,h,1,tint,[-pi/2,0,0])
    }
    for(let i=0;i<14;i++){
      const a=i*pi/7
      const x=pondX+Math.cos(a)*9.15,z=pondZ+Math.sin(a)*11.38
      // Keep the foreground of the aeration cutaway clear.
      if(side>0&&z<31)bushes(x,z,.86)
      else tree(x,z,.78+rand()*.44)
    }
    for(let i=0;i<22;i++){
      const x=-55+(i%4)*3.43+rand()*.89
      const z=1+side*(10+Math.floor(i/4)*3.63+rand()*1.12)
      if(i%5!==2)tree(x,z,.81+rand()*.45)
      else bushes(x,z,1.48)
    }
    for(let i=0;i<5;i++)tree(-52+rand()*3,1+side*(33+4*i),.9)
    for(let i=0;i<4;i++)tree(55+i*3.5,side<0?-55:49+rand()*2,.78)
  }

  for(const {shape,material,items} of batches.values()){
    const mesh=new T.InstancedMesh(shape,material,items.length)
    items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    mesh.castShadow=mesh.receiveShadow=material===solid&&shape!==oval
    mesh.name=shape===trunk?'Estate trees':shape===crown?'Tree canopies and shrubs':
      material===windows?'Estate lighting':shape===gable?'Factory gables':'Estate details'
    group.add(mesh)
  }
  function illuminate(strength){
    brushed.envMapIntensity=1-.28*strength
    machined.envMapIntensity=1.16-.36*strength
    windows.color.setRGB(.074+.93*strength,.155+.83*strength,.21+.66*strength)
  }
  return {group,illuminate,plant,bridge,animate,setDrainOpen,setPlantValve,focusValve}
}

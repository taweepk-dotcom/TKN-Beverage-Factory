import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { spaces, levels, mezzanine, meetingRoom, meetingSeats } from './departments.js'
import { addRoad } from './road.js'
import { addPackingLine } from './packing.js'
import { mixerAssembly } from './mixer.js'
import { productionAssets } from './production.js'
import cipMotion from './cip-motion.json' with {type:'json'}
import { makeEstate } from './estate.js'
import { addEnvelope } from './envelope.js'

const white='#F5F7FA', trim='#DCE3EA', metal='#B8C2CC', iron='#0F2B46', black='#1E1E1E'
const pale='#c9d8de', wood='#C9A27E', orange='#F5A623', teal='#0E7C86', emerald='#22A06B', yellow='#F2C94C'
const flat = new T.MeshStandardMaterial({roughness: .78})
const steel = new T.MeshStandardMaterial({roughness: .39, metalness: .26})
const glass = new T.MeshStandardMaterial({transparent:true, opacity:.25, roughness:.22, depthWrite:false})
const lit = new T.MeshBasicMaterial()
const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(.5,12,9)
const cyl = new T.CylinderGeometry(.5,.5,1,32), taper = new T.CylinderGeometry(.5,.38,1,12)
const round = new Map()
const axis = new T.Vector3(0,1,0)
const v = (x,y,z)=>new T.Vector3(x,y,z)
const pi = Math.PI
// Isolate the inspected stage so the front control cabinet and heater
// don't obscure the pump strokes or the levels in the back row.
const cipStages={
  cipLevels:['Tanks','Solution1','Solution2','Solution3','Float0','Float1','Float2','Float3','Float4'],
  cipHeater:['Supply','SupplyRotor','SupplyDial','HeaterDial'],
  cipDosing:['Supply','Plunger0','Plunger1','SupplyRotor','SupplyDial','HeaterDial'],
  cipWash:['Process','WashHead','Supply','SupplyRotor','SupplyDial','HeaterDial'],
  cipRecovery:['Return','Meter','FlowWheel','ReturnRotor','ReturnDial'],
  cipHmi:['Panel','HMI']
}

// Assemble static parts in local coordinates, then batch them by material and shape.
export function makeFactory(mixerBytes,scadaPhoto,productionBytes,receptionBytes,cipBytes,plantBytes,drainBytes,sprayBytes) {
  const mixer=mixerAssembly(mixerBytes,sprayBytes)
  const assets=productionAssets(productionBytes,mixer.steel)
  for(const [name,parts] of mixer.spray)assets.set(name,parts)
  const brushed=Object.assign(mixer.steel.clone(),{roughness:.36,metalness:.75})
  const polished=Object.assign(mixer.steel.clone(),{roughness:.18,metalness:.91})
  const cip=productionAssets(cipBytes,brushed)
  for(const [name,parts] of cip){
    if(cipMotion[name])for(const part of parts)if(part.material===brushed)part.material=polished
  }
  const drain=productionAssets(drainBytes,mixer.steel)
  assets.set('drainPump',drain.get('drainPump'))
  for(const [name,parts] of cip)assets.set(name,parts)
  const lobby=productionAssets(receptionBytes,mixer.steel)
  for(const [name,parts] of lobby)assets.set(name,parts)
  function asset(name,x=0,y=0,z=0){
    for(const {geometry,material} of assets.get(name)){
      part(geometry,x,y,z,1,1,1,'#ffffff',material)
    }
  }
  const batches = new Map(), lights = [], signs = [], motions = []
  const floors = levels.map(()=>new T.Group())
  let level=1, motion=null, exterior=false, controlRoom=false, inLobby=false
  function animateGroup(update,build){
    const parent=motion
    // Animate in model space before moving into the room's coordinate frame.
    const frame=local
    local=new T.Matrix4()
    motion={matrix:new T.Matrix4(),frame,update}
    motions.push(motion)
    build()
    local=frame
    motion=parent
  }
  let seed = 31, local = new T.Matrix4(), room = -1
  const rand = () => (seed = seed*16807 % 2147483647) / 2147483647
  function at(x,y,z,yaw, fn) {
    const prev=local
    local=local.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
    fn()
    local=prev
  }
  function part(shape,x,y,z,w,h,d,color,mat=flat,rot) {
    const key = level+shape.uuid+mat.uuid+!!motion+exterior+(room===1)+controlRoom+(room===5)+inLobby
    if(!batches.has(key)) batches.set(key, {shape,mat,level,items:[],exterior})
    const pose = new T.Matrix4().compose(v(x,y,z),rot?.isQuaternion ? rot :
      new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),v(w,h,d))
    batches.get(key).items.push({matrix: pose.premultiply(local),color,room,motion,controlRoom,inLobby})
  }
  const box = (...args)=>part(cube,...args)
  function soft(x,y,z,w,h,d,c,r=.06,mat=flat) {
    const key=[w,h,d,r].join()
    if(!round.has(key)) round.set(key,new RoundedBoxGeometry(w,h,d,2,r))
    part(round.get(key),x,y,z,1,1,1,c,mat)
  }
  const sphere = (...args)=>part(ball,...args)
  const drum = (x,y,z,r,h,c,mat,rot)=>part(cyl,x,y,z,r*2,h,r*2,c,mat,rot)
  function pipe(a,b,r,c,mat=steel) {
    const dir=v(...b).sub(v(...a))
    const mid=v(...a).addScaledVector(dir,.5)
    drum(...mid,r,dir.length(),c,mat,new T.Quaternion().setFromUnitVectors(axis,dir.normalize()))
  }
  const textures = new Map()
  function texture(id,w,h,draw) {
    if(textures.has(id))return textures.get(id)
    const canvas=document.createElement('canvas')
    canvas.width=w; canvas.height=h
    draw(canvas.getContext('2d'),w,h)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
    textures.set(id,material)
    return material
  }
  const quad = new T.PlaneGeometry()
  function placard(x,y,z,w,h,mat,floor=false) {
    part(quad,x,y,z,w,h,1,white,mat,floor?[-pi/2,0,0]:null)
  }
  function signTexture(id,text,width,height,draw){
    const material=texture(id,width,height,(g,W,H)=>draw(g,W,H,text))
    if(text.startsWith('@'))signs.push(tr=>{
      const canvas=material.map.image
      draw(canvas.getContext('2d'),canvas.width,canvas.height,tr(text.slice(1)))
      material.map.needsUpdate=true
    })
    return material
  }
  function sign(text,x,y,z,w,h,fg=white,bg=iron,floor=false) {
    const draw=(ctx,W,H,caption)=>{
      ctx.clearRect(0,0,W,H)
      if(bg){ctx.fillStyle=bg; ctx.fillRect(0,0,W,H)}
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg
      ctx.font='bold '+Math.floor(H*.69)+'px Arial, sans-serif'
      ctx.fillText(caption,W/2,H*.52,W*.93)
    }
    const material=signTexture([text,fg,bg,w/h].join(),text,512,Math.round(512*h/w),draw)
    placard(x,y,z,w,h,material,floor)
    return material
  }
  const shade=texture('ambient',128,128,(ctx)=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#25314699');g.addColorStop(.5,'#26304450');g.addColorStop(1,'#25324600')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  })
  function ao(x,z,w,d,y=.019){placard(x,y,z,w,d,shade,true)}
  // Work lights move with their storey, including in the exploded view.
  const estate=makeEstate(shade,plantBytes,mixer.steel,drain)
  const lamps=[]
  const fixture=new T.MeshBasicMaterial()
  const paint=new T.MeshBasicMaterial()
  const glow=texture('light pool',128,128,g=>{
    const gradient=g.createRadialGradient(64,64,0,64,64,64)
    gradient.addColorStop(0,'#fff')
    gradient.addColorStop(.42,'rgba(255,255,255,.48)')
    gradient.addColorStop(1,'rgba(255,255,255,0)')
    g.fillStyle=gradient
    g.fillRect(0,0,128,128)
  })
  glow.blending=T.AdditiveBlending
  const haloMaterial=new T.SpriteMaterial({
    map:glow.map,blending:T.AdditiveBlending,transparent:true,depthWrite:false
  })
  function halo(x,y,z,size,color){
    const sprite=new T.Sprite(haloMaterial.clone())
    sprite.material.color.set(color)
    sprite.position.set(x,y,z).applyMatrix4(local)
    sprite.scale.setScalar(size)
    floors[level-1].add(sprite)
    lamps.push([sprite.material,'opacity',.67])
  }
  function lightPool(x,y,z,w,d,color){
    part(quad,x,y,z,w,d,1,color,glow,[-pi/2,0,0])
  }
  function workLight(x,y,z,color,power=12,range=10){
    const light=new T.PointLight(color,0,range,1)
    light.position.set(x,y,z).applyMatrix4(local)
    floors[level-1].add(light)
    lamps.push([light,'intensity',power])
  }
  function strip(x,y,z,w,color){
    box(x,y,z,w,.095,.12,color,fixture)
    part(quad,x,y,z+.075,w*1.47,.94,1,color,glow)
  }
  function setLights(strength){
    brushed.envMapIntensity=1-.28*strength
    polished.envMapIntensity=1.15-.36*strength
    estate.illuminate(strength)
    mixer.light(strength)
    for(const [source,property,max] of lamps)source[property]=strength*max
    glow.opacity=strength*.58
    fixture.color.setScalar(.24+strength*.92)
    paint.color.setRGB(1-strength*.65,1-strength*.59,1-strength*.49)
    road.paint.color.copy(paint.color)
  }
  function plant(x,z,s=1) {
    ao(x,z,1.3*s,1.3*s)
    part(taper,x,.29*s,z,.67*s,.58*s,.67*s,white)
    drum(x,.585*s,z,.29*s,.02,'#645144')
    for(let i=0;i<10;i++) {
      const a=i*2.4, lean=.25+i*.09
      sphere(x+Math.sin(a)*lean*s*.25,(1.11-lean*.22)*s,z+Math.cos(a)*lean*s*.25,
        s*.23,s*(.74+rand()*.4),s*.15,['#25825d','#63af44','#91c84c'][i%3],flat,[lean,a,0,'YXZ'])
    }
  }
  function tree(x,z,s) {
    ao(x,z,2.6*s,2.4*s,.16)
    drum(x,.93*s,z,.125*s,1.78*s,'#946341')
    for(let i=0;i<7;i++){
      const a=i*2.4, r=i<5?.44:.16, w=s*(1+rand()*.55)
      sphere(x+Math.sin(a)*r*s,(i<5?1.74+rand()*.36:2.54)*s,z+Math.cos(a)*r*s,w,w*1.07,w,
        ['#6fb449','#86c847','#62aa3c','#9acc4f','#73b93c','#87c744','#a0d34d'][i])
    }
  }
  function planter(x,z,length,angle,trees=[]) {
    at(x,0,z,angle,()=>{
      soft(0,.07,0,length,.32,1.05,white,.09)
      box(0,.24,0,length-.21,.025,.86,'#70a153')
      for(let i=0;i<length*2.4;i++) {
        const t=rand()*.38+.43
        sphere((rand()-.5)*(length-.4),.4,(rand()-.5)*.52,t,t,t,['#61a643','#95c842','#409557'][i%3])
      }
      for(const [u,s] of trees)tree(u,0,s)
    })
  }
  function person(x,z,yaw,shirt,helmet=false,seated=false) {
    at(x,0,z,yaw,()=>{
      const skin=['#eda879','#ba7352','#ffcb99'][Math.floor(rand()*3)]
      const hip=seated?.62:.76
      ao(0,0,1.18,.88)
      for(const s of [-1,1]) {
        const shift=seated?.32:.08*s
        if(seated)box(s*.135,hip,.16,.2,.18,.48,iron)
        drum(s*.135,hip*.54,shift,.104,hip*.97,black)
        soft(s*.135,.075,shift+.055,.21,.15,.34,iron)
        pipe([s*.24,hip+.46,0],[s*.305,hip+.14,.082],.094,shirt,flat)
        pipe([s*.305,hip+.14,.08],[s*.28,hip+(seated?.14:-.1),seated?.37:.15],.077,skin,flat)
      }
      soft(0,hip+.245,0,.51,.63,.356,shirt,.13)
      sphere(0,hip+.799,.015,.44,.508,.45,skin)
      sphere(0,hip+.901,-.035,.478,.372,.49,black)
      for(const s of [-1,1]){
        sphere(s*.09,hip+.796,.221,.035,.051,.033,black)
        sphere(s*.21,hip+.776,.016,.068,.106,.081,skin)
      }
      if(shirt==='#e33b71')sphere(0,hip+1.058,-.139,.26,.246,.237,black)
      if(helmet){
        drum(0,hip+.96,.04,.29,.064,'#ffbb00')
        sphere(0,hip+1,0,.526,.39,.53,'#ffbc00')
        for(const s of [-1,1])box(s*.145,hip+.29,.18,.052,.48,.02,'#ffe164')
      }
    })
  }

  let lastDraw=-1
  const dashboard=texture('process',512,280,()=>{})
  function telemetry(time){
    if(Math.floor(time*12)===lastDraw)return
    lastDraw=Math.floor(time*12)
    const g=dashboard.map.image.getContext('2d')
    g.fillStyle='#05263a';g.fillRect(0,0,512,280)
    g.fillStyle=teal;g.fillRect(0,0,512,44)
    g.fillStyle='#ffffff';g.font='bold 26px Arial';g.fillText('TKN     /     SCADA     •     RTD',14,31)
    for(let i=0;i<4;i++){
      const pct=Math.round(62+25*Math.sin(time*.63+i*1.4))
      const x=22+i*122
      g.fillStyle='#284958';g.fillRect(x,79,84,81)
      g.fillStyle=i%2?'#ffb537':'#23e3d7';g.fillRect(x,160-pct*.81,84,pct*.81)
      g.fillStyle='#ebfcff';g.font='bold 20px Arial';g.fillText('T0'+(i+1)+'  '+pct+'%',x,67)
    }
    for(let j=0;j<2;j++){
      g.strokeStyle=j?'#ffb539':'#30ffda';g.lineWidth=5;g.beginPath()
      for(let x=0;x<480;x++)g.lineTo(x+16,221+25*Math.sin(x*.042+time*2+j*2)+12*Math.sin(x*.089+time*3+j))
      g.stroke()
    }
    dashboard.map.needsUpdate=true
  }
  function monitor(x,y,z,w=1.05,screen='office'){
    const h=w*.59
    box(x,y+.04,z,.37,.07,.27,iron);box(x,y+.19,z,.085,.33,.082,iron)
    soft(x,y+h*.5+.17,z,w,h,.088,black,.036)
    const mat=screen==='scada'?dashboard:texture(screen,384,216,(g,W,H)=>{
      const scada=screen==='scada'
      g.fillStyle=scada?'#073457':'#c6e4fa';g.fillRect(0,0,W,H)
      g.fillStyle=scada?'#00e8ff':'#3560a2';g.fillRect(0,0,W,19)
      g.fillStyle=scada?'#155074':'#fbfcff';g.fillRect(24,33,128,168);g.fillRect(171,33,199,168)
      for(let i=0;i<7;i++){
        g.fillStyle=scada?'#57fadb':'#77a6de';g.fillRect(30,48+i*21,rand()*68+35,7)
        g.fillStyle=i%2?'#30d0d6':'#3d98fa'
        const H=rand()*92+28;g.fillRect(187+i*24,185-H,16,H)
      }
      g.strokeStyle=scada?'#ffb320':'#33489a';g.lineWidth=5;g.beginPath()
      for(let i=0;i<10;i++)g.lineTo(181+i*19,rand()*68+51)
      g.stroke()
    })
    placard(x,y+h*.5+.17,z+.046,w*.92,h*.86,mat)
  }

  function carton(x,y,z,w=.65,h=.58,d=.66){
    box(x,y+h/2,z,w,h,d,rand()>.4?'#d8934f':'#edb877')
    box(x,y+h/2,z,w*.185,h+.013,d+.015,'#ffd899')
    box(x-w*.246,y+h*.42,z+d*.5,.18,.125,.013,white)
  }
  function staging(x,rows){
    for(const z of rows)for(const dx of [-2.45,0,2.45]){
      const u=x+dx
      box(u,.092,z,1.99,.155,1.66,wood)
      for(const i of [-1,1])for(const j of [-1,1])for(let k=0;k<2;k++)
        carton(u+i*.46,.17+k*.62,z+j*.38,.89,.61,.73)
    }
  }
  function warehouse(){
    for(const s of [-1,1])staging(s*22.5,[-2.47,1.89])
    // Racks run across the north wall, leaving a clear east-west forklift aisle.
    box(-4,.012,0,27.7,.021,7.8,'#83d4ae')
    box(14,.012,0,7.7,.021,7.8,yellow)
    const chevron=texture('chevron',512,48,g=>{
      g.fillStyle=yellow;g.fillRect(0,0,512,48);g.fillStyle=black
      for(let i=-1;i<9;i++){
        const x=i*64
        g.beginPath();g.moveTo(x,0);g.lineTo(x+32,0);g.lineTo(x+62,24);g.lineTo(x+32,48)
        g.lineTo(x,48);g.lineTo(x+30,24);g.fill()
      }
    })
    for(const s of [-1,1]){
      at(14+s*3.74,.04,0,s*pi/2,()=>placard(0,0,0,7.74,.33,chevron,true))
      placard(14,.044,s*3.72,7.73,.35,chevron,true)
    }
    for(const [index,code] of ['RM','PM','FG'].entries()){
      at(-13.45+index*9.38,0,-2.06,0,()=>{
        ao(0,0,10,4.9,.034)
        for(const x of [-4.08,-1.36,1.36,4.08])for(const z of [-1.21,1.21])box(x,1.84,z,.135,3.68,.14,iron)
        for(let i=0;i<3;i++){
          const y=.24+i*1.119
          box(0,y,0,8.28,.141,2.49,orange)
          box(0,y+.082,0,8.21,.064,2.32,metal)
          for(let j=-4;j<=4;j++){
            if(rand()<.096&&i===1)continue
            if(index===0){
              drum(j*.896,y+.573,.61,.401,.895,i===1?teal:'#5b83a1')
              for(const h of [.24,.91])drum(j*.896,y+h,.61,.41,.043,metal)
            }else if(index===1){
              drum(j*.896,y+.55,.64,.395,.81,white)
              drum(j*.896,y+.961,.64,.117,.014,wood)
            }else carton(j*.896,y+.114,.62,.86,.837,.96)
            carton(j*.896,y+.114,-.595,.85,.78,.99)
          }
        }
        box(0,2.537,1.339,3.17,.735,.079,iron)
        sign(code,0,2.537,1.388,1.25,.72,white,iron)
        sign('@'+code,0,1.399,1.374,3.2,.47,white,iron)
      })
    }
    // Raised spill containment with chemical drums and GHS diamonds.
    box(14,.175,-1.22,6.75,.3,4.19,iron)
    for(const s of [-1,1]){
      box(14+s*3.29,.49,-1.22,.16,.52,4.25,metal)
      box(14,.49,-1.22+s*2.03,6.73,.52,.156,metal)
    }
    for(let i=0;i<5;i++)for(let j=0;j<2;j++){
      const x=11.56+i*1.22,z=-2.18+j*1.76
      drum(x,1.195,z,.551,1.71,j?'#47586b':'#d85b37')
      for(const h of [.55,1.827])drum(x,h,z,.566,.103,yellow)
      drum(x,2.062,z,.48,.026,metal)
    }
    const danger=texture('ghs',256,256,g=>{
      g.translate(128,128);g.rotate(pi/4)
      g.fillStyle='#D93025';g.fillRect(-90,-90,180,180);g.fillStyle='white';g.fillRect(-73,-73,146,146)
      g.rotate(-pi/4);g.fillStyle=black;g.font='bold 148px Arial';g.textAlign='center';g.fillText('!',0,52)
    })
    for(const x of [11.25,16.75]){
      drum(x,1.036,1.153,.079,2.064,iron)
      placard(x,2.029,1.246,1.228,1.228,danger)
    }
    sign('@unsafe',14,.054,2.617,6.37,.93,black,yellow,true)
    sign('@safe',-4,.046,3.216,8,.945,white,emerald,true)
    sign('@unsafe',14,4.69,-3.963,6.64,1.046,black,yellow)
    for(const x of [-13.45,-4.07,5.31])sign('@safe',x,4.69,-3.963,6.64,1.046,white,emerald)
    for(const z of [-.39,2.72])box(-4,.034,z,27.59,.018,.065,white)
    for(const x of [-16.52,8.31]){
      for(let i=0;i<4;i++)box(x,.123,.2+.33*i,1.768,.173,.258,wood)
      for(const s of [-1,1])carton(x+s*.407,.21,.643,.765,.764,1.14)
    }
    // Electric counterbalance truck travels and reverses inside the green lane.
    animateGroup((m,t)=>m.makeTranslation(-4+8.77*Math.sin(.202*t),0,1.2),()=>{
      ao(0,0,5.3,2.64,.054)
      soft(-.32,.643,0,2.366,.88,1.335,orange,.16)
      box(-.38,1.032,0,2.151,.105,1.36,iron)
      for(const s of [-1,1]){
        for(const x of [-1.02,.491]){
          drum(x,.484,.685*s,.423,.286,black,flat,[pi/2,0,0])
          drum(x,.484,.836*s,.232,.048,metal,flat,[pi/2,0,0])
          box(x,1.766,.615*s,.087,1.612,.095,iron)
        }
        box(1.053,1.425,.494*s,.153,2.816,.12,iron)
        box(1.77,.236,.435*s,1.65,.116,.154,iron)
      }
      box(1.061,2.63,0,.16,.19,1.17,iron)
      soft(-.254,2.62,0,1.821,.169,1.456,iron)
      drum(-.7,2.8,0,.132,.219,orange,lit)
      at(-.256,.698,0,pi/2,()=>person(0,0,0,teal,true,true))
      carton(1.901,.3,0,1.213,1.048,1.183)
    })
  }

  function packing(){
    staging(13.5,[-3.4,0,3.4])
    addPackingLine({at,box,soft,drum,pipe,sphere,ao,sign,texture,signTexture,placard,glass,lit,animateGroup,asset})
  }
  function mixing(){
    for(const name of mixer.spray.keys())if(name!=='washJets')asset(name)
    // Blender exports each moving part relative to its mechanical pivot.
    at(-13.5,0,0,0,()=>{
      for(const name of cip.keys()){
        const drive=cipMotion[name]
        if(!drive){asset(name);continue}
        const {origin:[x,y,z],speed,amplitude,phase,mode}=drive
        animateGroup((m,t)=>{
          const angle=t*speed+phase
          const stroke=amplitude*Math.sin(angle)
          switch(mode){
            case 'spinZ':m.makeRotationZ(angle);break
            case 'spinY':m.makeRotationY(angle);break
            case 'dial':m.makeRotationZ(stroke);break
            case 'level':m.makeScale(1,1+stroke,1);break
            case 'scan':return m.makeTranslation(x+stroke,y,z)
            case 'lift':return m.makeTranslation(x,y+stroke,z)
            default:throw new Error('Unknown CIP motion '+mode)
          }
          m.setPosition(x,y,z)
        },()=>asset(name))
      }
    })
    // Blender's pump pivot is at (-19, 0, 0) in L1 coordinates.
    asset('drainPump',-10,0,.1)
    let n=0
    for(const x of [-6.42,-2.76])for(const z of [-2.69,1.69]){
      n++
      ao(x,z,4.91,5.36)
      // The inspection view adds the enclosed impellers and tiny fasteners.
      for(const key of ['frame','skin','spray_L','spray_R']){
        part(mixer.parts[key],x,.006,z,1,1,1,'#ffffff',mixer.steel)
      }
      asset('washJets',x,.006,z)
      part(mixer.outline.geometry,x,.006,z,1,1,1,'#ffffff',mixer.outline.material)
      part(mixer.parts.rotor,x,.006,z,1,1,1,'#ffffff',mixer.steel)
      // Both tank branches are part of the common Blender header assembly.
      box(x,2.58,z+.97,1.15,.335,.054,teal)
      sign('T0'+n+'   /   6,000 L',x,2.58,z+1.001,1.11,.246,white,teal)
      const index=n
      at(x,0,z,.58,()=>{
        box(0,2.19,.97,.155,1.89,.075,iron)
        animateGroup((m,t)=>{
          const h=(.62+.25*Math.sin(t*.63+(index-1)*1.4))*1.76
          m.makeScale(1,h,1).setPosition(0,1.31+h/2,1.015)
        },()=>box(0,0,0,.096,1,.024,'#33ffe3',lit))
      })
    }
    asset('headers')
    asset('pumps')
    for(const x of [-8.13,-.72]){
      box(x,.02,0,.234,.044,9.592,metal)
      for(let i=0;i<46;i++)box(x,.046,i*.206-4.634,.181,.021,.041,iron)
    }
    controlRoom=true
    at(3.889,0,.658,0,addControlRoom)
    controlRoom=false
    person(-4.437,3.087,1.26,white,true)
  }
  function addControlRoom(){
    asset('scada')
    at(2.88,2.2,.68,-pi/2,()=>{
      sign('TKN Beverage Factory -',0,.11,.036,1.86,.22,'#303135',white)
      sign('SCADA Control Room',0,-.11,.036,2,.22,'#303135',white)
    })
    // Sample the five screen faces from the original 1672 × 941 room photograph.
    const hmi=new T.MeshBasicMaterial({map:scadaPhoto})
    function screen(x,y,z,w,[left,top,right,bottom],tilt=0){
      const plane=new T.PlaneGeometry()
      const uv=plane.attributes.uv
      for(let i=0;i<uv.count;i++){
        const u=left+uv.getX(i)*(right-left), v=bottom-uv.getY(i)*(bottom-top)
        uv.setXY(i,u/1672,1-v/941)
      }
      const h=w*(bottom-top)/(right-left), rot=[-tilt,0,0]
      // The bezel is already in the Blender mesh.
      part(plane,x,y+.034*Math.sin(tilt),z+.034*Math.cos(tilt),w,h,1,'#ffffff',hmi,rot)
    }
    screen(0,2.33,-2.09,5,[376,176,1438,448])
    const panels=[[430,505,617,592],[634,504,815,608],[955,503,1134,608],[1158,503,1352,592]]
    for(const s of [-1,1])at(s*1.32,0,-.5,-s*.1,()=>{
      for(const j of [-1,1])screen(.592*j,1.43,-.21,1.095,panels[(s+1)+(j+1)/2],.18)
      ao(0,1.26,1.62,1.6,.154)
    })
  }
  function cabinet(x,z,h=1.68,w=1.1,c=pale) {
    box(x,h*.5,z,w,h,.72,c)
    for(let j=0;j<4;j++){
      box(x,h*(j+.5)/4,z+.372,w-.08,h/4-.042,.036,trim)
      box(x,h*(j+.62)/4,z+.397,.31,.054,.039,iron)
    }
  }
  function bench(x,z,w) {
    at(x,0,z,0,()=>{
      ao(0,0,w*1.21,2.21)
      box(0,.612,0,w,1.186,1,iron)
      for(const s of [-1,1])cabinet(s*(w*.5-.56),.145,1.205,.92,'#566f87')
      box(0,1.236,0,w+.145,.156,1.236,wood)
      box(0,2.208,-.503,w,1.742,.141,'#52647a')
      for(let i=0;i<w*3-1;i++){
        const u=-w/2+.3+i*.325
        box(u,2.255,-.39,.077,.585,.081,pale)
        if(i%3===0)box(u,2.54,-.39,.28,.142,.121,metal)
        else drum(u,2.54,-.39,.114,.091,trim,flat,[pi/2,0,0])
        box(u,1.997,-.39,.128,.295,.123,i%2===0?orange:'#ffcb30')
      }
      box(0,3.1,-.41,w,.1,.3,'#ffc22f')
      for(let i=0;i<3;i++)box(w*.32-i*.373,1.451,.09,.338,.3,.52,['#2182df','#f5b009',orange][i])
      box(-w*.33,1.44,.263,.66,.26,.35,metal)
      box(-w*.33,1.61,.273,.337,.103,.535,iron)
    })
  }
  function shop(){
    bench(0,-3.29,5.12)
    at(-2.3,0,.52,pi/2,()=>bench(0,0,3.63))
    at(1.47,0,.61,0,()=>{
      cabinet(0,0,1.068,2.18,orange)
      box(0,1.144,0,2.39,.158,1.31,wood)
      box(.39,1.365,0,.87,.29,.6,iron)
      box(.62,1.983,-.05,.223,1.16,.215,metal)
      soft(.395,2.526,-.05,.85,.526,.626,'#f5a91b')
      drum(.185,2.04,0,.072,.54,iron)
      drum(.185,2.54,.301,.104,.11,'#fa3525',flat,[pi/2,0,0])
    })
    person(-.123,-1.88,pi,'#4968a0',true)
    cabinet(2.048,3,1.429,1.397,'#e36920')
    box(2.04,1.538,3,1.42,.23,.739,orange)
    for(let j=0;j<2;j++){
      const x=-1.98+j*1.42
      drum(x,.037,3.267,.38,.066,black)
      drum(x,.327,3.267,.077,.627,iron)
      drum(x,.708,3.267,.38,.171,'#f5a51b')
    }
  }

  function chair(x,z,c) {
    ao(x,z,1.74,1.59)
    drum(x,.252,z,.074,.46,iron)
    for(let i=0;i<5;i++)at(x,0,z,i*pi*.4,()=>{
      box(0,.114,.18,.071,.064,.446,iron)
      sphere(0,.073,.372,.137,.137,.137,black)
    })
    soft(x,.522,z,.823,.17,.785,c,.08)
    soft(x,1.03,z-.39,.821,.972,.166,c,.08)
    for(const s of [-1,1]){
      box(x+s*.417,.68,z,.051,.345,.058,iron)
      box(x+s*.417,.836,z,.085,.081,.453,iron)
    }
  }
  function desk(x,z,yaw,c,staff=false,top=white) {
    at(x,0,z,yaw,()=>{
      ao(0,0,3.15,1.9)
      for(const a of [-1,1]){
        box(a*1.116,.456,0,.108,.91,1,white)
        box(a*1.116,.06,0,.162,.12,1,metal)
      }
      box(0,.584,-.399,2.2,.487,.064,pale)
      soft(0,.945,0,2.56,.136,1.15,top,.044)
      monitor(-.126,1.017,-.216,1.172)
      box(-.131,1.037,.266,.806,.052,.273,iron)
      sphere(.483,1.062,.32,.14,.113,.219,iron)
      drum(-.991,1.148,.108,.107,.264,c)
      for(let i=0;i<3;i++)box(.918,1.037+.044*i,-.04,.411,.042,.612,i===1?c:white)
      at(0,0,1.109,pi+rand()*.42-.21,()=>{
        chair(0,0,c)
        if(staff)person(0,0,0,staff,false,true)
      })
    })
  }
  function files(x,z,w,c){
    box(x,1.063,z,w,2.126,.645,white)
    for(let j=0;j<3;j++){
      box(x,.487+j*.656,z+.33,w-.15,.56,.03,metal)
      for(let i=0;i<(w-.41)*4.3;i++){
        const xx=x-w/2+.23+i*.224
        const y=.468+j*.656
        box(xx,y,z+.285,.196,.526,.252,[c,iron,trim,pale,c][Math.floor(rand()*5)])
        box(xx,y-.067,z+.415,.114,.072,.023,white)
      }
    }
  }
  function procurement(c){
    files(-2.131,-3.48,2.632,c)
    files(.252,-3.48,1.995,c)
    plant(3.12,-3.24,1.26)
    for(const j of [-1,1]){
      desk(-1.86,j*1.42,pi/2,c,j<0?'#ed926a':false,wood)
      desk(1.86,j*1.42,-pi/2,c,j>0?'#6c55cb':false,wood)
    }
    plant(-3.42,3.12)
    cabinet(2.64,3.384,1.2,1.5)
    carton(2.61,1.2,3.38,.713,.486,.5)
  }
  function meeting(c){
    const oak='#deb987', walnut='#9c6746', ink='#20394a', fabric='#266680'
    soft(0,.021,0,7.92,.026,5.32,'#97afb9',.012)
    soft(0,.036,0,7.76,.012,5.16,'#cbdbdd',.006)
    // Slatted acoustic wall, presentation display and camera.
    box(0,2.04,-4.092,6.62,4.06,.134,walnut)
    for(let i=-23;i<=23;i++)box(i*.141,2.04,-3.983,.109,4.08,.093,i%3?oak:'#d2aa7c')
    soft(0,2.46,-3.84,4.2,2.421,.167,ink,.07)
    const presentation=texture('meeting-display',1024,576,(g,w,h)=>{
      g.fillStyle='#12354b';g.fillRect(0,0,w,h)
      for(let j=0;j<3;j++){
        g.fillStyle=['#1d5466','#177982','#28a69f'][j]
        g.beginPath();g.moveTo(0,h)
        for(let i=0;i<=w;i+=4)g.lineTo(i,445+44*j+46*Math.sin(i*.006+j*.79)-i*.055)
        g.lineTo(w,h);g.fill()
      }
      g.textAlign='center';g.fillStyle=white;g.font='bold 84px Arial'
      g.fillText('TKN Beverage Factory',w/2,271,w*.94)
      g.fillStyle='#66dad2';g.fillRect(w/2-66,316,132,8)
    })
    placard(0,2.46,-3.748,4.04,2.272,presentation)
    soft(0,1.135,-3.752,1.13,.139,.145,ink,.055)
    drum(0,1.135,-3.668,.052,.035,metal,steel,[pi/2,0,0])
    soft(0,.476,-3.55,5.9,.742,.687,white,.04)
    soft(0,.884,-3.55,5.98,.082,.735,oak,.029)
    for(const x of [-1.475,0,1.475])box(x,.476,-3.199,.021,.729,.014,metal)
    for(const s of [-1,1]){
      plant(s*3.676,-3.303,1.22)
      box(s*1.68,.467,0,.25,.852,1.335,ink)
      soft(s*1.68,.089,0,.67,.093,1.435,ink,.043)
    }
    // Rounded conference table. Each place setting uses the chair's local axes.
    const shape=new T.Shape()
    shape.moveTo(-2.26,-.96).lineTo(2.26,-.96)
    shape.quadraticCurveTo(2.78,-.96,2.78,-.44).lineTo(2.78,.44)
    shape.quadraticCurveTo(2.78,.96,2.26,.96).lineTo(-2.26,.96)
    shape.quadraticCurveTo(-2.78,.96,-2.78,.44).lineTo(-2.78,-.44)
    shape.quadraticCurveTo(-2.78,-.96,-2.26,-.96)
    const top=new T.ExtrudeGeometry(shape,{depth:.082,bevelThickness:.029,bevelSize:.025,bevelSegments:3})
    part(top,0,.918,0,1,1,1,oak,flat,[-pi/2,0,0])
    soft(0,.872,0,5.255,.076,1.833,walnut,.037)
    soft(0,1.045,0,2.58,.032,.243,walnut,.014)
    for(const x of [-.923,.923])soft(x,1.066,0,.514,.026,.158,ink,.011)
    drum(0,1.105,0,.228,.105,ink)
    drum(0,1.16,0,.156,.012,'#6de3ce',lit)
    drum(0,1.169,0,.129,.011,ink)
    for(const [x,z,yaw] of meetingSeats)at(x,0,z,yaw,()=>{
      chair(0,0,fabric)
      soft(0,1.04,-.476,.695,.813,.038,c,.016)
      const reach=z===0?.786:.956
      box(0,1.038,reach,.369,.018,.445,white)
      box(-.154,1.05,reach,.032,.009,.446,c)
      box(.242,1.047,reach,.028,.033,.354,ink)
    })
    // Two glass leaves frame an open entry on the right.
    for(const [x,w] of [[-1.255,6.28],[3.86,1.07]]){
      box(x,1.27,4.11,w,2.5,.051,'#b4dce3',glass)
      box(x,.085,4.11,w,.117,.098,metal)
      box(x,1.016,4.11,w,.064,.058,white)
      box(x,2.52,4.11,w,.06,.081,metal)
    }
    for(const x of [-2.303,-.209,1.885,3.325])box(x,1.27,4.11,.052,2.52,.083,metal)
    box(1.721,1.116,4.19,.045,.588,.049,ink)
    box(-3.344,1.564,4.158,1.832,.554,.057,ink)
    sign('@meeting',-3.344,1.568,4.197,1.724,.328,white,ink)
  }
  function reception(){
    inLobby=true
    for(const name of lobby.keys())asset(name)
    ao(0,-.775,5.68,2.12,.035)
    for(const s of [-1,1]){
      ao(s*3.58,.69,1.79,4.18,.066)
      ao(s*2.39,.92,1.08,1.08,.066)
      ao(s*3.406,-1.904,1.39,1.39,.036)
      ao(s*3.695,2.85,.89,.89,.036)
    }
    inLobby=false
  }
  function finance(c){
    for(const x of [-3.36,-2.173,-.986,.201])cabinet(x,-2.946,1.89,1.157)
    files(2.251,-2.964,2.66,c)
    for(const x of [-1.893,1.893]){
      box(x,1.072,.364,2.814,1.255,.095,c)
      desk(x,-.304,pi,c,x>0?'#20496c':false)
      desk(x,1.034,0,c,x<0?'#299293':false)
    }
    plant(-3.59,2.84,1.15);plant(3.54,2.84,.99)
  }
  function it(c){
    for(const s of [-1,1])cabinet(3.787*s,-.668,1.158,.903)
    for(let i=0;i<5;i++){
      const x=(i-2)*1.29
      soft(x,1.575,-2.43,1.184,3.15,1.275,iron,.05)
      for(let j=0;j<10;j++){
        const y=.294+j*.281
        box(x,y,-1.78,1.028,.229,.045,'#48576a')
        for(let k=0;k<6;k++)box(x-.395+k*.081,y,-1.75,.046,.133,.024,black)
        for(let k=0;k<3;k++) {
          const pos=v(x+.189+k*.128,y,-1.746).applyMatrix4(local)
          lights.push({matrix:new T.Matrix4().makeScale(.062,.062,.03).setPosition(pos),
            color:new T.Color(k===2?'#53f6ff':'#00e5bf'),k:rand()*7})
        }
      }
      for(let j=0;j<6;j++)box(x,3.159,-2.84+j*.146,.842,.02,.073,iron)
    }
    for(const x of [-1.739,1.739]){
      desk(x,.646,0,c,x<0?'#3c5b85':false)
      monitor(x+.786,1.022,.397,.572,'scada')
      box(x-1.49,.434,.562,.432,.858,.929,iron)
      box(x-1.49,.656,1.033,.216,.047,.028,'#0afaff',lit)
    }
    plant(3.121,2.788,1.1)
  }


  function wall(x,z,length,h,c,angle=0) {
    at(x,0,z,angle,()=>{
      box(0,h/2,0,length,h,.21,white)
      box(0,.14,0,length,.23,.235,metal)
      box(0,h-.253,0,length,.162,.231,c)
      box(0,h+.033,0,length+.041,.071,.26,trim)
    })
  }
  function windowWall(x,z,length,h,c,angle=0) {
    at(x,0,z,angle,()=>{
      box(0,.27,0,length,.513,.245,white)
      box(0,.526,0,length,.066,.226,c)
      box(0,h*.5+.256,0,length,h-.5,.073,teal,glass)
      box(0,h,0,length+.054,.078,.165,white)
      const n=Math.ceil(length/1.64)
      for(let i=0;i<=n;i++)box(length*(i/n-.5),h/2,0,.077,h,.125,iron)
    })
  }
  function hr(){
    for(const x of [-16.1,-13.5,-10.9]){
      desk(x,-1.83,0,teal)
      desk(x,2.29,pi,teal)
    }
    files(-13.5,-3.39,6.78,teal)
    at(2.88,0,-.078,0,reception)
    windowWall(-1.65,-.803,5.61,1.69,teal,pi/2)
    for(const s of [-1,1]){
      desk(-5.36+s*1.665,-1.95,0,teal,s===1?iron:white,wood)
      desk(-5.62+s*1.565,2.33,pi,teal)
      // Two compact workstations along the east window, outside the visitor aisle.
      at(8.357,0,s*1.656,-pi/2,()=>{
        soft(0,.87,0,2.56,.103,.819,wood,.041)
        for(const k of [-1,1])box(k*1.152,.421,0,.092,.842,.746,white)
        monitor(0,.923,-.182,.974)
        box(0,.941,.239,.64,.037,.216,iron)
        at(0,0,.853,pi,()=>{
          chair(0,0,teal)
          if(s<0)person(0,0,0,white,false,true)
        })
      })
    }
    files(-5.52,-3.391,3.358,teal)
    plant(-8.107,.75,1.293)
    at(-2.035,0,2.828,pi/2,()=>{
      for(const x of [-.626,.626]){
        soft(x,.599,0,.313,1.185,1.395,metal,.084,steel)
        box(x,1.183,.214,.224,.077,.572,iron)
        box(x,1.232,.22,.16,.032,.182,'#32efbf',lit)
      }
      for(let i=0;i<3;i++)pipe([-.459,.773,0],[.31,.773+.4*Math.sin(i*2*pi/3),.4*Math.cos(i*2*pi/3)],.05,iron)
    })
  }
  function engineering(){
    at(13.5,0,.352,0,shop)
    at(-4.87,0,.352,0,shop)
    for(const x of [.46,2.075,3.69]){
      soft(x,1.569,-2.818,1.567,3.126,1.12,white)
      box(x,1.628,-2.242,1.346,2.87,.047,metal)
      box(x,2.032,-2.174,.876,.708,.104,iron)
      box(x,2.032,-2.114,.722,.556,.043,'#20b9bc',lit)
      sign('PLC',x,2.735,-2.195,.947,.311,white,iron)
      for(let j=0;j<3;j++)drum(x-.295+j*.29,1.376,-2.169,.083,.116,[emerald,orange,'#d93025'][j],lit,[pi/2,0,0])
      for(let j=0;j<4;j++)box(x,.507+j*.124,-2.207,.868,.039,.044,iron)
    }
    for(let j=0;j<3;j++){
      const x=1.063+j*2.57
      box(x,.159,1.205,1.846,.277,2.854,iron)
      drum(x,.957,1.69,.621,1.45,teal,steel,[pi/2,0,0])
      for(let i=0;i<7;i++)drum(x,.957,1.232+i*.135,.659,.044,metal,steel,[pi/2,0,0])
      drum(x,.957,.529,.717,.804,metal,steel,[pi/2,0,0])
      pipe([x,1,.487],[x,2.429,.487],.145,metal)
      pipe([x,2.429,.487],[8.396,2.429,.487],.145,metal)
      drum(x,1.892,.487,.279,.112,'#d93025')
      pipe([x,.94,2.41],[x,.94,2.658],.284,iron)
    }
    bench(6.574,-2.867,3.184)
  }

  function penthouse(){
    for(let i=0;i<6;i++){
      const x=[-11.85,-5.845,-.559,3.688,7.936,12.236][i]
      const key=['chairman','ceo','cfo','cmo','cto','director'][i]
      at(x,0,i<2?-.545:.204,0,()=>{
        const w=i===0?5.97:i===1?5.59:4.044
        if(i<2){
          for(let j=0;j<14;j++)box(-2.31+j*.356,1.921,-3.188,.29,3.816,.132,wood)
          windowWall(w/2-.134,-.708,5.42,2.761,teal,pi/2)
          plant(-2.167,-2.175,1.362)
          files(1.61,-2.572,1.865,iron)
        }
        box(0,2.751,-2.994,w*.743,.864,.179,iron)
        sign('@'+key,0,2.751,-2.895,w*.695,.67,white,iron)
        at(0,0,.36,pi,()=>desk(0,0,0,iron,iron,wood))
        if(i<2){
          for(const s of [-1,1])chair(s*.823,1.864,teal)
        }else{
          cabinet(1.472,-2.577,1.342,1.095)
          plant(-1.441,-2.607,.994)
          monitor(-.45,1.072,-2.44,1.567,'scada')
          box(-.44,.542,-2.524,1.709,1.028,.613,iron)
        }
      })
    }
    for(let i=0;i<4;i++){
      const x=-.54+i*4.245
      soft(x,1.035,2.268,3.933,.155,.844,wood)
      box(x,.524,2.524,3.817,1.016,.151,iron)
      at(x,1.068,2.345,0,()=>monitor(0,0,0,1.359,'scada'))
    }
    person(1.527,1.681,.28,iron)
    person(9.987,1.701,-.35,iron)
    plant(-14.247,2.513,1.342)
    plant(14.164,2.558,1.341)
    for(const x of [-15,15])windowWall(x,.12,7.75,2.48,teal,pi/2)
    windowWall(0,3.884,30,1.504,teal)
    wall(0,-3.895,30,3.826,teal)
    box(0,3.884,-3.847,30.28,.24,.394,iron)
  }

  // Cutaway structure, glazing and planted approach.
  const road=addRoad(floors[0],{at,box,soft,drum,ao,sign,signTexture,placard,animateGroup,paint,fixture,halo,lightPool,glow})
  for(const x of [-22.5,-13.5,-4.5,4.5,13.5,22.5]){
    workLight(x,4.92,-7.5,'#fff0ce',10.5,8.9)
    strip(x,5.72,-13.32,6.5,'#fff0ce')
    workLight(x,5.86,.31,'#dcf5ff',14.5,10.5)
    workLight(x,4.63,10.76,x<0?'#ffe0b0':'#ffefd5',11.2,9.8)
  }
  soft(0,-.605,1,57.76,.775,31.58,'#b7c6d4',.32)
  soft(0,-.317,1,58,.486,31.8,white,.22)
  box(0,-.068,1,57.68,.016,31.54,trim)
  for(let x=-28;x<=28;x++)box(x,-.052,14.775,.019,.011,3.811,'#aebec9')
  for(let z=13;z<=16;z++)box(0,-.052,z,57.6,.012,.018,'#aebec9')
  for(const s of [-1,1])planter(s*28,-.345,27.74,pi/2,[[-11,1.203],[-5,.908],[2,1.08],[8,.868],[12,1.248]])
  planter(-14.21,15.986,10.489,0,[[-3.8,1.155],[2.7,.869]])
  planter(8.126,15.986,22.62,0,[[-9.37,.843],[5.89,.997],[9.746,1.113]])
  for(let i=0;i<3;i++)box(-6.125,-.244-i*.27,16.86+.371*i,5.11,.29,.676,white)
  for(const x of [-8.901,-3.363])for(const z of [13.814,15.086,16.359]){
    drum(x,.314,z,.094,.691,iron)
    drum(x,.52,z,.096,.142,'#fce6ab',fixture)
    halo(x,.545,z,1.36,'#ffc067')
    lightPool(x,-.033,z,2.15,2.15,'#ffc477')
  }
  soft(5.49,.997,15.364,10.641,1.954,.528,iron,.086)
  sign('TKN',2.799,1.118,15.636,3.5,1.465,white,iron)
  sign('BEVERAGE FACTORY',7.36,1.122,15.636,5.365,.866,white,iron)
  box(5.526,.369,15.629,9.752,.072,.04,'#24d8ca',lit)
  person(-6.629,14.728,pi-.2,iron)
  for(const x of [-8.989,-3.189]){
    box(x,1.62,13.16,.168,3.239,.207,iron)
    box(x,1.447,13.182,1.297,2.88,.079,teal,glass)
  }
  box(-6.084,3.279,13.231,6.276,.574,1.043,iron)
  strip(-6.084,2.999,13.751,5.94,'#ffecb8')
  lightPool(-6.084,-.033,14.8,5.64,4.85,'#ffd48a')
  sign('TKN',-6.078,3.261,13.775,2.288,.545,white,iron)
  for(const x of [-15.695,16.291])plant(x,13.751,1.427)
  soft(0,-.109,-.25,54.43,.22,26.89,white)
  wall(0,-13.59,54,5.957,teal)
  for(const x of [-27,27]){
    wall(x,-9.539,8.092,3.554,teal,pi/2)
    windowWall(x,0,10.809,1.661,teal,pi/2)
    windowWall(x,9.105,7.746,1.574,teal,pi/2)
  }
  windowWall(-18.004,13,17.943,1.439,teal)
  windowWall(11.904,13,30.098,1.388,teal)
  for(const z of [-.066,9.076])windowWall(0,z,z<1?10.688:7.739,1.614,teal,pi/2)
  for(const x of [-22.5,-13.58,-4.312,4.309,13.583,22.5])wall(x,5.3,8.188,.777,teal)
  for(const x of [-26.876,-17.876,-8.877,.078,9.055,17.876,26.876])for(const z of [-13.405,-5.665]){
    box(x,3.146,z,.38,6.296,.38,iron)
    box(x,.497,z,.473,.982,.472,metal)
    for(let j=0;j<3;j++)box(x,.338+j*.235,z,.486,.108,.479,orange)
  }

  const rooms=[warehouse,packing,mixing,engineering,procurement,hr,finance,it,meeting]
  for(const d of spaces){
    level=d.level;room=d.id
    const w=d.width,l=d.depth,c=d.color
    at(d.x,0,d.z,0,()=>{
      box(0,-.033,0,w-.015,.076,l-.015,trim)
      for(const s of [-1,1]){
        box(s*(w/2-.31),.009,0,.072,.006,l-.54,c)
        box(0,.009,s*(l/2-.27),w-.546,.006,.072,c)
      }
      if(level===1){
        at(d.equipmentX-d.x,0,0,0,()=>rooms[room](c))
        if(room===1||room===2){
          for(const x of [-7.546,7.546])box(x,.014,4.847,1.6,.009,.083,orange)
        }
      }else{
        rooms[room](room===7?iron:c)
        if(d!==mezzanine.at(-1))windowWall(w/2,0,l-.019,2.381,teal,pi/2)
        if(d!==meetingRoom)windowWall(0,4.112,w-.087,1.323,teal)
      }
    })
  }
  room=-1
  for(level=2;level<=3;level++){
    const f=levels[level-1]
    at(0,0,f.z,0,()=>{
      const w=f.width,z=f.depth/2
      soft(0,-.356,0,w,.68,f.depth,white,.109)
      box(0,-.424,z,w-.13,.469,.086,iron)
      box(0,-.67,z,w-.099,.059,.091,teal)
      for(const s of [-1,1]){
        box(s*(w/2-.293),1.903,-z+.257,.306,3.9,.307,iron)
        box(s*(w/2-.015),-.421,0,.08,.468,f.depth,iron)
      }
      if(level===2){
        for(const {x,width,name} of mezzanine){
          const color=name==='it'?'#8ee6ff':'#fff1d7'
          workLight(x,4.6,.47,color,14,10.4)
          strip(x,4.32,-4.112,width-.85,color)
        }
        for(const {x,width} of mezzanine.slice(1))for(const u of [-3.818,3.991]){
          box(x-width/2,2.542,u,.262,5.101,.279,iron)
        }
        wall(0,-4.29,36,4.943,teal)
        for(const x of [-18,18])windowWall(x,0,8.487,2.566,teal,pi/2)
      }else{
        for(const x of [-11.6,-4.2,3.5,11.4]){
          workLight(x,4.35,.52,'#ffdfaa',10.2,8.75)
          strip(x,3.64,-3.556,5.29,'#ffdfaa')
        }
        box(0,-.064,0,30.226,.132,7.96,'#e6d8c7')
        penthouse()
      }
      sign(level===2?'@mezzanine':'@bridge',0,-.414,z+.053,7.235,.452,white,iron)
      sign('L'+level,-w/2+1.144,-.414,z+.053,1.338,.452,white,iron)
    })
  }
  const envelope=new T.Group()
  envelope.name='Factory exterior'
  envelope.visible=false
  floors[0].add(envelope)
  level=1
  exterior=true
  addEnvelope({box,drum,at,sign,fixture})
  const pickables=[]
  const dynamic=[]
  const matrix=new T.Matrix4()
  for(const {shape,mat,items,level,exterior} of batches.values()){
    const mesh=new T.InstancedMesh(shape,mat,items.length)
    items.forEach(({matrix,color},i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,new T.Color(color))
    })
    const moving=!!items[0].motion
    const packing=items[0].room===1
    mesh.userData.packing=packing
    mesh.userData.hr=items[0].room===5
    mesh.userData.reception=items[0].inLobby
    mesh.userData.scada=items[0].controlRoom
    mesh.userData.cip=shape.name.startsWith('TKN/cip')||shape.name.startsWith('TKN/drainPump/')
    if(mesh.userData.cip){
      const key=shape.name.split('/')[1]
      for(const [stage,parts] of Object.entries(cipStages))
        mesh.userData[stage]=key==='cip'||parts.some(part=>key==='cip'+part)
    }
    mesh.userData.washOnly=shape===mixer.outline.geometry||shape===mixer.parts.rotor||shape.name.startsWith('TKN/washJets/')
    if(mesh.userData.washOnly)mesh.visible=false
    mesh.userData.spraySupply=mesh.userData.washOnly||mesh.userData.cip||shape===mixer.parts.frame||
      shape.name.startsWith('spray_')||shape.name.startsWith('TKN/spray')
    mesh.userData.pumps=shape.name.startsWith('TKN/pumps/')||shape.name.startsWith('TKN/headers/')
    mesh.castShadow=!moving&&!mat.transparent&&!mat.isMeshBasicMaterial
    mesh.receiveShadow=mat===flat||mat===steel||((packing||shape.name.startsWith('TKN/'))&&mat.isMeshStandardMaterial&&!mat.transparent)
    if(moving){
      mesh.frustumCulled=false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      dynamic.push({mesh,items})
    }
    if((!moving&&mesh.receiveShadow&&!exterior)||packing){
      mesh.userData.rooms=items.map(item=>item.room)
      if(items.some(item=>item.controlRoom))mesh.userData.controlRoom=items.map(item=>item.controlRoom)
      mesh.userData.level=level
      pickables.push(mesh)
    }
    const group=exterior?envelope:floors[level-1]
    group.add(mesh)
  }
  const leds=new T.InstancedMesh(cube,lit,lights.length)
  const off=new T.Color('#293746')
  lights.forEach(({matrix},i)=>leds.setMatrixAt(i,matrix))
  floors[1].add(leds)
  // Temporarily cut away surrounding departments without changing the
  // visibility state of the road, logistics envelope or lighting controls.
  const context=floors[0].children.filter(o=>!o.isLight&&o!==envelope)
  const hidden=new Set()
  return {
    floors,pickables,setLights,mixer,estate,tiltSigns:road.tiltSigns,
    focusProduction(section){
      for(const o of hidden)o.visible=true
      hidden.clear()
      for(const o of context)if(o.userData.washOnly)o.visible=section==='spraySupply'
      if(section){
        for(const o of context){
          // Cut away the HR monitor wall in front of the sump.
          const obstructs=section==='drainPump'?o.userData.hr:!o.userData[section]
          if(o.visible&&obstructs){o.visible=false;hidden.add(o)}
        }
      }
    },
    translate(tr){for(const update of signs)update(tr)},
    animate(t,minutes=null){
      envelope.visible=minutes!==null
      mixer.animate(t)
      estate.animate(t)
      const jobs=road.update(minutes??t,minutes!==null)
      telemetry(t)
      for(const motion of motions){
        motion.update(motion.matrix,t)
        motion.matrix.premultiply(motion.frame)
      }
      for(const {mesh,items} of dynamic){
        items.forEach((item,i)=>mesh.setMatrixAt(i,matrix.multiplyMatrices(item.motion.matrix,item.matrix)))
        mesh.instanceMatrix.needsUpdate=true
        if(mesh.userData.packing)mesh.boundingSphere=null
      }
      lights.forEach(({k,color},i)=>leds.setColorAt(i,Math.sin(t*(3.3+k)+k*18)>-.48?color:off))
      leds.instanceColor.needsUpdate=true
      return jobs
    }
  }
}


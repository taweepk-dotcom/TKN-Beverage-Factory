import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {makeDriver,signalAt,signalCycle} from './traffic.js'
import {buildFreight} from './freight.js'

// All distances are in the same local coordinates as L1. The four bends
// share centres so lane widths and vehicle paths stay concentric.
const halfX = 26, halfZ = 13.5, centerZ = 1
const inner = 4.7, shoulder = .34, lane = 2.4
const firstEdge = inner + shoulder
const center = firstEdge + 2 * lane
const outer = firstEdge + 4 * lane + shoulder
const sidewalk = 1.2
const rim = outer + sidewalk
const surface = -.805
const crossing = -6.125
const quarter = Math.PI / 2
const white = '#f6f8f7', navy = '#19364b'
const lengths = [2*halfZ, 2*halfX, 2*halfZ, 2*halfX]
const corners = [[halfX,halfZ],[-halfX,halfZ],[-halfX,-halfZ],[halfX,-halfZ]]
const perimeter = r => 4*(halfX+halfZ) + 2*Math.PI*r
// The approach shares the loop's lane and shoulder widths. Both kerb
// returns and the turning vehicles are concentric at each corner.
const roadHalf=2*lane+shoulder
const turnRadius=3.4
const turnX=-halfX-outer-turnRadius, turnZ=roadHalf+turnRadius
export const cityEnd=turnX-14.5
export const roadEast=halfX+rim
const cityLine=turnX-.45, loopLine=turnZ+.35

// A distance along the lane gives the same speed on a curve as on a straight.
export function lanePose(index, distance){
  const r = firstEdge + (index + .5)*lane
  const direction = index < 2 ? -1 : 1
  const total = perimeter(r)
  let s = ((direction * distance) % total + total) % total
  for(let i=0;i<4;i++){
    const [cx,cz] = corners[i]
    s -= lengths[i]
    if(s <= r*quarter || i===3){
      const angle = i*quarter + Math.max(s,0)/r
      const u = Math.cos(angle), v = Math.sin(angle)
      const straight = Math.min(0,s)
      return {
        x:cx + r*u - straight*v,
        z:centerZ + cz + r*v + straight*u,
        yaw:-angle + (direction<0 ? Math.PI : 0)
      }
    }
    s -= r*quarter
  }
}

// Traffic in the outermost lane comes from the city, completes a circuit
// and turns back. Through traffic in the other three lanes stays on the loop.
const outerLane=firstEdge+3.5*lane
const arcRadius=turnZ-1.5*lane
const approach=turnX-cityEnd
const arcLength=arcRadius*quarter
const circuit=perimeter(outerLane)-2*turnZ
export const cityRouteLength=2*(approach+arcLength)+circuit
export function cityPose(distance){
  const s=((distance%cityRouteLength)+cityRouteLength)%cityRouteLength
  const returning=s>cityRouteLength/2
  const fromEnd=returning?cityRouteLength-s:s
  const side=returning?1:-1
  if(fromEnd<approach){
    // Ease the vehicle into the cut edge of the architectural model.
    const t=Math.min(1,fromEnd/3.5)
    return {x:cityEnd+fromEnd,z:centerZ+side*1.5*lane,yaw:-side*quarter,scale:t*t*(3-2*t)}
  }
  if(fromEnd<approach+arcLength){
    const a=(fromEnd-approach)/arcRadius
    return {x:turnX+arcRadius*Math.sin(a),z:centerZ+side*(turnZ-arcRadius*Math.cos(a)),
      yaw:-side*(quarter+a),scale:1}
  }
  const westMid=perimeter(outerLane)/2+halfZ
  return {...lanePose(3,westMid+turnZ+s-approach-arcLength),scale:1}
}

export function createTraffic(freight=false){
  const vehicles=[]
  // One independent lane per through vehicle. The stop position includes
  // the distance from the pivot to the bumper plus half a metre of space.
  function through(index,offset,speed,body,van=false){
    const length=perimeter(firstEdge+(index+.5)*lane)
    const west=length/2+(index<2?-halfZ:halfZ)
    const bumper=van?2.09:1.8
    const stop={approach:'perimeter',distance:west-loopLine-bumper-.5,gap:.5}
    // The two adjacent through lanes clear the junction in the middle
    // perimeter phase, between the two right-turning truck movements.
    const drive=makeDriver([stop],length,speed,freight?stop.distance-speed*28:offset)
    vehicles.push({body,van,pose:t=>lanePose(index,drive(t))})
  }
  if(!freight)through(0,43,3.85,'#f4f5f6')
  through(1,5,3.6,'#0e7c86',true)
  through(2,67,4.05,'#e69032')

  // The turning route meets two signals per trip, on different approaches.
  const stops=[
    {approach:'city',distance:cityLine-cityEnd-2.3,gap:.5},
    {approach:'perimeter',distance:cityRouteLength-approach-arcLength-(loopLine-turnZ)-2.3,gap:.5}
  ]
  for(const [i,body] of ['#d14536','#3786b7','#d9e4ee'].entries()){
    const drive=makeDriver(stops,cityRouteLength,5.25,4.1,-i*signalCycle)
    vehicles.push({body,pose:t=>cityPose(drive(t))})
  }
  return vehicles
}

// The inner City approach turns right into lane 0. At the north wall
// trucks pull off into the warehouse apron, then rejoin for the west exit.
const r=firstEdge+.5*lane, west=-halfX-r, bend=7.5
const straight=west-bend-cityEnd, turn=bend*quarter
const entry=straight+turn, exit=entry+perimeter(r)-2*bend+lane+lane*quarter
const north=entry+halfZ-bend+lane/2+3*r*quarter+2*halfX+2*halfZ
export const truckRoad={
  startLine:cityLine-cityEnd, dock:north+halfX+2.45,
  endLine:exit-(loopLine-bend+lane/2), end:exit+turn+straight-lane,
  pose(s){
    if(s<entry||s>exit){
      const sign=s<entry?-1:1
      const d=sign<0?s:this.end-s
      const run=sign<0?straight:straight-lane
      const a=Math.max(0,d-run)/bend
      return {x:cityEnd+Math.min(d,run)+bend*Math.sin(a),
        z:centerZ+sign*(lane/2-bend*(1-Math.cos(a))),yaw:-sign*(quarter-a)}
    }
    const u=s-north
    if(u<0)return lanePose(0,perimeter(r)/2-halfZ+bend-lane/2+s-entry)
    // Merge into the right-hand lane before the bend and the turn arrows.
    if(u>=2*halfX)return lanePose(1,perimeter(r+lane)/2-halfZ-bend+lane/2+s-exit)
    const leaving=u>halfX+2.45
    const span=leaving?14:11
    const f=Math.min(1,(leaving?2*halfX-u:u)/span)
    const shift=leaving?lane:0
    const slope=(leaving?-1:1)*(2.62+shift)*6*f*(1-f)/span
    return {x:halfX-u,z:centerZ-halfZ-r-shift+(2.62+shift)*f*f*(3-2*f),yaw:-quarter+Math.atan(slope)}
  }
}

// Project the actual curved outline when fitting the camera. A rectangular
// bounding box would reserve space for four empty corners.
export const roadOutline = corners.flatMap(([x,z],i)=>
  Array.from({length:17},(_,j)=>{
    const a=(i+j/16)*quarter
    return [x+rim*Math.cos(a),-1.04,centerZ+z+rim*Math.sin(a)]
  })).concat([-1,1].map(side=>[cityEnd,-1.04,centerZ+side*(roadHalf+sidewalk)]))
export const roadNorth = centerZ-halfZ-rim

function loop(radius){
  const path = new T.Shape()
  for(let i=0;i<4;i++){
    const [x,z]=corners[i]
    path.absarc(x,z,radius,i*quarter,(i+1)*quarter,false)
    // Extrusion rotates positive shape Y toward world north (-Z).
    if(i===0){
      path.lineTo(9,halfZ+2.31)
      path.lineTo(-9,halfZ+2.31)
      path.lineTo(-halfX,halfZ+radius)
    }
  }
  path.closePath()
  return path
}

// Follow the outside from one edge of the city road around the whole
// factory to the other. Reverse the inner contour to leave the mouth open.
function outline(path,offset,reverse=false){
  const r=outer+offset, bend=turnRadius-offset
  const side=reverse?1:-1
  path.lineTo(turnX,side*(roadHalf+offset))
  path.absarc(turnX,side*turnZ,bend,-side*quarter,0,!reverse)
  for(const i of (reverse?[1,0,3,2]:[2,3,0,1])){
    const [x,z]=corners[i]
    const start=i*quarter, end=start+quarter
    path.absarc(x,z,r,reverse?end:start,reverse?start:end,reverse)
  }
  path.absarc(turnX,-side*turnZ,bend,0,side*quarter,!reverse)
  path.lineTo(cityEnd,-side*(roadHalf+offset))
}

// Singapore LTA SDRE chapter 8. Dimensions in metres, relative to the
// junction centre. Limit approach repeats to the available straight runs.
function paintJunction(quad){
  const mid=-halfX-center
  const yellow='#ffcf29',half=lane*2-.1,border=.45
  function patch(a,b,c,d,color=white){
    const point=([x,z])=>[mid+x,z]
    quad(point(a),point(b),point(c),point(d),color)
  }
  function rect(x,z,w,d,color){
    patch([x,z],[x+w,z],[x+w,z+d],[x,z+d],color)
  }
  // A single corner-to-corner X. The diagonal width is measured normal
  // to each stroke, independent of the width of the yellow frame.
  for(const side of [-1,1]){
    const edge=side<0?-half:half-border
    rect(edge,-half,border,2*half,yellow)
    rect(-half,edge,2*half,border,yellow)
    const r=half-border/2,w=.2/Math.SQRT2
    patch([-r,side*(-r-w)],[r,side*(r-w)],[r,side*(r+w)],[-r,side*(-r+w)],yellow)
  }

  // Work in approach coordinates. Positive u is the driver's left,
  // positive d is the distance upstream from the junction centre.
  function approach(dx,dz,stop,limit,left,right){
    const point=(u,d)=>[dz*u-dx*d,-dx*u-dz*d]
    function bar(u,d,width,length){
      patch(point(u,d),point(u+width,d),point(u+width,d+length),point(u,d+length))
    }
    // J stop bar, C approach dashes and A4 signalised crossing boundaries.
    // The upstream edge matches the bumper reference in the signal model.
    bar(.175,stop-.3,2*lane-.175,.3)
    for(let d=stop;d+4<=limit;d+=6)bar(lane-.05,d,.1,4)
    for(const d of [stop-3.9,stop-1.1]){
      for(let i=-9;i<=9;i++)bar(i*.5-.1,d,.2,.2)
    }

    function arrow(base,u,turn,straight){
      const p=(x,y)=>point(u+x,base-y)
      // Offset the through shaft in a shared lane, leaving a clear gap
      // between the two arrowheads at the aerial viewing scale.
      const stem=-turn*(straight ? .25 : .37)
      bar(u+stem-.12,base-(straight ? .75 : 0),.24,straight?2.09:1.34)
      if(straight)patch(p(stem-.46,.5),p(stem,1.49),p(stem+.46,.5),p(stem,.5))
      if(turn){
        const fork=straight ? -.68 : -.15
        const q=(x,y)=>p(stem+turn*x,fork+y)
        patch(q(-.12,.04),q(.6,.76),q(.76,.6),q(.12,-.04))
        patch(q(.29,1),q(1.23,1.23),q(1,.29),q(.645,.645))
      }
    }
    for(let base=stop+2.39;base+1.34<limit;base+=7){
      arrow(base,1.5*lane,...left)
      arrow(base,.5*lane,...right)
    }
  }
  const through=[0,true],left=[1,false],right=[-1,false],throughRight=[-1,true]
  approach(1,0,mid-cityLine,mid-cityEnd,left,right)
  approach(0,1,loopLine,halfZ,through,throughRight)
  approach(0,-1,loopLine,halfZ,left,through)
}

function paving(group){
  function slab(shape,bottom,top,color,bevel){
    const geometry=new T.ExtrudeGeometry(shape,{
      depth:top-bottom-2*bevel,curveSegments:32,
      bevelEnabled:true,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel
    })
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.94}))
    mesh.rotation.x=-Math.PI/2
    mesh.position.set(0,bottom+bevel,centerZ)
    mesh.receiveShadow=true
    group.add(mesh)
  }
  const base=new T.Shape()
  base.moveTo(cityEnd,-roadHalf-sidewalk)
  outline(base,sidewalk)
  base.closePath()
  slab(base,-1.035,surface,'#46515f',.045)
  const border=new T.Shape()
  border.moveTo(cityEnd,-roadHalf-sidewalk)
  outline(border,sidewalk)
  border.lineTo(cityEnd,roadHalf)
  outline(border,0,true)
  border.closePath()
  slab(border,surface-.006,surface+.147,'#d1d9df',.028)
  slab(loop(inner),surface-.008,surface+.147,'#d1d9df',.028)

  // One vertex-coloured mesh for all the painted curves, dashes and kerb joints.
  const positions=[],colors=[]
  function quad(a,b,c,d,color,h=surface+.009){
    const rgb=new T.Color(color)
    for(const p of [a,b,c,a,c,d]){
      positions.push(p[0],h,p[1]+centerZ)
      colors.push(rgb.r,rgb.g,rgb.b)
    }
  }
  function band(r,width,color,dashed=false){
    for(let i=0;i<4;i++){
      const [x,z]=corners[i], angle=i*quarter
      const point=(s,offset)=>{
        const a=angle+Math.max(0,s)/r, u=Math.cos(a),v=Math.sin(a)
        return [x+u*(r+offset)-v*Math.min(0,s),z+v*(r+offset)+u*Math.min(0,s)]
      }
      function segment(start,end){
        if(end<=start)return
        const n=Math.max(1,Math.ceil((Math.max(0,end)-Math.max(0,start))/.48))
        for(let j=0;j<n;j++){
          const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n
          const w=width/2
          quad(point(a,-w),point(a,w),point(b,w),point(b,-w),color)
        }
      }
      function paint(start,end){
        // On the south straight, x decreases as distance increases.
        if(i===3 && end<=0 && r===firstEdge){
          segment(start,Math.min(end,-halfX-15))
          segment(Math.max(start,15-halfX),end)
        }else if(i===1 && end<=0){
          const atCrossing=x-crossing
          const clearance=dashed?2.92:1.98
          segment(start,Math.min(end,atCrossing-clearance))
          segment(Math.max(start,atCrossing+clearance),end)
        }else if(i===2 && end<=0 && r!==firstEdge){
          const gap=r===firstEdge+4*lane?turnZ:loopLine
          if(!dashed||r<center)segment(start,Math.min(end,z-gap))
          if(!dashed||r>center)segment(Math.max(start,z+gap),end)
        }else segment(start,end)
      }
      const ranges=[[-lengths[i],0],[0,r*quarter]]
      for(const [a,b] of ranges){
        if(!dashed){paint(a,b);continue}
        const count=Math.max(1,Math.round((b-a)/3.6))
        const step=(b-a)/count
        for(let k=0;k<count;k++){
          const start=a+(k+.21)*step,end=a+(k+.79)*step
          paint(start,end)
        }
      }
      if(r===firstEdge||r===firstEdge+4*lane){
        const side=r===firstEdge?-1:1
        const a=side*(shoulder+.05),b=side*(shoulder+sidewalk-.04)
        for(let s=-lengths[i];s<r*quarter;s+=1.75){
          if(i===3 && side===-1 && s<0)continue
          if(i===2 && side===1 && Math.abs(z-s)<turnZ)continue
          quad(point(s,a),point(s,b),point(s+.03,b),point(s+.03,a),'#a9b5bf',surface+.15)
        }
      }
    }
  }
  for(const edge of [firstEdge,firstEdge+4*lane])band(edge,.109,white)
  for(const offset of [-1,1]){
    band(center+offset*lane,.14,white,true)
    // H double white centre lines, 100 mm strokes and a 150 mm gap.
    band(center+offset*.125,.1,white)
  }
  // Road paint uses Z relative to the centre of the site, as in band().
  function stripe(x0,x1,z,width,color){
    const a=z-width/2,b=z+width/2
    quad([x0,a],[x1,a],[x1,b],[x0,b],color)
  }
  for(const side of [-1,1]){
    stripe(cityEnd,turnX,side*2*lane,.109,white)
    stripe(cityEnd,cityLine,side*.125,.1,white)
    if(side>0)for(let x=cityEnd+.56;x<cityLine;x+=6)stripe(x,Math.min(x+2,cityLine),side*lane,.1,white)
    for(let x=cityEnd+1.75;x<turnX;x+=1.75){
      const a=side*(roadHalf+.045),b=side*(roadHalf+sidewalk-.045)
      quad([x,a],[x+.03,a],[x+.03,b],[x,b],'#a9b5bf',surface+.15)
    }
    const point=(a,r)=>[turnX+r*Math.sin(a),side*(turnZ-r*Math.cos(a))]
    const r=turnRadius+shoulder
    for(let j=0;j<24;j++){
      const a=j*quarter/24,b=(j+1)*quarter/24
      quad(point(a,r-.0545),point(a,r+.0545),point(b,r+.0545),point(b,r-.0545),white)
    }
  }
  paintJunction(quad)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.name='Road markings'
  group.add(mesh)
  return mesh.material
}

// Draw arrows independently of the translations. Viewed from behind, the
// arrow must point right to keep indicating the same westbound exit.
function destinationFace(signTexture,key,bg,back){
  return signTexture('road-'+key+'-'+back,'@'+key,1000,200,(g,w,h,label)=>{
    g.fillStyle=bg
    g.fillRect(0,0,w,h)
    g.fillStyle='#fff'
    const arrowX=back?898:102, dx=back?-1:1
    g.beginPath()
    g.moveTo(arrowX-dx*74,100)
    for(const [x,y] of [[-4,29],[22,55],[-5,82],[70,82],[70,118],[-5,118],[22,145],[-4,171]]){
      g.lineTo(arrowX+dx*x,y)
    }
    g.fill()
    const x=back?102:898
    if(key==='city'){
      for(const [left,top] of [[-69,78],[-19,30],[31,57]])g.fillRect(x+left,top,39,162-top)
      g.fillRect(x-76,157,152,11)
    }else{
      for(let i=0;i<3;i++)g.fillRect(x-54+38*i,76,31,25)
      g.fillRect(x-54,43,31,25)
      g.fillRect(x-16,43,31,25)
      g.beginPath()
      g.moveTo(x-81,109)
      g.lineTo(x+81,109)
      g.lineTo(x+50,146)
      g.lineTo(x-58,146)
      g.fill()
      g.fillRect(x-68,157,136,10)
    }
    g.font='bold 114px Arial, sans-serif'
    g.textAlign='center'
    g.textBaseline='middle'
    g.fillText(label,w/2,h*.53,608)
  })
}

// Shared materials keep the two perimeter approaches synchronized. A small
// repeater on top makes the active aspect visible in the overhead plan.
function addSignals(floor,{at,drum,soft,box,glow}){
  const colors={red:'#ff3228',amber:'#ffbd16',green:'#16ff83'}
  const groups={}
  for(const approach of ['perimeter','city']){
    const lenses={}
    for(const color of Object.keys(colors)){
      lenses[color]={
        face:new T.MeshBasicMaterial(),
        bloom:new T.SpriteMaterial({map:glow.map,color:colors[color],blending:T.AdditiveBlending,depthWrite:false})
      }
    }
    groups[approach]={lenses,top:new T.MeshBasicMaterial()}
  }
  function mast(x,z,armX,armZ,approach,yaw){
    const {lenses,top}=groups[approach]
    const y=surface+.148
    drum(x,y+.26,z,.235,.52,navy)
    drum(x,y+2.4,z,.122,4.8,navy)
    box(x+armX/2,y+4.73,z+armZ/2,Math.abs(armX)+.18,.19,Math.abs(armZ)+.18,navy)
    const cx=x+armX,cz=z+armZ
    at(cx,y+4.73,cz,yaw,()=>{
      soft(0,0,0,1.24,3.14,.68,'#101c29',.13)
      drum(0,1.58,0,.47,.09,'#152330')
      drum(0,1.64,0,.395,.045,white,top)
      // Back-to-back repeaters keep both approaches visible while orbiting.
      for(const side of [-1,1]){
        for(const [i,{face,bloom}] of Object.values(lenses).entries()){
          const h=(1-i)*.966
          drum(0,h,side*.351,.46,.09,'#405064',undefined,[quarter,0,0])
          drum(0,h,side*.415,.377,.065,white,face,[quarter,0,0])
          const shine=new T.Sprite(bloom)
          shine.position.set(cx+side*.49*Math.sin(yaw),y+4.73+h,cz+side*.49*Math.cos(yaw))
          shine.scale.setScalar(1.83)
          floor.add(shine)
        }
      }
    })
  }
  mast(-halfX-inner+.6,centerZ-loopLine+.35,-3.3,0,'perimeter',0)
  mast(-halfX-outer-.6,centerZ+loopLine-.35,4.96,0,'perimeter',0)
  mast(cityLine+.32,centerZ-roadHalf-.63,0,3.76,'city',quarter-.27)
  return time=>{
    for(const [approach,group] of Object.entries(groups)){
      const active=signalAt(approach,time)
      if(group.active===active)continue
      group.active=active
      group.top.color.set(colors[active])
      for(const [color,{face,bloom}] of Object.entries(group.lenses)){
        face.color.set(active===color?colors[color]:'#1d2a34')
        bloom.visible=active===color
      }
    }
  }
}

export function addRoad(floor,parts){
  const {at,box,soft,drum,ao,signTexture,animateGroup,paint,fixture,halo,lightPool}=parts
  const road=new T.Group()
  road.name='Perimeter road'
  const roadPaint=paving(road)
  const updateSignals=addSignals(floor,parts)
  floor.add(road)

  // Crossing aligned with the existing reception stairs.
  const front=centerZ+halfZ+center
  for(let i=0;i<12;i++)box(crossing,surface+.019,front+(i-5.5)*.79,3.54,.012,.41,white,paint)
  for(const s of [-1,1]){
    box(crossing+s*2.69,surface+.024,front+s*lane,.185,.01,4.37,white,paint)
    box(crossing,surface+.155,front+s*(outer-center+.47),3.47,.014,.45,'#f8c55f')
  }

  function arrow(x,z,yaw){
    at(x,surface+.016,centerZ+z,yaw,()=>{
      box(0,0,-.16,.174,.012,1.57,white,paint)
      for(const s of [-1,1])box(.208*s,0,.482,.186,.012,.82,white,paint,[0,-s*.605,0])
    })
  }
  // Opposing pairs of lane arrows on the straight sections.
  for(let i=0;i<4;i++){
    const r=firstEdge+(i+.5)*lane
    const dir=i<2?-1:1
    for(const [x,z,a] of [[6,halfZ+r,-quarter],[-6,-halfZ-r,quarter],[halfX+r,0,0]]){
      arrow(x,z,a+(dir<0?Math.PI:0))
    }
    if(dir>0)arrow(turnX-7.5,(i-1.5)*lane,-quarter)
  }

  // Both destinations are reached via the west road. Use reflective faces
  // so the boards remain legible under the night lighting.
  const destinations=[['city','#00735b'],['cargoPort','#12569b']].map(([key,bg])=>({
    front:destinationFace(signTexture,key,bg,false),
    back:destinationFace(signTexture,key,bg,true)
  }))
  const hinges=[]
  const rimMaterial=new T.MeshStandardMaterial({color:white})
  function boards(name,x,z,yaw,width,base,cantilever){
    const h=width/5
    const mount=new T.Group()
    mount.name=name
    mount.position.set(x,surface+.148,z)
    mount.rotation.y=yaw
    floor.add(mount)
    const hinge=new T.Group()
    const pivot=cantilever?h+.07:0
    hinge.position.set(cantilever?2.5:0,base+pivot,cantilever?.2:0)
    mount.add(hinge)
    hinges.push(hinge)
    const panel=new RoundedBoxGeometry(width,h,.21,2,.08)
    const face=new T.PlaneGeometry(width-.16,h-.16)
    destinations.forEach(({front,back},i)=>{
      const board=new T.Mesh(panel,rimMaterial)
      board.position.y=h/2+(1-i)*(h+.14)-pivot
      hinge.add(board)
      for(const side of [1,-1]){
        const label=new T.Mesh(face,side===1?front:back)
        label.position.z=side*.116
        label.rotation.y=side===1?0:Math.PI
        board.add(label)
      }
    })
    return build=>at(x,surface+.148,z,yaw,build)
  }
  const westPost=boards('West exit signs',cityEnd+5.38,centerZ-roadHalf-.61,0,9.6,1.87,false)
  westPost(()=>{
    for(const s of [-1,1]){
      drum(s*3,.18,0,.2,.36,navy)
      drum(s*3,.935,0,.099,1.87,navy)
    }
  })
  // Advance sign for vehicles approaching the junction from reception.
  // Keep the support on the pavement and the boards above the vehicle roofs.
  const bendAngle=.64,postRadius=outer+.63
  const bendPost=boards('West bend signs',-halfX-postRadius*Math.cos(bendAngle),
    centerZ+halfZ+postRadius*Math.sin(bendAngle),bendAngle,7.3,3.28,true)
  bendPost(()=>{
    drum(0,.28,0,.22,.56,navy)
    drum(0,2.405,0,.123,4.81,navy)
    box(2.57,4.81,0,5.28,.125,.16,navy)
  })
  // Keep the estate's mounting points fixed. Above its camera elevation,
  // tip both pairs of boards upward so they remain readable from overhead.
  function tiltSigns(elevation){
    const tilt=-1.31*T.MathUtils.smoothstep(elevation,.78,1.51)
    for(const hinge of hinges)hinge.rotation.x=tilt
  }

  // Small downward-facing street lights along the outer pavement.
  function lamp(x,z,yaw){
    at(x,surface+.148,z,yaw,()=>{
      drum(0,.235,0,.152,.47,navy)
      drum(0,1.878,0,.068,3.756,navy)
      soft(0,3.766,.391,.176,.143,.987,navy)
      soft(0,3.702,.911,.378,.142,.812,navy)
      box(0,3.617,.934,.298,.05,.607,'#fff1c2',fixture)
      halo(0,3.631,1.132,2.75,'#ffd17b')
      lightPool(0,-.114,4.828,10.7,10.18,'#ffb55a')
    })
  }
  for(const side of [-1,1]){
    for(const x of [-15.8,15.8])lamp(x,centerZ+side*(halfZ+outer+.758),side>0?Math.PI:0)
    for(const z of [-10.9,10.9])lamp(side*(halfX+outer+.758),centerZ+z,-side*quarter)
    lamp(cityEnd+(side<0?10.8:3.45),centerZ+side*(roadHalf+.73),side>0?Math.PI:0)
  }

  function vehicle({pose,body,van=false},alternate){
    animateGroup(matrix=>{
      if(timelapse&&!alternate)return matrix.makeScale(0,0,0)
      const {x,z,yaw,scale=1}=timelapse?alternate.pose(trafficTime):pose(trafficTime)
      matrix.makeRotationY(yaw).setPosition(x,surface,z)
      if(scale<1)matrix.scale(cityScale.setScalar(scale))
    },()=>{
      const glass='#253c52'
      ao(0,0,2.58,van?6.62:5.4,.036)
      soft(0,.55,0,1.57,.684,van?4.1:3.52,body,.147)
      if(van){
        soft(0,1.14,-.668,1.651,1.579,2.868,'#f5f7fb',.084)
        soft(0,1.127,1.22,1.482,.784,.968,glass,.115)
        soft(0,1.554,1.155,1.526,.164,1.133,body)
        for(const s of [-1,1])box(.829*s,1.046,-.668,.015,.268,2.831,body)
      }else{
        soft(0,.978,-.114,1.366,.763,2.124,glass,.244)
        soft(0,1.308,-.144,1.338,.174,1.524,body,.072)
        for(const s of [-1,1])box(s*.678,1.049,-.193,.038,.439,.115,body)
      }
      for(const s of [-1,1]){
        for(const end of [-1,1]){
          const z=(van?1.388:1.097)*end
          drum(.733*s,.321,z,.309,.195,'#1f2934',undefined,[0,0,quarter])
          drum(.842*s,.321,z,.166,.043,'#c7ced3',undefined,[0,0,quarter])
        }
        box(s*.478,.616,van?2.051:1.764,.358,.147,.037,'#fff5d3',fixture)
        box(s*.535,.574,van?-2.112:-1.764,.328,.156,.036,'#ef4936',fixture)
        lightPool(s*.542,.044,van?3.52:3.26,1.83,4.25,'#fff4ca')
        lightPool(s*.542,.041,van?-2.28:-1.97,.92,1.31,'#d63d29')
      }
    })
  }
  const cityScale=new T.Vector3()
  let timelapse=false,trafficTime=0
  const shared=createTraffic(true)
  createTraffic().forEach((car,i)=>vehicle(car,shared[i-1]))
  const trucks=buildFreight(parts,truckRoad,surface)
  return {paint:roadPaint,tiltSigns,update(time,active){
    timelapse=active
    // Pre-roll into the repeating signal pattern when seeking in the timelapse.
    trafficTime=active?time+120:time
    updateSignals(time)
    return trucks(time,active)
  }}
}


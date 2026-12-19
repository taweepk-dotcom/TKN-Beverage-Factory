import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4, DynamicDrawUsage, Raycaster, Texture, Vector3} from 'three'
import {makeFactory} from '../src/model.js'
import {palletizerPose,productPosition,coders,printing,transfers} from '../src/packing.js'
import {inspections} from '../src/production.js'
import {departments, executives, management, reportingPath, meetingRoom, meetingSeats, mezzanine, spaces} from '../src/departments.js'
import {languages, translator} from '../src/i18n.js'
import {lanePose,roadNorth,cityPose,cityRouteLength,roadOutline} from '../src/road.js'
import {lots} from '../src/estate.js'

const scadaPhoto=new Texture()
test('each manager reports to one executive and retains the chain to the Chairman',()=>{
  const expected={procurement:'cmo',finance:'cfo',it:'cto',warehouse:'director',packing:'director',
    mixing:'director',engineering:'director',hr:'director'}
  assert.deepEqual(management.map(group=>group.key),['cfo','cmo','cto','director'])
  assert.equal(management.flatMap(group=>group.teams).length,8)
  for(const d of departments){
    const boss=expected[d.name]
    assert.deepEqual(management.filter(group=>group.teams.includes(d)).map(group=>group.key),[boss])
    assert.deepEqual(reportingPath(d,'operators'),['operators','leader','supervisor','assistant','manager',boss,'ceo','chairman'])
    assert.deepEqual(reportingPath(d,'manager'),['manager',boss,'ceo','chairman'])
  }
  assert.equal(translator('EN')(departments[4].teamName),'Marketing & Procurement')
  assert.equal(meetingRoom.reportsTo,undefined)
})
// The geometry and animation transforms do not require a WebGL context.
function fixture(){
  const ctx={createRadialGradient:()=>({addColorStop(){}})}
  for(const op of ['fillRect','clearRect','fillText','beginPath','lineTo','moveTo','stroke','fill','translate','rotate'])ctx[op]=()=>{}
  const canvas=()=>({getContext:()=>ctx})
  globalThis.document={createElement:canvas,createElementNS:canvas}
  const asset=name=>readFileSync(new URL('../src/'+name+'.bin',import.meta.url))
  try{return makeFactory(asset('mixer'),scadaPhoto,asset('production'),asset('reception'))}finally{delete globalThis.document}
}
const factory=fixture()

test('the reception counter faces the entry, with a clear aisle and independent HR close-up',()=>{
  const floor=factory.floors[0], objects=floor.children
  const previous=objects.map(o=>o.visible)
  const pieces=factory.pickables.filter(m=>m.userData.reception)
  const names=new Set(pieces.map(m=>m.geometry.name.split('/')[1]))
  for(const id of ['lobby','counter','host','backdrop','lounge','garden'])assert.ok(names.has(id))
  assert.ok(pieces.every(m=>m.userData.rooms.every(id=>id===5)))
  factory.focusProduction('hr')
  assert.ok(pieces.every(m=>m.visible))
  factory.focusProduction('reception')
  assert.ok(objects.every(o=>!o.visible||o.isLight||o.userData.reception))
  for(const x of [-7.38,-6.12,-4.86]){
    const ray=new Raycaster(new Vector3(x,.62,12.59),new Vector3(0,0,-1))
    const first=ray.intersectObjects(pieces,false)[0]
    assert.equal(first?.object.geometry.name,'TKN/counter/paint')
    assert.ok(first.distance>3.5)
  }
  factory.focusProduction(null)
  assert.deepEqual(objects.map(o=>o.visible),previous)
})

test('all five Blender stations expose their 3D inspection views',()=>{
  for(const [part,key] of Object.entries({filler:'fill',collator:'collate',sealer:'seal',cartoner:'case',upper:'pallet'})){
    const meshes=factory.pickables.filter(m=>m.geometry.name.startsWith('TKN/'+part+'/'))
    assert.ok(meshes.length,part)
    for(const m of meshes)assert.equal(m.geometry.userData.inspection,key)
  }
})

test('Blender assemblies are grounded and the two process lines meet the filling machine at the partition',()=>{
  factory.animate(0)
  const parts=factory.floors[0].children.filter(m=>m.geometry?.name.startsWith('TKN/'))
  const names=new Set(parts.map(m=>m.geometry.name.split('/')[1]))
  for(const name of ['scada','headers','pumps','filler','carousel','collator','sealer','cartoner',
                    'infeed','outfeed','bottleCoder','cartonCoder',
                    'robot','turret','upper','fore','wrist','vacuum'])assert.ok(names.has(name),name)
  const pose=new Matrix4()
  const world=(name)=>{
    const mesh=parts.find(m=>m.geometry.name==='TKN/'+name+'/inox')
    mesh.getMatrixAt(0,pose)
    const attr=mesh.geometry.attributes.position
    return Array.from({length:attr.count},(_,i)=>new Vector3().fromBufferAttribute(attr,i).applyMatrix4(pose))
  }
  const headers=world('headers'),filler=world('filler')
  for(const z of [1.26-.257,1.26+.257]){
    for(const vertices of [headers,filler]){
      const ring=vertices.filter(v=>Math.abs(v.x)<.001&&Math.hypot(v.y-3.246,v.z-z)<.1)
      assert.ok(ring.length>=12)
      const center=ring.reduce((a,v)=>a.add(v),new Vector3()).divideScalar(ring.length)
      assert.ok(center.distanceTo(new Vector3(0,3.246,z))<.001)
    }
  }
  const arm=world('upper')
  factory.animate(1.4)
  assert.ok(world('upper').some((v,i)=>v.distanceTo(arm[i])>.1))
})

test('date coders are on the bottle inlet and the roller outlet, with a transfer on each side of the filler',()=>{
  const matrix=new Matrix4()
  const position=name=>{
    const mesh=factory.floors[0].children.find(o=>o.geometry?.name==='TKN/'+name+'/inox')
    assert.equal(mesh.count,1)
    mesh.getMatrixAt(0,matrix)
    return matrix.elements[12]-departments[1].x
  }
  const close=(a,b)=>assert.ok(Math.abs(a-b)<.001)
  close(position('bottleCoder'),coders.bottleCoder)
  close(position('cartonCoder'),coders.cartonCoder)
  // The 618 mm cabinet fits inside the 1.05 m inlet span.
  assert.ok(Math.abs(position('infeed')-position('bottleCoder'))+.309<1.05/2)
  assert.ok(position('infeed')<position('filler')-1.11)
  assert.ok(position('outfeed')>position('filler')+1.11)
  assert.ok(position('outfeed')<position('collator')-1)
  assert.ok(position('cartonCoder')>position('cartoner')+1.07)
  assert.ok(position('cartonCoder')<position('robot'))
})

test('the transfer rails span the inlet, filler and packer without gaps',()=>{
  const pose=new Matrix4()
  for(const [key,[start,end]] of Object.entries(transfers)){
    const mesh=factory.pickables.find(o=>o.geometry.name==='TKN/'+key+'/paint')
    mesh.getMatrixAt(0,pose)
    mesh.geometry.computeBoundingBox()
    const box=mesh.geometry.boundingBox.clone().applyMatrix4(pose)
    assert.ok(Math.abs(box.min.x-departments[1].x-start)<.001)
    assert.ok(Math.abs(box.max.x-departments[1].x-end)<.001)
    assert.equal(mesh.geometry.userData.inspection,key==='infeed'?'bottleCoder':'outfeed')
  }
  assert.equal(transfers.infeed[1],-7.72)
  assert.equal(transfers.outfeed[0],-5.5)
  assert.equal(transfers.outfeed[1],-4.39)
})

test('each coder screen and direction plate opens the corresponding inspection',()=>{
  for(const key of Object.keys(coders)){
    const surfaces=factory.pickables.filter(o=>o.material.userData.inspection===key)
    assert.equal(surfaces.length,2)
    assert.ok(inspections[1].some(([id])=>id===key))
    for(const surface of surfaces){
      const pose=new Matrix4()
      surface.getMatrixAt(0,pose)
      const origin=new Vector3().setFromMatrixPosition(pose)
      origin.z+=.085
      const ray=new Raycaster(origin,new Vector3(0,0,-1))
      const first=ray.intersectObjects(factory.pickables,false)[0]
      assert.equal(first?.object.material.userData.inspection,key)
    }
  }
})

test('each six-pack triggers three twin-head prints followed by a single carton print',()=>{
  for(const [key,location] of Object.entries(coders)){
    const events=[]
    for(let tick=0;tick<360;tick++){
      const t=tick/100
      if(printing(key,t)&&!printing(key,t-.01))events.push(t)
    }
    assert.equal(events.length,key==='bottleCoder'?3:1)
    for(const t of events){
      const time=5.32+t/3.6
      const positions=[]
      for(let i=1;i<=9;i++)for(const column of key==='bottleCoder'?[-1,0,1]:[0]){
        positions.push(productPosition(time,Math.floor(time)+i,column))
      }
      assert.ok(positions.some(x=>Math.abs(x-location)<(key==='bottleCoder'?.064:.189)))
    }
  }
})

test('packing focus clears surrounding machinery and restores the previous cutaway',()=>{
  const objects=factory.floors[0].children
  const before=objects.map(o=>o.visible)
  factory.focusProduction('packing')
  assert.ok(objects.filter(o=>o.visible&&!o.isLight).every(o=>o.userData.packing))
  assert.ok(factory.pickables.some(m=>m.visible&&m.userData.packing&&m.userData.rooms.every(id=>id===1)))
  factory.focusProduction('packing')
  factory.focusProduction('scada')
  assert.ok(objects.filter(o=>o.visible&&!o.isLight).every(o=>o.userData.scada))
  factory.focusProduction('pumps')
  const equipment=objects.filter(o=>o.visible&&!o.isLight)
  assert.deepEqual(new Set(equipment.map(o=>o.geometry.name.split('/')[1])),new Set(['pumps','headers']))
  factory.focusProduction(null)
  assert.deepEqual(objects.map(o=>o.visible),before)
})

test('robot reaches the belt and twelve unique case positions while keeping the vacuum tool aligned',()=>{
  const positions=new Set()
  for(let i=0;i<=4320;i++){
    const {wrist,target,p}=palletizerPose(i/100)
    const grip=new Vector3().setFromMatrixPosition(wrist)
    grip.y-=1.2
    assert.ok(grip.distanceTo(new Vector3(...target))<1e-6)
    if(p<.01)assert.ok(grip.distanceTo(new Vector3(5.61,.96,1.36))<1e-6)
    if(p>=.54&&p<.555)positions.add(target.map(v=>v.toFixed(2)).join(','))
  }
  assert.equal(positions.size,12)
})

test('SCADA photo supplies the overview and four distinct monitors inside the clickable room',()=>{
  const screens=factory.floors[0].children.filter(mesh=>mesh.material?.map===scadaPhoto)
  assert.equal(screens.length,5)
  assert.equal(new Set(screens.map(mesh=>mesh.geometry.attributes.uv.getX(0))).size,5)
  const pose=new Matrix4(), ray=new Raycaster()
  for(const mesh of screens){
    mesh.getMatrixAt(0,pose)
    ray.ray.direction.set(0,0,-1).transformDirection(pose)
    ray.ray.origin.setFromMatrixPosition(pose).addScaledVector(ray.ray.direction,-.1)
    const hit=ray.intersectObjects(factory.pickables,false)[0]
    assert.equal(hit.object.userData.rooms[hit.instanceId],2)
    assert.ok(hit.object.userData.controlRoom[hit.instanceId])
  }
})

test('Singapore T-junction has one yellow X and three sets of white stops, crossing boundaries and approach dashes',()=>{
  const paint=factory.floors[0].getObjectByName('Road markings')
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  const color=paint.geometry.attributes.color
  function marking(x,z){
    ray.ray.origin.set(-26.84+x,5,1+z)
    const hit=ray.intersectObject(paint)[0]
    if(!hit)return null
    return color.getZ(hit.face.a)<.1?'yellow':'white'
  }
  for(const s of [-1,1]){
    assert.equal(marking(2,2*s),'yellow')
    assert.equal(marking(2,0),null)
    assert.equal(marking(0,4.5*s),'yellow')
    assert.equal(marking(0,4.2*s),null)
  }
  for(const [dx,dz,stop] of [[1,0,8.99],[0,1,8.89],[0,-1,8.89]]){
    const sample=(u,d)=>marking(dz*u-dx*d,-dx*u-dz*d)
    for(const u of [1.2,3.6]){
      assert.equal(sample(u,stop-.15),'white')
      assert.equal(sample(u,stop-.31),null)
      assert.equal(sample(-u,stop-.15),null)
    }
    for(const d of [stop-3.8,stop-1]){
      for(const u of [-4,-2,0,2,4]){
        assert.equal(sample(u,d),'white')
        assert.equal(sample(u+.25,d),null)
      }
    }
    assert.equal(sample(2.4,stop+2),'white')
    for(const s of [-1,1])assert.equal(sample(.125*s,stop+1),'white')
  }
})

test('Logistics uses the same two signposts as Estate and tilts only the boards',()=>{
  const floor=factory.floors[0]
  const posts=['West exit signs','West bend signs'].map(name=>floor.getObjectByName(name))
  assert.ok(posts[0].position.x< -40&&posts[0].position.z<0)
  assert.ok(posts[1].position.x< -25&&posts[1].position.z>20)
  const anchors=posts.map(post=>post.children[0].getWorldPosition(new Vector3()))
  for(const elevation of [1.495,0]){
    factory.tiltSigns(elevation)
    posts.forEach((post,i)=>{
      const hinge=post.children[0]
      assert.deepEqual(hinge.getWorldPosition(new Vector3()),anchors[i])
      assert.equal(hinge.children.length,2)
      assert.ok(elevation?hinge.rotation.x< -1.2:hinge.rotation.x===0)
    })
  }
})

test('the timelapse uses the north apron and removes its roof and trucks on returning to the cutaway',()=>{
  const floor=factory.floors[0],roof=floor.getObjectByName('Factory exterior')
  const road=floor.getObjectByName('Perimeter road')
  road.updateWorldMatrix(true,true)
  const ray=new Raycaster(new Vector3(0,5,-16.12),new Vector3(0,-1,0))
  assert.ok(Math.abs(ray.intersectObject(road)[0].point.y+.805)<.02)
  const jobs=factory.animate(5,474)
  assert.equal(roof.visible,true)
  assert.equal(jobs.find(j=>j.code==='FG').stage,'loadingFG')
  assert.equal(jobs.find(j=>j.code==='PM').stage,'returnCity')
  const sample=()=>factory.floors[0].children.filter(o=>o.instanceMatrix?.usage===DynamicDrawUsage)
    .map(o=>o.instanceMatrix.array.slice())
  const first=sample()
  factory.animate(5,515)
  assert.notDeepEqual(sample(),first)
  factory.animate(5,474)
  assert.deepEqual(sample(),first)
  assert.ok(factory.animate(5).every(job=>!job.active))
  assert.equal(roof.visible,false)
})

test('all eight departments and the shared meeting room are pickable on their assigned storeys',()=>{
  const ids=[new Set(),new Set(),new Set()]
  for(const mesh of factory.pickables)for(const id of mesh.userData.rooms){
    if(id>=0)ids[mesh.userData.level-1].add(id)
  }
  assert.deepEqual(ids.map(s=>[...s].sort()),[[0,1,2,3,5],[4,6,7,meetingRoom.id],[]])
  assert.equal(factory.floors.length,3)
  assert.ok(factory.floors[2].children.length)
})

test('four adjoining mezzanine spaces share the original 36 m frontage without adding a manager',()=>{
  assert.deepEqual(mezzanine.map(d=>d.name),['procurement','meeting','finance','it'])
  assert.equal(departments.length,8)
  assert.ok(!departments.includes(meetingRoom))
  let edge=-18
  for(const space of mezzanine){
    assert.equal(space.x-space.width/2,edge)
    assert.equal(space.width,9)
    edge+=space.width
  }
  assert.equal(edge,18)
})

test('the meeting table has ten distinct, inward-facing, selectable seats',()=>{
  assert.equal(meetingSeats.length,10)
  const seats=new Set()
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  const parts=factory.pickables.filter(m=>m.userData.level===2)
  for(const [x,z,yaw] of meetingSeats){
    assert.ok(x*Math.sin(yaw)+z*Math.cos(yaw)<0)
    ray.ray.origin.set(meetingRoom.x+x,3,meetingRoom.z+z)
    const hit=ray.intersectObjects(parts,false)[0]
    assert.equal(hit.object.userData.rooms[hit.instanceId],meetingRoom.id)
    assert.ok(Math.abs(hit.point.y-.607)<.001)
    seats.add(hit.object.uuid+':'+hit.instanceId)
  }
  assert.equal(seats.size,10)
})

test('labels and textured signs resolve in every language',()=>{
  for(const l of languages){
    const t=translator(l)
    const check=key=>{assert.notEqual(t(key),key);return t(key)}
    for(const [key] of Object.values(inspections).flat())check(key)
    check('overview')
    for(const key of [...spaces.map(d=>d.name),'marketingProcurement','reportsTo','seatUnit',...executives,'manager','supervisor','assistant','leader','officer','specialist','operators','staff',
      'city','cargoPort','estate','lighting','localTime','previewTime','dawn','daylight','dusk','night','timeHelp'])check(key)
    const rendered=[]
    factory.translate(key=>{
      rendered.push(key)
      return check(key)
    })
    assert.deepEqual(rendered.filter(k=>['fill','collate','seal','case','pallet'].includes(k)),
      ['fill','collate','seal','case','pallet'])
    // Both locations share the front texture. The reverse face has its own arrow.
    for(const key of ['city','cargoPort'])assert.equal(rendered.filter(k=>k===key).length,2)
  }
})

test('five separate factory plots have trees on all sides and clear driveway openings',()=>{
  const estate=factory.estate.group
  const trees=estate.getObjectByName('Estate trees')
  const gables=estate.getObjectByName('Factory gables')
  assert.equal(lots.length,5)
  function localPoints(mesh,{x,z,yaw}){
    const local=new Matrix4().makeRotationY(yaw).setPosition(x,0,z).invert()
    return Array.from({length:mesh.count},(_,i)=>{
      const m=new Matrix4()
      mesh.getMatrixAt(i,m)
      return new Vector3().setFromMatrixPosition(m).applyMatrix4(local)
    })
  }
  for(const lot of lots){
    const all=localPoints(trees,lot)
    const inside=p=>Math.abs(p.x)<=lot.width/2&&p.z>=-11&&p.z<=14
    const rows=all.filter(inside)
    assert.ok(localPoints(gables,lot).some(inside))
    assert.ok(rows.filter(p=>p.z<-9).length>=7)
    assert.ok(rows.filter(p=>p.z>11).length>=5)
    for(const s of [-1,1])assert.ok(rows.filter(p=>s*p.x>lot.width/2-2).length>=5)
    assert.ok(rows.every(p=>p.z<10||Math.abs(p.x-lot.gate)>3.4))
  }
  assert.ok(factory.pickables.every(mesh=>mesh.parent!==estate))
})

test('neighboring trees leave the four lanes and city approach clear, and windows brighten at dusk',()=>{
  const trees=factory.estate.group.getObjectByName('Estate trees')
  const m=new Matrix4()
  for(let i=0;i<trees.count;i++){
    trees.getMatrixAt(i,m)
    const [x,,z]=m.elements.slice(12)
    const distance=Math.hypot(Math.max(0,Math.abs(x)-17),Math.max(0,Math.abs(z-1)-13.5))
    assert.ok(distance>16.18)
    if(x<-32)assert.ok(Math.abs(z-1)>6.34)
  }
  const lights=factory.estate.group.getObjectByName('Estate lighting').material
  factory.setLights(0)
  const day=lights.color.r
  factory.setLights(1)
  assert.ok(lights.color.r>day)
  factory.setLights(0)
})

test('each floor has dimmable work lights independent of machine motion',()=>{
  const groups=factory.floors.map(floor=>floor.children.filter(o=>o.isPointLight))
  assert.ok(groups.every(group=>group.length>0))
  const lights=groups.flat()
  factory.setLights(1)
  const powers=lights.map(light=>light.intensity)
  assert.ok(powers.every(power=>power>0))
  for(const strength of [.5,0]){
    factory.setLights(strength)
    factory.animate(3)
    assert.deepEqual(lights.map(light=>light.intensity),powers.map(power=>power*strength))
  }
})

test('four SUS304 tanks share grounded geometry and the agitator turns inside the shell',()=>{
  const {mixer,floors}=factory
  const skin=floors[0].children.find(m=>m.geometry===mixer.parts.skin)
  const centers=[]
  for(let i=0;i<skin.count;i++){
    const m=new Matrix4()
    skin.getMatrixAt(i,m)
    centers.push([m.elements[12],m.elements[14]].map(v=>v.toFixed(2)).join(','))
  }
  assert.deepEqual(centers,['-15.42,-2.79','-15.42,1.59','-11.76,-2.79','-11.76,1.59'])
  assert.equal(mixer.parts.frame.boundingBox.min.y,0)
  assert.ok(Math.abs(mixer.parts.frame.boundingBox.max.y-4.807)<.001)
  assert.ok(Math.abs(mixer.parts.rotor.boundingBox.max.x-.866)<.001)
  mixer.show(true,true)
  assert.equal(mixer.inspector.getObjectByName('Vessel and jacket').visible,false)
  const rotor=mixer.inspector.getObjectByName('Agitator_Rotor')
  factory.animate(1)
  const a=rotor.rotation.y
  factory.animate(1.33)
  assert.ok(rotor.visible&&rotor.rotation.y>a)
  mixer.show(false,false)
})

test('the truck stays in its lane through a full cycle',()=>{
  const parts=factory.floors[0].children.filter(m=>m.instanceMatrix?.usage===DynamicDrawUsage)
  const m=new Matrix4()
  const trucks=[]
  for(let i=0;i<=64;i++){
    factory.animate(i/2)
    for(const part of parts)for(let j=0;j<part.count;j++){
      part.getMatrixAt(j,m)
      const [x,y,z]=m.elements.slice(12)
      assert.ok(m.elements.every(Number.isFinite))
      if(Math.abs(y-2.62)<.001&&z<-7){
        // The cab roof sits 254 mm behind the truck pivot.
        const pivot=x+.254
        trucks.push(pivot)
        assert.ok(pivot>=-13&&pivot<=5&&Math.abs(z+8.3)<.001)
      }
    }
  }
  assert.ok(Math.max(...trucks)-Math.min(...trucks)>17)
})

test('city traffic enters from the west, rounds the site and returns without cutting across the kerb',()=>{
  const incoming=cityPose(6),outgoing=cityPose(cityRouteLength-6)
  assert.ok(incoming.x < -40 && incoming.z<1 && outgoing.z>1)
  assert.equal(incoming.yaw,Math.PI/2)
  assert.equal(outgoing.yaw,-Math.PI/2)
  assert.ok(cityPose(cityRouteLength/2).x>30)
  assert.ok(Math.min(...roadOutline.map(([x])=>x))<=cityPose(0).x)
  for(let s=0;s<cityRouteLength-.01;s+=.025){
    const {x,z,yaw,scale}=cityPose(s),next=cityPose(s+.01)
    assert.ok(scale>=0 && scale<=1)
    assert.ok(Math.hypot(next.x-x-.01*Math.sin(yaw),next.z-z-.01*Math.cos(yaw))<.000011)
  }
  const road=factory.floors[0].getObjectByName('Perimeter road')
  road.updateWorldMatrix(true,true)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  const height=(x,z)=>{
    ray.ray.origin.set(x,5,z)
    return ray.intersectObject(road)[0].point.y
  }
  // Sample each lane across the former sidewalk, including both turns.
  for(const x of [-47,-36,-32.6,-32,-30.44]){
    for(const z of [-2.6,-.2,2.2,4.6])assert.ok(Math.abs(height(x,z)+.805)<.02)
  }
  for(const s of [15,17,19,21,23]){
    for(const d of [s,cityRouteLength-s]){
      const {x,z}=cityPose(d)
      assert.ok(Math.abs(height(x,z)+.805)<.02)
    }
  }
  assert.ok(height(-42,-4.75)>-.7 && height(-42,6.75)>-.7)
})

test('four continuous lanes clear the building, with two lanes per direction',()=>{
  assert.ok(factory.floors[0].getObjectByName('Perimeter road'))
  for(let lane=0;lane<4;lane++){
    const r=6.24+2.4*lane
    const length=122+2*Math.PI*r
    const start=lanePose(lane,0)
    assert.ok(start.x>20)
    const end=lanePose(lane,length)
    assert.ok(Math.hypot(start.x-end.x,start.z-end.z)<1e-6)
    assert.equal(Math.sign(Math.cos(start.yaw)),lane<2?-1:1)
    for(let s=0;s<length;s+=.1){
      const {x,z,yaw}=lanePose(lane,s),next=lanePose(lane,s+.01)
      const radius=Math.hypot(Math.max(0,Math.abs(x)-17),Math.max(0,Math.abs(z-1)-13.5))
      assert.ok(Math.abs(radius-r)<1e-6)
      assert.ok(z>roadNorth)
      assert.ok(Math.hypot(next.x-x-.01*Math.sin(yaw),next.z-z-.01*Math.cos(yaw))<.00001)
    }
  }
})

import * as T from 'three'
import {productionAssets} from './production.js'

// Blender export in metres, converted from Z up to Y up. Indexed batches
// separate the removable shell, stationary fittings and rotating internals.
export function decodeMixer(bytes){
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const colors=['#dee6ee','#becbd7','#59687a','#0e818a','#172434'].map(c=>new T.Color(c))
  const parts={}
  let p=0
  while(p<data.byteLength){
    const key=new TextDecoder().decode(bytes.subarray(p,p+16)).split('\0')[0]
    const n=data.getUint32(p+16,true),m=data.getUint32(p+20,true)
    p+=24
    const positions=new Float32Array(n*3),normals=new Float32Array(n*3),tints=new Float32Array(n*3)
    for(let i=0;i<n;i++,p+=10){
      for(let k=0;k<3;k++){
        positions[i*3+k]=data.getInt16(p+2*k,true)/5000
        normals[i*3+k]=data.getInt8(p+6+k)/127
      }
      colors[data.getUint8(p+9)].toArray(tints,i*3)
    }
    const indices=new Uint32Array(m)
    for(let i=0;i<m;i++,p+=4)indices[i]=data.getUint32(p,true)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(positions,3))
    g.setAttribute('normal',new T.BufferAttribute(normals,3))
    g.setAttribute('color',new T.BufferAttribute(tints,3))
    g.setIndex(new T.BufferAttribute(indices,1))
    g.computeBoundingBox()
    g.name=key
    parts[key]=g
  }
  return parts
}

// Long studio softboxes reflected in the brushed walls. This environment
// belongs only to the steel, keeping the factory lighting independent.
function reflection(){
  const w=256,h=128,data=new Float32Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h
    const panel=(c,b)=>Math.exp(-(((u-c)/b)**4))
    const strip=panel(.12,.042)+panel(.35,.018)+panel(.59,.058)+panel(.82,.028)
    const value=.085+.33*v+strip*(v>.38?1.74:.55)+(v>.82?.65:0)
    data.set([value*.92,value,value*1.09,1],4*(y*w+x))
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  tex.mapping=T.EquirectangularReflectionMapping
  tex.needsUpdate=true
  return tex
}

export function mixerAssembly(bytes,sprayBytes){
  const parts=decodeMixer(bytes)
  const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.83,roughness:.29,envMap:reflection()})
  const inspector=new T.Group(),rotor=new T.Group(),skin=new T.Group()
  inspector.name='MixingTank_6000L_Root'
  rotor.name='Agitator_Rotor'
  skin.name='Vessel and jacket'
  inspector.add(rotor,skin)
  // In inspection mode a translucent envelope gives the shaft, ladder and
  // disconnected pipe ends a common reference without obscuring the blades.
  const profile=[[.062,.68],[.9,1.15],[.9,3.65],[.9,3.69],[.06,3.69]]
  const outline=new T.Mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96),
    new T.MeshPhongMaterial({color:'#5cc4d6',specular:'#94dfed',shininess:60,transparent:true,
      opacity:.19,depthWrite:false,side:T.DoubleSide}))
  const spray=productionAssets(sprayBytes,steel)
  const wash=new T.Group()
  wash.name='Twin spray supply'
  // Translate the T04 branch from the floor assembly to the inspection origin.
  for(const key of ['washJets','sprayT04'])for(const {geometry,material} of spray.get(key)){
    const m=new T.Mesh(geometry,material)
    if(key==='sprayT04')m.position.set(2.76,-.006,-1.69)
    wash.add(m)
  }
  wash.visible=false
  inspector.add(outline,wash)
  for(const [key,g] of Object.entries(parts)){
    const mesh=new T.Mesh(g,steel)
    mesh.name=key
    mesh.castShadow=mesh.receiveShadow=true
    const parent=key.startsWith('rotor')?rotor:key.startsWith('skin')?skin:inspector
    parent.add(mesh)
  }
  const pad=new T.Mesh(new T.CylinderGeometry(1.63,1.66,.07,96),
    new T.MeshStandardMaterial({color:'#a7bac9',roughness:.65}))
  pad.position.y=-.035
  pad.receiveShadow=true
  inspector.add(pad)
  inspector.visible=false
  return {
    parts,steel,inspector,outline,spray,
    show(active,inside,spraying=false){
      wash.visible=active&&spraying
      inspector.visible=active
      skin.visible=!inside
      outline.visible=inside
      rotor.visible=inside
    },
    animate(t){if(!wash.visible)rotor.rotation.y=t*2.84},
    light(strength){steel.envMapIntensity=1-.28*strength}
  }
}

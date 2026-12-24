import * as T from 'three'

// Equipment bounds in department coordinates, independent of floor offsets.
export const inspections={
  1:[
    ['fill',-6.61,1.36,4.65,3.18,3.84,.122,.374],
    ['collate',-3.39,1.36,3.34,2.88,3.86,.294,.391],
    ['seal',-.43,1.36,3.38,2.74,3.92,-.352,.393],
    ['case',2.56,1.36,3.41,2.94,3.91,-.32,.411],
    ['pallet',6.18,-.67,5.42,6.56,4.48,-.063,.55],
    ['bottleCoder',-8.12,1.676,1.64,1.862,1.84,.146,.415],
    ['outfeed',-4.962,1.42,2.411,2.41,2.056,-.183,.487],
    ['cartonCoder',4.34,1.66,2.334,1.928,2.012,.162,.36]
  ],
  2:[
    ['cip',-13.5,0,8.25,8.9,4.5,-.14,.635],
    ['cipLevels',-13.5,-3,7.67,1.8,4.19,-.08,.28],
    ['cipHeater',-15.58,2.45,3.12,1.85,1.94,-.34,.39],
    ['cipDosing',-15.38,.02,2.17,1.37,1.99,-.57,.49],
    ['cipWash',-11.04,.15,2.75,2.65,4.23,-.12,.21],
    ['cipRecovery',-11.51,2.96,3.02,1.02,1.49,.24,.34],
    ['cipHmi',-13.75,3.97,1.44,.68,2.41,.09,.14],
    ['spraySupply',-9.36,-.05,17.2,9,5.8,.29,.43],
    ['controlRoom',3.889,.658,6.46,4.76,3.46,-.077,.42],
    ['piping',-.12,-1.07,17.52,7.86,4.83,-.082,1.087],
    ['pumps',3.58,-3.81,7.34,2.29,4.32,.24,.46]
  ],
  5:[
    ['lobbyView',2.88,-.078,8.76,7.16,3.64,.146,.337],
    ['frontDesk',2.88,-1.316,5.91,3.94,3.58,0,.135]
  ]
}

// See blender/production.py. All vertices are relative to the assembly pivot,
// so the simulation can pose the rotor and robot without rebuilding geometry.
export function productionAssets(bytes,steel){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let offset=4+view.getUint32(0,true)
  const header=JSON.parse(new TextDecoder().decode(bytes.subarray(4,offset)))
  const palette=header.palette.map(hex=>new T.Color(hex))
  const materials={
    inox:steel,
    paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.57}),
    glass:new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.17,roughness:.16,depthWrite:false}),
    lit:new T.MeshBasicMaterial({vertexColors:true})
  }
  const assemblies=new Map()
  const station={filler:'fill',carousel:'fill',collator:'collate',sealer:'seal',cartoner:'case',
    robot:'pallet',turret:'pallet',upper:'pallet',fore:'pallet',wrist:'pallet',vacuum:'pallet'}
  for(const [name,finish,n,m] of header.meshes){
    const positions=new Float32Array(n*3), normals=new Float32Array(n*3), colors=new Float32Array(n*3)
    for(let i=0;i<n;i++,offset+=10){
      for(let k=0;k<3;k++){
        positions[i*3+k]=view.getInt16(offset+k*2,true)/2000
        normals[i*3+k]=view.getInt8(offset+k+6)/127
      }
      palette[view.getUint8(offset+9)].toArray(colors,i*3)
    }
    const indices=new Uint16Array(m)
    for(let i=0;i<m;i++,offset+=2)indices[i]=view.getUint16(offset,true)
    const geometry=new T.BufferGeometry()
    geometry.name='TKN/'+name+'/'+finish
    if(station[name])geometry.userData.inspection=station[name]
    if(name==='infeed'||name==='bottleCoder')geometry.userData.inspection='bottleCoder'
    if(name==='outfeed'||name==='cartonCoder')geometry.userData.inspection=name
    geometry.setAttribute('position',new T.BufferAttribute(positions,3))
    geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
    geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    geometry.setIndex(new T.BufferAttribute(indices,1))
    if(!assemblies.has(name))assemblies.set(name,[])
    assemblies.get(name).push({geometry,material:materials[finish]})
  }
  if(offset!==bytes.byteLength)throw new Error('Invalid production mesh length')
  return assemblies
}

// Metres in local storey coordinates. North is -Z.
export const levels = [
  {id:1, y:0, z:1, width:58, depth:31.6, height:4.8},
  {id:2, y:6.65, z:-9.66, width:36.5, depth:8.9, height:3.5},
  {id:3, y:12.4, z:-10, width:30.6, depth:8.2, height:4}
]
export const departments = [
  ['warehouse','Warehouse','#22A06B',1,0,-9.5,54,8],
  ['packing','Package','#db7d29',1,13.5,-.1,27,10.8],
  ['mixing','FlaskConical','#248dcc',1,-13.5,-.1,27,10.8],
  ['engineering','Wrench','#cc9218',1,13.5,9.15,27,7.7],
  ['procurement','ShoppingCart','#8075c9',2,-13.5,-9.66,9,8.5,'cmo','marketingProcurement'],
  ['hr','UsersRound','#d25e7c',1,-13.5,9.15,27,7.7],
  ['finance','Landmark','#0E7C86',2,4.5,-9.66,9,8.5,'cfo'],
  ['it','Monitor','#5467c1',2,13.5,-9.66,9,8.5,'cto'],
].map(([name,icon,color,level,x,z,width,depth,reportsTo='director',teamName=name],id)=>
  ({id,name,icon,color,level,x,z,width,depth,reportsTo,teamName,
    equipmentX:level===1?x*2/3:x}))
// Shared rooms are selectable spaces but have no reporting chain.
export const meetingRoom={
  id:departments.length,name:'meeting',icon:'Presentation',color:'#197a9e',
  level:2,x:-4.5,z:-9.66,width:9,depth:8.5
}
export const spaces=[...departments,meetingRoom]
export const mezzanine=spaces.filter(s=>s.level===2).sort((a,b)=>a.x-b.x)
// Chair centers and inward yaw, in metres relative to the table center.
export const meetingSeats=[-1,1].flatMap(side=>[
  ...[-1.92,-.64,.64,1.92].map(x=>[x,side*1.59,side===1?Math.PI:0]),
  [side*3.24,0,-side*Math.PI/2]
])
export const executives = ['chairman','ceo','cfo','cmo','cto','director']
export const management=executives.slice(2).map(key=>({
  key,teams:departments.filter(d=>d.reportsTo===key)
}))
const parents={ceo:'chairman',cfo:'ceo',cmo:'ceo',cto:'ceo',director:'ceo',assistant:'manager',
  supervisor:'assistant',leader:'supervisor',officer:'supervisor',specialist:'supervisor',operators:'leader',staff:'leader'}
export function reportingPath(department,role){
  const path=[]
  for(let key=role;key;key=key==='manager'?department.reportsTo:parents[key])path.push(key)
  return path
}

import {Vector3,Matrix4} from 'three'

const halfPi=Math.PI/2
export const freightColors={RM:'#2261bc',PM:'#008470',FG:'#d57916'}
export const mod=(x,n)=>((x%n)+n)%n
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

// One simulation minute per traffic second. A 60-minute circuit is
// exactly three signal cycles. Each 8-hour run starts 40 minutes before
// departure, leaving time for the empty truck to reach the loading bay.
export function dispatchAt(minutes,code){
  const inbound=code!=='FG'
  const phase=inbound?mod(minutes-(code==='RM'?0:60),120):mod(minutes+40,480)
  const active=phase<60
  const stage=!active?'scheduled':phase<30?(inbound?'fromCity':'toDock'):
    phase<40?(inbound?'unloading':'loadingFG'):(inbound?'returnCity':'toPort')
  const event=inbound?30:40
  return {code,phase,active,stage,next:mod(minutes+mod(event-phase,inbound?120:480),1440)}
}

// Integrate a trapezoidal velocity profile. Exact endpoints keep the
// stop-line clearances independent of playback speed and dropped frames.
function leg(t,a,b,from,to,ramp){
  const time=Math.max(0,Math.min(b-a,t-a)),left=b-a-time
  const distance=time<ramp?time*time/(2*ramp):left<ramp?
    b-a-ramp-left*left/(2*ramp):time-ramp/2
  return from+(to-from)*distance/(b-a-ramp)
}
export function truckPose(road,t){
  const first=road.startLine-2.8,last=road.endLine-2.8
  const s=t<4.85?leg(t,0,3.9,0,first,1):
    t<40?leg(t,4.85,30,first,road.dock,2.1):
    t<52.85?leg(t,40,48,road.dock,last,1.7):
    leg(t,52.85,60,last,road.end,1.05)
  const cab=road.pose(s),axle=road.pose(s-3.5)
  const trailer=Math.atan2(cab.x-axle.x,cab.z-axle.z)
  return {...cab,trailer,scale:smooth(Math.min(s,road.end-s)/5),s}
}

export function buildFreight({at,box,soft,drum,ao,sign,animateGroup,paint,fixture,lightPool},road,surface){
  const navy='#17304b',white='#f6fafc',glass='#203749',silver='#a2b3be',tyre='#182333'
  const amber='#ffc34a',cyan='#38f7cd',size=new Vector3()
  const jobs=[]
  // A recessed, side-loading bay on the warehouse's north wall.
  at(0,0,-13.73,Math.PI,()=>{
    box(0,1.49,.03,6,3.04,.11,navy)
    box(0,.035,.71,6.54,.18,1.43,silver)
    for(let i=-6;i<=6;i++)box(i*.45,.14,.72,.12,.04,1.33,navy)
    for(const x of [-3.13,3.13]){
      box(x,1.54,.08,.3,3.16,.24,silver)
      for(let i=0;i<6;i++)box(x,.22+.47*i,.22,.3,.22,.06,amber)
      box(x,3.08,.24,.36,.14,.11,cyan,fixture)
    }
    box(0,3.49,.11,6.62,.98,.31,navy)
    sign('TKN   /   01',0,3.49,.28,5.28,.81,white,navy)
    box(0,3.04,.29,5.95,.065,.12,'#ffedc5',fixture)
    lightPool(0,surface+.04,2.81,11,5,'#ffe6b8')
    for(const x of [-6.4,6.4]){
      box(x,2.09,0,4.44,2.7,.1,'#c6d4dd')
      for(let i=0;i<9;i++)box(x,.91+.29*i,.08,4.44,.042,.05,silver)
      box(x,3.57,0,4.64,.19,.35,navy)
    }
    for(let i=-5;i<=5;i++)box(i*1.35,surface+.023,3.7,.75,.012,.085,amber,paint)
  })
  let open=0
  animateGroup(m=>m.makeScale(1,1-open*.95,1).setPosition(0,1.54+1.38*open,-13.86),()=>{
    box(0,0,0,5.87,2.93,.06,'#8095a3')
    for(let i=-6;i<=6;i++)box(0,i*.22,-.04,5.87,.035,.035,silver)
  })
  function wheel(x,z){
    const side=Math.sign(x)
    for(const [dx,r,w,color] of [[0,.328,.2,tyre],[.102,.198,.018,silver],[.115,.119,.028,navy],[.134,.064,.01,silver]]){
      drum(x+side*dx,.333,z,r,w,color,undefined,[0,0,halfPi])
    }
  }
  function tractor(){
    ao(0,.89,3.45,5.09,.042)
    soft(0,.53,.8,1.53,.415,2.98,white,.105)
    soft(0,.85,1.48,1.56,.77,1.55,white,.137)
    soft(0,1.619,1.47,1.517,.94,1.534,glass,.18)
    soft(0,2.139,1.356,1.566,.482,1.43,white,.199)
    soft(0,1.6,.831,1.561,1.35,.697,white,.146)
    soft(0,.655,2.266,1.418,.429,.085,tyre,.038)
    for(const y of [.94,1.04,1.14])box(0,y,2.254,1.1,.045,.026,silver)
    box(0,1.288,2.237,1.28,.048,.037,cyan,fixture)
    sign('EV',0,1.023,2.283,.48,.225,white,navy)
    for(const side of [-1,1]){
      at(side*.79,1.06,1.51,side*halfPi,()=>sign('EV',0,0,0,.69,.305,white,'#008470'))
      for(const z of [0,1.719])wheel(.742*side,z)
      box(side*.78,.629,.845,.064,.21,.849,navy)
      box(side*.817,.64,.847,.022,.057,.602,cyan,fixture)
      box(side*.849,1.596,1.978,.152,.302,.13,navy)
      box(side*.643,.926,2.266,.173,.277,.063,'#ffffee',fixture)
      lightPool(side*.57,.045,3.54,2,4.6,'#fffceb')
    }
  }
  for(const [code,color] of Object.entries(freightColors)){
    const job={code}
    jobs.push(job)
    function move(m,trailer){
      if(!job.active)return m.makeScale(0,0,0)
      const p=job.pose
      m.makeRotationY(trailer?p.trailer:p.yaw).setPosition(p.x,surface,p.z)
      m.scale(size.setScalar(p.scale))
    }
    animateGroup(m=>move(m,false),tractor)
    animateGroup(m=>move(m,true),()=>{
      ao(0,-2.49,3.53,8.78,.04)
      box(0,.635,-2.43,1.46,.187,5.12,navy)
      box(0,.793,-2.45,1.647,.173,4.94,color)
      box(0,2.435,-2.45,1.651,.147,4.94,color)
      sign(code,0,2.518,-2.45,1.41,.89,white,color,true)
      for(const side of [-1,1]){
        const z=-2.45+side*2.423
        box(0,1.638,z,1.667,1.69,.107,color)
        for(const x of [-.61,-.22,.22,.61])box(x,1.582,z+.061*side,.041,1.496,.037,silver)
        for(const axle of [-3.022,-3.72,-4.418])wheel(.723*side,axle)
        box(side*.555,.57,-4.995,.35,.134,.057,'#ff3b32',fixture)
        lightPool(side*.53,.042,-5.087,1,1.55,'#ed3431')
        for(const y of [.35,.495])box(side*.745,y,-1.774,.065,.059,1.578,silver)
      }
      box(0,1.67,-2.45,.023,1.46,4.63,'#243140')
      box(-.795,1.647,-2.45,.083,1.52,4.84,color)
      for(let i=0;i<23;i++)box(-.852,1.643,-.19-i*.205,.063,1.537,.081,color)
      at(-.89,1.65,-2.45,-halfPi,()=>sign('TKN   '+code,0,0,0,2.94,.774,white,color))
    })
    // The warehouse-facing curtain lifts while pallet loads cross the sill.
    animateGroup(m=>{
      move(m,true)
      if(job.active){
        m.multiply(curtain.makeScale(1,1-job.open*.97,1).setPosition(0,2.35*job.open,0))
      }
    },()=>{
      box(.79,1.637,-2.45,.075,1.522,4.835,color)
      for(let i=0;i<23;i++)box(.844,1.64,-.195-i*.205,.061,1.53,.08,color)
      at(.88,1.65,-2.45,halfPi,()=>sign('TKN   '+code,0,0,0,2.94,.774,white,color))
    })
    const curtain=new Matrix4()
    for(let i=0;i<3;i++){
      animateGroup(m=>{
        if(!job.active||!job.open)return m.makeScale(0,0,0)
        const progress=smooth((job.phase-30.72-i*1.8)/4.93)
        const u=code==='FG'?1-progress:progress
        m.makeTranslation((i-1)*1.37,.11,-15.99+2.93*u)
      },()=>{
        box(0,.076,0,1.22,.148,1.16,'#ba945c')
        for(const s of [-1,1])for(const d of [-1,1]){
          if(code==='FG')box(s*.293,.602,d*.275,.56,.91,.524,'#dcaa68')
          else{
            drum(s*.293,.605,d*.275,.263,.91,code==='PM'?white:'#457dab')
            drum(s*.293,1.068,d*.275,code==='PM'?.097:.253,.019,code==='PM'?'#bc8a52':silver)
          }
        }
      })
    }
  }
  return (minutes,active)=>{
    open=0
    for(const job of jobs){
      job.active=active
      if(!active)continue
      Object.assign(job,dispatchAt(minutes,job.code))
      if(job.active){
        job.pose=truckPose(road,job.phase)
        job.open=smooth(Math.min(job.phase-30,40-job.phase)/.74)
        open=Math.max(open,job.open)
      }
    }
    return jobs
  }
}



import * as T from 'three'

const pi=Math.PI, silver='#d3d9dd', dark='#232c34', steelGray='#95a4ad'
const safety='#ffce21', white='#f9fcff'
const belt=.96, pick=5.61, lineZ=1.36, post=5.24, pivot=1.23, baseZ=-.98
const palletX=7.09, palletZ=-.56, discharge=-2.28
const upper=1.91, fore=1.97, caseHeight=.67, toolHeight=.53, stackSize=12
const smooth=(x,a,b)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const cycle=t=>t/3.6+5.32
const groupPitch=1.791, bottlePitch=groupPitch/3
export const coders={bottleCoder:-8.24,cartonCoder:4.15}
export const transfers={
  infeed:[-8.77,-7.72],
  outfeed:[-5.5,-4.39]
}
// The three pairs form a compact pack only after leaving the filler.
export function productPosition(time,order,column=0){
  const center=pick-(order-time)*groupPitch
  return center+column*T.MathUtils.lerp(bottlePitch,.258,smooth(center,-4.54,-2.61))
}
export function printing(key,t){
  const pitch=key==='bottleCoder'?bottlePitch:groupPitch
  const distance=pick+cycle(t)*groupPitch-coders[key]
  return Math.abs(distance-Math.round(distance/pitch)*pitch)<(key==='bottleCoder'?.063:.188)
}
const slot=i=>[palletX+(i%2-.5)*.96,.43+Math.floor(i/4)*caseHeight,palletZ+(Math.floor(i/2)%2-.5)*.76]

// Interpolate in tool space, then solve shoulder and elbow angles. The wrist
// compensates for the turntable and elbow to keep the suction plate level.
export function palletizerPose(t){
  const clock=cycle(t), index=Math.floor(clock)%stackSize, p=clock%1
  const [x,y,z]=slot(index)
  const travel=smooth(p,.15,.4)-smooth(p,.67,.94)
  const lift=smooth(p,.015,.16)-smooth(p,.4,.54)+smooth(p,.57,.68)-smooth(p,.92,1)
  const bottom=T.MathUtils.lerp(T.MathUtils.lerp(belt,y,travel),2.48,lift)
  const target=[T.MathUtils.lerp(pick,x,travel),bottom,T.MathUtils.lerp(lineZ,z,travel)]
  const dx=target[0]-post, dz=target[2]-baseZ, dy=bottom+caseHeight+toolHeight-pivot
  const r=Math.hypot(dx,dz), yaw=Math.atan2(-dz,dx)
  const elbow=-Math.acos(T.MathUtils.clamp((r*r+dy*dy-upper*upper-fore*fore)/(2*upper*fore),-1,1))
  const shoulder=Math.atan2(dy,r)-Math.atan2(fore*Math.sin(elbow),upper+fore*Math.cos(elbow))
  const a=new T.Matrix4().makeRotationY(yaw).setPosition(post,pivot,baseZ)
  const b=a.clone().multiply(new T.Matrix4().makeRotationZ(shoulder))
  const c=b.clone().multiply(new T.Matrix4().makeTranslation(upper,0,0)).multiply(new T.Matrix4().makeRotationZ(elbow))
  const wrist=c.clone().multiply(new T.Matrix4().makeTranslation(fore,0,0))
  return {a,b,c,wrist,target,index,p}
}

// Broad white ceiling panels and dark horizontal bands give the brushed
// housings and sealed floor a shared, self-contained reflection environment.
function reflections(){
  const w=128,h=64, pixels=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const panel=y>38&&y<54&&x%16<11
    const n=panel?255:y<28?74:y<32?36:x%32<3?195:113
    pixels.set([n,n,Math.min(255,n+6),255],4*(x+y*w))
  }
  const map=new T.DataTexture(pixels,w,h)
  map.mapping=T.EquirectangularReflectionMapping
  map.needsUpdate=true
  return map
}

export function addPackingLine({at,box,soft,drum,pipe,sphere,ao,sign,texture,signTexture,placard,glass,lit,animateGroup,asset}){
  const envMap=reflections()
  const inox=new T.MeshStandardMaterial({metalness:.76,roughness:.26,envMap,envMapIntensity:1.05})
  const epoxy=new T.MeshStandardMaterial({roughness:.24,metalness:.12,envMap,envMapIntensity:.64})
  const rail=(x,y,z,w,h,d,color=silver)=>box(x,y,z,w,h,d,color,inox)
  const roll=(x,y,z,r,h,color=silver)=>drum(x,y,z,r,h,color,inox,[0,0,pi/2])
  const sides=[-1,1]
  const screen=texture('packing touch panel',256,160,g=>{
    g.fillStyle='#113557';g.fillRect(0,0,256,160)
    g.fillStyle='#147daa';g.fillRect(0,0,256,24)
    for(let j=0;j<3;j++){
      g.fillStyle='#bdd9eb';g.fillRect(10+j*83,32,70,92)
      g.fillStyle='#267da3';g.fillRect(24+j*83,44,42,64)
      g.fillStyle='#66e6d8';g.fillRect(26+j*83,62+12*j,38,44-12*j)
    }
    for(let j=0;j<6;j++){g.fillStyle=j===0?'#7bdcb3':'#81b9d7';g.fillRect(10+j*41,132,32,18)}
  })
  function hmi(x,y,z){
    rail(x,y-.45,z-.14,.09,.98,.09)
    soft(x,y,z,.66,.64,.16,silver,.04,inox)
    box(x,y+.07,z+.09,.56,.39,.04,dark)
    placard(x,y+.07,z+.115,.49,.31,screen)
    for(const [i,c] of ['#4adc8d',dark,'#eb2313'].entries()){
      drum(x+(i-1)*.18,y-.19,z+.105,i===2?.071:.037,.09,c,lit,[pi/2,0,0])
    }
  }

  function woodenPallet(){
    for(const s of [-.86,0,.86]){
      box(s,.075,0,.15,.15,1.59,'#bb8851')
      box(s,.019,0,.23,.038,1.59,'#e7b377')
    }
    for(let i=0;i<7;i++)box(0,.175,(i-3)*.236,2,.05,.184,'#ecc08c')
  }
  // Use the local production date at startup for the simulated batch.
  const today=new Date()
  const date=[today.getFullYear(),today.getMonth()+1,today.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  const imprint=texture('date imprint',384,72,(g,w,h)=>{
    g.font='bold 59px monospace';g.textAlign='center';g.textBaseline='middle'
    g.fillStyle='#111e2c';g.fillText(date,w/2,h/2,w-6)
  })
  const caseStamp=()=>placard(0,.274,.368,.382,.072,imprint)
  function carton(coded=true){
    box(0,.335,0,.928,.654,.729,'#cf9458')
    box(0,.337,0,.94,.666,.128,'#eabc83')
    box(0,.659,0,.936,.01,.012,'#ac7145')
    box(.23,.43,.367,.24,.14,.01,white)
    for(let i=0;i<8;i++)box(.136+.025*i,.432,.375,i%3?.012:.021,.086,.006,dark)
    if(coded)caseStamp()
  }

  function dateCoder(key,x){
    asset(key,x)
    ao(x,.877,.98,.67,.034)
    const panel=texture(key,480,276,(g,w,h)=>{
      g.fillStyle='#092333';g.fillRect(0,0,w,h)
      g.fillStyle='#0b8084';g.fillRect(0,0,w,93)
      g.fillStyle=white;g.font='bold 62px Arial';g.fillText('DATE CODER',26,69)
      g.font='bold 66px monospace';g.fillText(date,31,177)
      g.fillStyle='#93f1d0';g.font='bold 42px Arial'
      g.fillText(key==='bottleCoder'?'DC 01   /   PET':'DC 02   /   CASE',30,246)
    })
    panel.userData.inspection=key
    placard(x,.654,1.096,.475,.276,panel)
    // Keep the sign below the controls, clear of the nozzle and cable.
    const label=key==='bottleCoder'?'@infeed':'@caseExit'
    sign(label,x,.218,1.072,.512,.122,white,dark).userData.inspection=key
    animateGroup((m,t)=>printing(key,t)?m.makeTranslation(x,0,0):m.makeScale(0,0,0),()=>{
      drum(-.205,1.048,.921,.044,.099,'#ffc545',lit)
      box(.186,.43,1.099,.105,.033,.01,'#54ffbe',lit)
    })
  }

  // Cutaway hall, open at the front and right like the supplied reference.
  const shell='#ececeb', beam='#89959c', trim='#aeb7ba'
  soft(0,-.137,0,17.99,.257,10.79,trim,.034)
  box(0,.014,0,17.97,.013,10.75,'#cbd0d2',epoxy)
  box(0,2.66,-5.16,17.86,5.32,.16,shell)
  rail(0,.131,-5.064,17.76,.23,.049,trim)
  // Leave an opening for bottles at conveyor height in the west wall.
  for(const [z,d] of [[-2.22,5.72],[3.77,3.1]])box(-8.84,2.66,z,.15,5.32,d,shell)
  box(-8.84,3.61,1.43,.15,3.42,1.59,shell)
  box(-8.84,.349,1.43,.15,.698,1.59,shell)
  for(const z of [.64,2.22])rail(-8.758,1.28,z,.06,1.25,.07,beam)
  for(const h of [.692,1.91])rail(-8.758,h,1.43,.06,.072,1.67,beam)
  box(-8.886,1.3,1.43,.047,1.2,1.58,dark)
  sign('TKN BEVERAGE FACTORY',0,4.3,-5.068,6.46,1.03,'#1d2933',null)
  sign('AUTOMATED BEVERAGE PACKING LINE',0,3.62,-5.067,6.53,.501,'#253442',null)

  // Rolled I sections with flanges, bolted wall plates and a ladder cable tray.
  rail(0,5.357,-5.092,17.95,.307,.119,beam)
  for(const h of [5.17,5.55])rail(0,h,-5.092,17.96,.049,.334,trim)
  for(const x of [-8.77,-4.92,4.94,8.73]){
    rail(x,2.59,-4.95,.154,5.18,.166,beam)
    rail(x,.077,-4.95,.445,.094,.445,beam)
    const end=x===-8.77?5.24:x===8.73?-.69:1.16
    rail(x,5.357,(end-5.16)/2,.057,.341,end+5.16,beam)
    for(const h of [5.17,5.55])rail(x,h,(end-5.16)/2,.21,.047,end+5.16,trim)
    rail(x,5.34,-4.865,.322,.44,.059,beam)
    for(const u of sides)for(const v of sides)sphere(x+u*.109,5.34+v*.149,-4.823,.056,.056,.045,dark)
  }
  for(const s of sides){
    const x=6.08*s
    rail(x,4.546,-4.598,4.82,.415,.51,trim)
    for(let i=-2;i<=2;i++)rail(x+i*.926,4.546,-4.599,.043,.442,.548,beam)
    for(const k of sides){
      rail(x+k*1.31,4.555,-4.326,.495,.253,.056,white)
      for(let i=-2;i<=2;i++)box(x+k*1.31,4.55+i*.044,-4.293,.433,.022,.017,dark)
    }
  }
  // Stainless utility risers and overhead round duct.
  const tube=(a,b,r=.036,c=silver)=>pipe(a,b,r,c,inox)
  tube([-8.37,4.65,-4.89],[-8.37,4.65,4.79],.18)
  for(let i=0;i<22;i++)drum(-8.37,4.65,-4.8+i*.44,.19,.026,beam,inox,[pi/2,0,0])
  drum(-8.37,4.65,4.8,.154,.025,dark,undefined,[pi/2,0,0])
  for(const z of [3.22,3.82]){
    tube([-8.59,.31,z],[-8.59,3.77,z])
    tube([-8.59,3.77,z],[-8.59,3.77,-4.96])
    rail(-8.56,1.38,z,.16,.39,.21)
    box(-8.462,1.4,z,.05,.13,.126,dark)
  }
  for(const x of [-5.99,2.92,8.28]){
    tube([x,.1,-4.94],[x,5.21,-4.94],.026)
    rail(x,1.47,-4.872,.43,.56,.21)
    sign('⚠',x,1.53,-4.756,.215,.215,dark,safety)
  }
  for(const z of [.64,.99])rail(-1.825,4.825,z,13.81,.103,.041,beam)
  for(let i=0;i<66;i++)rail(-8.62+i*.208,4.83,.817,.048,.051,.346,trim)
  for(const x of [-8.77,-4.92,4.94])tube([x,4.83,.816],[x,5.18,.816],.025)
  for(const [x,z] of [[-6.4,-3.22],[-3.46,.81],[-.36,.81],[2.57,.81],[6.51,-1.67],[6.1,-3.21]]){
    const y=z< -2?4.04:4.68
    for(const s of sides)tube([x+s*.648,y,z],[x+s*.648,5.36,z],.011)
    rail(x,y,z,1.88,.076,.204,beam)
    box(x,y-.074,z,1.8,.084,.206,'#fffdf6',lit)
  }
  function stationBoard(number,key,x,z,y){
    const w=number===5?2.59:2.38
    const board=signTexture('packing-station-'+key,'@'+key,768,288,(g,W,H,caption)=>{
      g.fillStyle='#fcfdfc';g.fillRect(0,0,W,H)
      g.textBaseline='middle';g.textAlign='center'
      g.fillStyle='#365a7b';g.font='bold 162px Arial'
      g.fillText(String(number).padStart(2,'0'),125,H/2+6,212)
      g.fillStyle='#131d24';g.font='bold 89px Arial';g.textAlign='left'
      const words=caption.toUpperCase().split(' ')
      words.forEach((word,i)=>g.fillText(word,254,words.length===1?H/2:94+104*i,487))
    })
    rail(x,y,z,w+.073,.952,.084,beam)
    placard(x,y,z+.047,w,.882,board)
    for(const s of sides)tube([x+s*.773,y+.476,z],[x+s*.773,4.826,z],.014,beam)
  }
  stationBoard(1,'fill',-6.61,.82,3.906)
  stationBoard(2,'collate',-3.39,.82,3.844)
  stationBoard(3,'seal',-.43,.82,3.844)
  stationBoard(4,'case',2.56,.82,3.844)
  rail(6.836,4.825,-1.67,3.788,.067,.069,beam)
  for(const x of [4.94,8.73])tube([x,4.825,-1.67],[x,5.18,-1.67],.026)
  stationBoard(5,'pallet',6.54,-1.67,3.85)

  // Painted access aisle, loading marks and front handrails.
  const stripe=(x,z,w,d)=>box(x,.028,z,w,.011,d,safety)
  stripe(-.82,3.12,15.51,.063)
  stripe(-.82,5.03,15.51,.063)
  stripe(6.91,2.44,.062,1.422)
  stripe(-8.52,4.08,.062,1.96)
  for(const x of [-4.978,-1.912,1.097]){
    stripe(x,2.639,1.02,.046)
    for(const s of sides)stripe(x+s*.489,2.88,.046,.49)
    for(let j=-2;j<=2;j++)box(x+j*.156,.031,2.88,.061,.012,.518,safety,undefined,[0,.466,0])
  }
  for(const [x,w] of [[-7.02,2.81],[-2.41,2.19],[3.66,6.46]]){
    const count=Math.ceil(w/1.57)
    for(let i=0;i<=count;i++){
      const u=x-w/2+i*w/count
      tube([u,.03,5.074],[u,.915,5.074],.025)
      drum(u,.057,5.074,.066,.057,beam,inox)
    }
    for(const h of [.472,.914])roll(x,h,5.074,.024,w)
  }
  function caution(x,z,w,yaw=0){
    at(x,0,z,yaw,()=>{
      stripe(0,0,w,.135)
      for(let j=.09;j<w-.04;j+=.171)box(j-w/2,.038,0,.079,.008,.148,dark,undefined,[0,.49,0])
    })
  }
  caution(-4.558,5.03,1.93)
  for(const s of sides){
    caution(palletX,palletZ+discharge+s*1.005,2.48)
    caution(palletX+s*1.24,palletZ+discharge,2.133,pi/2)
  }
  // Control panels, staged carton blanks and high-visibility operators.
  for(const x of [-6.65,-5.71]){
    soft(x,1.12,-4.49,.927,2.14,.708,'#dce0de',.04,inox)
    rail(x+.348,1.14,-4.114,.04,.297,.04,dark)
    for(let j=0;j<6;j++)rail(x,.379+j*.051,-4.128,.493,.02,.036,dark)
    placard(x,1.786,-4.115,.42,.259,screen)
    for(const s of sides)drum(x+s*.124,1.444,-4.103,.047,.037,s>0?safety:'#c02315',undefined,[pi/2,0,0])
  }
  function blanks(x,z,w,qty){
    ao(x,z,w*1.87,1.88,.036)
    for(const i of [-1,0,1])box(x+i*w*.407,.12,z,.131,.139,.95,'#b08253')
    for(let j=0;j<5;j++)box(x,.214,z+(j-2)*.191,w+.097,.067,.151,'#e3b687')
    for(let j=0;j<qty;j++){
      box(x,.303+j*.112,z,w,.107,.866,'#c8965b')
      box(x,.253+j*.112,z,w+.006,.013,.874,'#845936')
    }
    for(const s of sides)box(x+s*w*.269,.245+qty*.056,z,.017,qty*.112+.012,.876,'#85603a')
  }
  blanks(-1.85,-3.656,1.08,8)
  blanks(-.585,-3.743,1.211,10)
  blanks(1.921,2.757,.846,7)
  function operator(x,z,yaw){
    at(x,0,z,yaw,()=>{
      const navy='#263445',vest='#d4e74a',skin='#cf976e'
      ao(0,0,1.38,1.02,.037)
      for(const s of sides){
        pipe([s*.124,.826,0],[s*.163,.134,.056*s],.095,navy)
        soft(s*.163,.105,.067+.056*s,.181,.145,.31,dark,.048)
        pipe([s*.212,1.298,0],[s*.293,1.019,.026],.083,navy)
        pipe([s*.293,1.019,.026],[s*.143,1.114,.319],.066,navy)
        sphere(s*.143,1.114,.319,.137,.127,.118,skin)
      }
      soft(0,1.084,0,.458,.566,.313,vest,.091)
      box(0,1.245,.156,.145,.274,.024,navy)
      for(const h of [.922,1.034])soft(0,h,0,.465,.061,.329,silver,.026,inox)
      for(const s of sides)box(s*.159,1.216,0,.048,.306,.318,silver,inox)
      drum(0,1.389,0,.092,.159,skin)
      sphere(0,1.547,.02,.351,.408,.336,skin)
      sphere(0,1.673,0,.418,.313,.417,white)
      drum(0,1.646,.045,.229,.044,white)
      box(0,1.115,.361,.365,.226,.036,dark,undefined,[-.826,0,0])
    })
  }
  operator(-5.836,-.733,.116)
  operator(3.24,-1.02,1.42)

  at(0,0,lineZ,0,buildConveyor)
  function buildConveyor(){
    for(const [key,x] of Object.entries(coders))dateCoder(key,x)
    // Two independently supported twin-lane chains flank the rotary filler.
    for(const [key,[a,b]] of Object.entries(transfers)){
      const x=(a+b)/2
      asset(key,x)
      ao(x,0,1.55,1.22,.033)
      if(key==='outfeed')sign('@outfeedPlate',x,.848,.402,.622,.132,white,dark).userData.inspection=key
      slats(a,b,8,.30,[-.161,.161])
    }
    box(-6.61,.919,0,2.22,.077,.647,'#277f83')
    for(const s of sides)rail(-6.61,1.109,s*.295,2.22,.046,.033)
    // The wider pack belt begins at the entrance to the collator.
    rail(.872,.805,0,10.524,.18,1.02)
    box(-.3675,.913,0,8.045,.079,.97,'#277f83')
    for(const s of sides){
      rail(.872,.87,s*.54,10.524,.21,.08)
      rail(.872,1.14,s*.462,10.524,.044,.05)
      for(let i=0;i<8;i++){
        const x=-4.16+1.44*i
        rail(x,.616,s*.509,.073,1.08,.071)
        drum(x,.081,s*.509,.09,.1,dark)
        box(x,1.102,s*.514,.111,.11,.096,dark)
      }
    }
    function slats(start,end,count,width,lanes=[0]){
      const pitch=(end-start)/count
      animateGroup((m,t)=>m.makeTranslation((cycle(t)*groupPitch)%pitch,0,0),()=>{
        for(const z of lanes)for(let i=0;i<count;i++)box(start+i*pitch,.957,z,.014,.006,width,'#80b9b8')
      })
    }
    slats(transfers.infeed[1],transfers.outfeed[0],18,.62)
    slats(-4.39,3.655,47,.94)

    for(let i=0;i<16;i++)drum(3.739+i*.152,.917,0,.043,.958,silver,inox,[pi/2,0,0])

    // Each group of six moves through the same stations on the same clock.
    // Include the leading pair of the next group as it crosses the inlet.
    for(let i=0;i<9;i++){
      const phase=(from,to,build,flavour=null,column=0)=>animateGroup((m,t)=>{
        const time=cycle(t)
        const order=Math.floor(time)+1+i
        const x=productPosition(time,order,column)
        const center=column?productPosition(time,order):x
        if(x<from||center>=to||(flavour!==null&&Math.floor(order/stackSize)%2!==flavour))m.makeScale(0,0,0)
        else m.makeTranslation(x,belt,0)
      },build)
      const bottles=(from,flavour,fn)=>{
        for(let j=-1;j<=1;j++)phase(from,2.54,()=>{
          for(const s of sides)fn(0,s*.138)
        },flavour,j)
      }
      bottles(-8.73,null,(x,z)=>{
        drum(x,.227,z,.116,.454,'#a3d6f4',glass)
        for(const y of [.016,.052,.419])drum(x,y,z,.118,.014,'#77b2ce',glass)
        sphere(x,.451,z,.231,.152,.231,'#d3e9f5',glass)
        drum(x,.517,z,.052,.118,white,inox)
        drum(x,.54,z,.064,.013,'#bdd8e4',inox)
      })
      bottles(coders.bottleCoder,null,(x,z)=>{
        at(x,.356,z+Math.sign(z)*.117,z<0?pi:0,()=>placard(0,0,0,.15,.029,imprint))
      })
      for(const flavour of [0,1])bottles(-6.57,flavour,(x,z)=>{
        const c=flavour?'#ee7f18':'#179bd9'
        drum(x,.216,z,.109,.409,flavour?'#ffbb52':'#8bd5ef')
        drum(x,.229,z,.119,.14,white)
        drum(x,.225,z,.122,.07,c)
        drum(x,.601,z,.069,.069,c)
      })
      phase(-.28,2.54,()=>soft(0,.327,0,.823,.652,.574,'#ebfcff',.055,glass))
      phase(2.54,pick,()=>carton(false))
      phase(coders.cartonCoder,pick,caseStamp)
    }

    // Editable machine assemblies share the carrier path and animated pivots.
    for(const [x,w,d,key] of [[-6.61,2.22,2.02,'filler'],[-3.39,2,1.91,'collator'],
      [-.43,2,1.83,'sealer'],[2.56,2.14,2,'cartoner']]){
      asset(key,x)
      ao(x,0,w*1.52,d*1.69,.034)
      hmi(x+(key==='sealer'?.31:w*.5-.12),(key==='sealer'||key==='cartoner') ? .725 : 1.712,d/2+.158)
    }
    animateGroup((m,t)=>m.makeRotationY(t*.57).setPosition(-6.61,0,0),()=>asset('carousel'))
    // Collation guides converge around a two-by-three pack.
    for(const s of sides){
      pipe([-4.34,1.27,.446*s],[-2.5,1.27,.305*s],.033,silver,inox)
      rail(-3.39,2.298,s*.57,1.63,.094,.103)
      animateGroup((m,t)=>m.makeTranslation(0,0,s*.104*(1+Math.cos(2*pi*cycle(t)))),()=>{
        rail(-3.39,1.397,s*.308,1.055,.27,.064)
        for(const x of [-3.78,-3])rail(x,1.798,s*.308,.076,.802,.073)
      })
    }
    animateGroup((m,t)=>m.makeTranslation(0,-.73*Math.pow(Math.sin(pi*(cycle(t)-.109)),12),0),
      ()=>rail(.433,1.964,0,.097,.098,.938))
  }

  // Fenced palletizing cell with a feed opening and a roller transfer to dispatch.
  function fence(x,z,length,yaw){
    at(x,0,z,yaw,()=>{
      for(const s of sides){
        box(length*s/2,1.32,0,.105,2.609,.109,safety)
        box(length*s/2,.137,0,.186,.27,.183,dark)
      }
      for(const h of [.221,2.526])box(0,h,0,length,.062,.052,dark)
      for(let i=.15;i<length;i+=.185)box(i-length/2,1.37,0,.016,2.32,.016,dark)
      for(let i=.39;i<2.52;i+=.191)box(0,i,0,length,.016,.016,dark)
    })
  }
  fence(4.366,-.69,2.54,pi/2)
  fence(5.135,-1.96,1.538,0)
  fence(8.233,-.69,2.54,pi/2)
  fence(7.286,.58,1.894,0)
  fence(4.637,.58,.542,0)
  at(3.921,0,-1.024,-pi/2,()=>hmi(0,1.444,0))
  for(const s of sides)rail(palletX+s*1.081,.13,-1.692,.087,.213,3.982)
  for(let j=0;j<21;j++)roll(palletX,.148,.191-j*.19,.078,2.13)
  ao(post,baseZ,2.83,2.48,.034)
  asset('robot',post,0,baseZ)
  let pose
  animateGroup((m,t)=>{pose=palletizerPose(t);m.copy(pose.a)},()=>asset('turret'))
  for(const [key,pivot] of [['upper','b'],['fore','c'],['wrist','wrist']]){
    animateGroup(m=>m.copy(pose[pivot]),()=>asset(key))
  }
  animateGroup(m=>m.identity().copyPosition(pose.wrist),()=>asset('vacuum'))
  animateGroup(m=>pose.p<.555?m.makeTranslation(...pose.target):m.makeScale(0,0,0),carton)

  // A finished pallet rolls out while the next empty one rises into position.
  // Reuse the same pallet meshes across cycles, including when time is paused.
  for(let n=0;n<2;n++){
    const offset=()=>discharge*smooth(pose.p,.68,1)
    const place=(m,layer=-1)=>{
      const full=pose.index===stackSize-1
      const outgoing=n===1
      const visible=outgoing||layer<pose.index||(layer===pose.index&&pose.p>=.555)
      if(!visible){m.makeScale(0,0,0);return}
      const travel=outgoing?discharge:full?offset():0
      const height=outgoing?-2.65*smooth(pose.index+pose.p,10.1,11.65):0
      const [x,y,z]=layer<0?[palletX,.23,palletZ]:slot(layer)
      m.makeTranslation(x,y+height,z+travel)
    }
    animateGroup(m=>place(m),woodenPallet)
    for(let i=0;i<stackSize;i++)animateGroup(m=>place(m,i),carton)
  }
  animateGroup(m=>m.makeTranslation(palletX,-.23+.46*smooth(pose.index+pose.p,11.91,12),palletZ),woodenPallet)
}

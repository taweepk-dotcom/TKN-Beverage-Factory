// Removable weather envelope for exterior shots. Coordinates are relative
// to L1 so the cutaway and exploded floors keep their original geometry.
export function addEnvelope({box,drum,at,sign,fixture}){
  const navy='#1a3548',trim='#d2dce2',steel='#a3b0bc',teal='#0d8386',pane='#335772'
  function roof(y,z,width,depth){
    box(0,y,z,width,.28,depth,trim)
    for(const s of [-1,1]){
      box(0,y+.14,z+s*depth/2,width+.14,.35,.14,steel)
      box(0,y-.22,z+s*depth/2,width+.14,.34,.12,teal)
      box(s*width/2,y+.14,z,.13,.35,depth,steel)
      box(s*width/2,y-.22,z,.13,.34,depth,teal)
    }
    for(let x=1-width/2;x<width/2;x+=1.08)box(x,y+.17,z,.054,.058,depth-.15,'#bbc7d0')
  }
  function windows(y,z,count){
    const span=2.1*count
    box(0,y,z,span+.28,2.05,.19,navy)
    for(let i=0;i<count;i++){
      const x=2.1*(i-(count-1)/2)
      box(x,y,z,2,1.79,.22,i%4===0?'#486a7d':pane)
      box(x,y+.69,z,1.96,.06,.24,steel)
      if(i%3!==0)box(x,y+.65,z,1.69,.074,.25,'#ffe4b0',fixture)
    }
    box(0,y-1,z,span+.42,.15,.48,trim)
  }
  roof(6.18,4.06,54.79,18.92)
  roof(11.66,-9.68,36.74,9.1)
  roof(16.52,-10,30.69,8.64)
  // Long banks of framed photovoltaic modules and translucent rooflights.
  for(const side of [-1,1]){
    const x=side*8.63
    for(const z of [-2.19,9.55]){
      box(x,6.52,z,14.86,.29,3.84,steel)
      for(let i=-4;i<=4;i++)for(const row of [-1,1]){
        const u=x+i*1.63,v=z+row*.925
        box(u,6.69,v,1.56,.085,1.78,'#254962')
        box(u,6.74,v,.028,.012,1.74,'#7198ad')
        box(u,6.74,v,1.53,.012,.03,'#7198ad')
      }
    }
    box(x,6.49,3.66,13.9,.3,1.63,steel)
    for(let i=-4;i<=4;i++)box(x+1.519*i,6.73,3.66,1.45,.25,1.49,'#87bfce')
    const a=side*Math.PI/2
    at(side*27.12,0,4.04,a,()=>{
      box(0,3.33,0,18.47,5.42,.15,trim)
      windows(3.5,.138,8)
    })
    at(side*22.5,0,-9.58,0,()=>{
      roof(6.18,0,9.15,8.74)
      at(side*4.62,0,0,a,()=>{
        box(0,3,0,8.53,5.96,.15,trim)
        windows(3.5,.138,3)
      })
    })
    at(side*18.13,0,-9.68,a,()=>{
      box(0,8.19,0,8.88,6.28,.13,trim)
      windows(9,.118,3)
    })
    at(side*15.11,0,-10,a,()=>{
      box(0,14.47,0,8.15,3.74,.16,trim)
      windows(14.64,.104,3)
    })
    for(const z of [-12.12,-9.57,-7.02]){
      const u=11.67*side
      box(u,17,z,3.94,.51,2.26,'#849ba8')
      box(u,17.31,z,3.99,.13,2.29,trim)
      for(const d of [-.917,.917]){
        drum(u+d,17.405,z,.807,.077,navy)
        drum(u+d,17.49,z,.217,.11,steel)
        for(let i=0;i<6;i++)box(u+d,17.45,z,1.56,.037,.044,'#92a3ac',undefined,[0,i*Math.PI/6,0])
      }
    }
    for(let i=0;i<9;i++)box(side*(9+i*1.016),2.84,-13.724,.062,5.62,.088,steel)
    box(side*13.07,3,-13.805,7.76,1.23,.13,navy)
    for(let i=-2;i<=2;i++)box(side*13.07+i*1.49,3,-13.89,1.4,1.09,.072,pane)
  }
  windows(9.09,-14.138,16)
  windows(14.67,-14.054,14)
  box(0,9.08,-5.34,36,4.48,.15,trim)
  windows(9,-5.211,16)
  box(0,14.48,-6.07,29.95,3.84,.17,trim)
  windows(14.61,-5.91,14)
  box(0,3.52,13.12,54,4.96,.17,trim)
  windows(4.26,13.26,24)
  at(0,0,-10,0,()=>{
    box(0,16.79,0,14.49,.19,5.47,navy)
    sign('TKN',0,16.902,0,11.71,4.96,'#fcffff',navy,true)
    box(0,16.9,2.5,14.43,.06,.24,teal)
  })
}


// A repeating local solar day, without assuming a latitude or requesting GPS.
function fade(low,high,x){
  const u=Math.min(1,Math.max(0,(x-low)/(high-low)))
  return u*u*(3-2*u)
}

export function lightAt(minutes){
  const hour=((minutes%1440+1440)%1440)/60
  const distance=Math.abs(hour-12)
  const angle=(hour-12)*Math.PI/12
  const elevation=Math.max(0,Math.cos(angle))
  const daylight=1-fade(4.65,7.15,distance)
  const direct=1-fade(5.1,6.22,distance)
  const lamps=fade(4.65,6.52,distance)
  const amber=fade(2.9,5.92,distance)*(1-fade(5.92,7.1,distance))
  const phase=distance>6.75?'night':distance<4.9?'daylight':hour<12?'dawn':'dusk'
  return {daylight,direct,lamps,amber,phase,elevation,
    // East (+X) in the morning, west (-X) in the evening.
    sunX:-Math.sin(angle),sunY:.15+1.08*elevation,sunZ:.39+.28*elevation}
}

export function clockText(minutes){
  return [Math.floor(minutes/60),Math.floor(minutes%60)].map(n=>String(n).padStart(2,'0')).join(':')
}

export function localMinutes(date=new Date()){
  return date.getHours()*60+date.getMinutes()
}

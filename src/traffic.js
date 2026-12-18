// Seconds on the production clock. Leave time after amber for a vehicle
// that entered on the last green frame to get clear of the other approach.
export const signalCycle=20
const phases={
  perimeter:{start:0,green:7,amber:2},
  city:{start:12,green:5,amber:2}
}
const phaseTime=(time,phase)=>((time+7.5-phase.start)%signalCycle+signalCycle)%signalCycle

export function signalAt(approach,time){
  const phase=phases[approach]
  const elapsed=phaseTime(time,phase)
  return elapsed<phase.green?'green':elapsed<phase.green+phase.amber?'amber':'red'
}

// Each leg runs from one stop position to the next, measured along the
// actual lane, including bends. Integrate the ramps analytically so a
// skipped frame or a pause cannot move a car through a red signal.
const ramp=1.35, reaction=.35
export function makeDriver(stops,length,speed,initialDistance,initialTime=0){
  const rampDistance=speed*ramp/2
  function leg(start,distance,index){
    const stop=stops[index]
    const span=(stop.distance-distance+length)%length || length
    const arrival=start+span/speed
    // Check when the front bumper would enter, not the centre of the car.
    const entry=arrival+stop.gap/speed
    if(signalAt(stop.approach,entry)==='green'){
      return {start,distance,index,end:arrival}
    }
    const elapsed=phaseTime(entry,phases[stop.approach])
    const brake=arrival-ramp/2
    const release=Math.max(brake+ramp,entry+signalCycle-elapsed)+reaction
    return {start,distance,index,brake,release,end:release+ramp}
  }
  let current
  return time=>{
    if(!current||time<current.start){
      current=leg(initialTime,initialDistance,0)
    }
    while(time>=current.end){
      const {end,index,release}=current
      const next=stops[index].distance+(release===undefined?0:rampDistance)
      current=leg(end,next,(index+1)%stops.length)
    }
    const {start,distance,index,brake,release}=current
    if(brake===undefined||time<brake)return (distance+speed*(time-start))%length
    const stop=stops[index].distance
    const slowing=Math.max(0,brake+ramp-time)
    const accelerating=Math.max(0,time-release)
    return stop+speed*(accelerating**2-slowing**2)/(2*ramp)
  }
}

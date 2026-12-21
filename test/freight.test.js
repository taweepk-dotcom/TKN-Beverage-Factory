import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dispatchAt,truckPose} from '../src/freight.js'
import {createTraffic,truckRoad} from '../src/road.js'
import {signalAt} from '../src/traffic.js'

test('the 24-hour timetable alternates RM and PM, dispatches FG every eight hours and wraps through midnight',()=>{
  const loads=[],departures=[]
  for(let minute=0;minute<1440;minute++){
    const visits=['RM','PM','FG'].map(code=>dispatchAt(minute,code))
    const occupied=visits.filter(job=>['loadingFG','unloading'].includes(job.stage))
    assert.ok(occupied.length<=1)
    assert.equal(visits.filter(job=>job.active&&job.code!=='FG').length,1)
    for(const job of visits){
      assert.deepEqual(job,dispatchAt(minute-1440,job.code))
      if(job.stage==='unloading'&&job.phase===30)loads.push([minute,job.code])
      if(job.stage==='toPort'&&job.phase===40)departures.push(minute)
    }
  }
  assert.deepEqual(loads,Array.from({length:24},(_,i)=>[60*i+30,i%2?'PM':'RM']))
  assert.deepEqual(departures,[0,480,960])
  assert.equal(dispatchAt(1439,'FG').next,0)
  assert.equal(dispatchAt(1439,'RM').next,30)
})

test('both EV circuits brake, enter on green, dwell at the bay and depart west',()=>{
  const pose=t=>truckPose(truckRoad,t)
  assert.equal(pose(0).scale,0)
  assert.equal(pose(60).scale,0)
  assert.ok(pose(2).x< -40&&pose(2).yaw>0)
  assert.ok(pose(59).x< -40&&pose(59).yaw<0)
  // The outbound truck takes the shared straight/right lane, next to the centre lines.
  assert.ok(Math.abs(pose(49).x+34.64)<1e-6)
  for(const t of [30,31,35,39.99,40]){
    const p=pose(t)
    assert.ok(Math.abs(p.x-2.45*Math.sin(p.trailer))<1e-5)
    assert.ok(Math.abs(p.z+16.12)<1e-5)
  }
  for(const [line,approach,stop] of [[truckRoad.startLine,'city',4],[truckRoad.endLine,'perimeter',49]]){
    assert.ok(Math.abs(line-pose(stop).s-2.8)<1e-6)
    assert.deepEqual(pose(stop),pose(stop+.7))
    for(const offset of [0,20]){
      let t=stop
      while(t<60&&pose(t).s+2.3<line)t+=.01
      assert.ok(t<60)
      assert.equal(signalAt(approach,t+offset),'green')
    }
  }
  let last=pose(0)
  for(let i=1;i<=6000;i++){
    const p=pose(i/100)
    // Longer perimeter, same dock appointment. Peak speed stays below 7.6 m/s.
    assert.ok(p.s>=last.s&&Math.hypot(p.x-last.x,p.z-last.z)<.076)
    assert.ok(Math.cos(p.yaw-last.yaw)>.9998&&Math.cos(p.trailer-last.trailer)>.9998)
    last=p
  }
})

test('the trucks and adjacent cars have clearance throughout the busiest hour, even after a time jump',()=>{
  const cars=createTraffic(true)
  function samples(p,offsets){
    return offsets.map(d=>{
      const angle=d<0?p.trailer??p.yaw:p.yaw
      return [p.x+d*Math.sin(angle),p.z+d*Math.cos(angle)]
    })
  }
  for(let tick=0;tick<8000;tick++){
    const minute=440+tick/100
    const trucks=['RM','PM','FG'].map(code=>dispatchAt(minute,code)).filter(j=>j.active)
      .map(j=>samples(truckPose(truckRoad,j.phase),[-4.2,-3,-2,-1,0,1,1.55]))
    const others=cars.map(car=>samples(car.pose(120+minute),[-1,0,1]))
    for(const truck of trucks){
      for(const other of others)for(const [x,z] of truck)for(const [u,v] of other){
        assert.ok(Math.hypot(x-u,z-v)>1.83,'Overlap at '+minute)
      }
      others.push(truck)
    }
  }
  for(const car of cars){
    const before=car.pose(120+1440),after=car.pose(120)
    assert.ok(Math.hypot(before.x-after.x,before.z-after.z)<1e-6)
  }
})

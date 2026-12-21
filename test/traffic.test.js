import {test} from 'node:test'
import assert from 'node:assert/strict'
import {signalAt,signalCycle} from '../src/traffic.js'
import {createTraffic} from '../src/road.js'

test('the two approaches alternate with amber and all-red clearance',()=>{
  const phases=[]
  for(let i=0;i<signalCycle*10;i++){
    const time=i/10
    const phase=['city','perimeter'].map(road=>{
      const color=signalAt(road,time)
      assert.equal(signalAt(road,time+signalCycle),color)
      return color
    }).join('/')
    if(phases.at(-1)!==phase)phases.push(phase)
  }
  assert.deepEqual(phases,['red/amber','red/red','green/red','amber/red','red/red','red/green','red/amber'])
})

// Signed front-bumper distances to the three painted stop lines. Restrict
// each measurement to its own inbound lanes, before the vehicles turn.
function approach({x,z,yaw},van){
  const front=van?2.09:1.8
  if(x<-43&&z<1&&z>-4&&Math.sin(yaw)>.99)return ['city',-44.83-x-front]
  if(x>-35.84&&x<-31&&z<-5&&Math.cos(yaw)>.99)return ['north',-7.89-z-front]
  if(x<-35.84&&x>-41&&z>7&&Math.cos(yaw)<-.99)return ['south',z-9.89-front]
  return []
}

test('all three approaches brake behind the line and only enter on green',()=>{
  const vehicles=createTraffic()
  const stopped=new Set(),crossed=new Set()
  for(const {pose,van} of vehicles){
    let prev=pose(0)
    for(let i=1;i<=24000;i++){
      const time=i/100,now=pose(time)
      const [name,gap]=approach(now,van)
      const [last,priorGap]=approach(prev,van)
      if(name&&name===last){
        const signal=signalAt(name==='city'?'city':'perimeter',time)
        if(gap<=0&&priorGap>0){
          assert.equal(signal,'green',name+' entered at '+time)
          crossed.add(name)
        }
        if(Math.abs(gap-priorGap)<1e-9&&signal==='red'){
          assert.ok(Math.abs(gap-.5)<1e-5)
          stopped.add(name)
        }
      }
      prev=now
    }
  }
  assert.deepEqual([...stopped].sort(),['city','north','south'])
  assert.deepEqual(crossed,stopped)
})

test('traffic stays synchronized after a pause, skipped frames or a replay',()=>{
  const vehicles=createTraffic()
  const sample=time=>vehicles.map(v=>v.pose(time))
  const expected=sample(147.53)
  assert.deepEqual(sample(147.53),expected)
  sample(0)
  for(let i=0;i<1475;i++){
    const cars=sample(i/10)
    for(const [j,a] of cars.entries())for(const b of cars.slice(j+1)){
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2,'Vehicle overlap at '+i/10)
    }
  }
  assert.deepEqual(sample(147.53),expected)
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clockText,lightAt,localMinutes} from '../src/lighting.js'

test('clock uses local time and wraps at midnight',()=>{
  assert.equal(clockText(localMinutes(new Date(2026,11,17,0,3,17))),'00:03')
  assert.equal(clockText(1439),'23:59')
  assert.deepEqual(lightAt(1440),lightAt(0))
  assert.deepEqual(lightAt(-1),lightAt(1439))
})

test('sun crosses the sky and artificial lighting takes over at dusk',()=>{
  const [dawn,day,dusk,night]=[6,12,18,22].map(h=>lightAt(60*h))
  assert.deepEqual([dawn,day,dusk,night].map(t=>t.phase),['dawn','daylight','dusk','night'])
  assert.ok(dawn.sunX>0 && dusk.sunX<0 && day.sunY>dawn.sunY)
  assert.equal(day.direct,1)
  assert.equal(day.lamps,0)
  assert.equal(night.direct,0)
  assert.equal(night.lamps,1)
  for(const t of [dawn,dusk])assert.ok(t.amber>.9 && t.lamps>0 && t.lamps<1)
})

test('every minute has continuous light levels, including overnight',()=>{
  let prev=lightAt(0)
  for(let i=1;i<=1440;i++){
    const now=lightAt(i)
    for(const k of ['daylight','direct','lamps','amber']){
      assert.ok(now[k]>=0 && now[k]<=1)
      assert.ok(Math.abs(now[k]-prev[k])<.03)
    }
    assert.ok(now.daylight+now.lamps>=.99)
    assert.ok(i<=720 ? now.lamps<=prev.lamps : now.lamps>=prev.lamps)
    prev=now
  }
})

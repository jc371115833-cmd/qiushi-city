import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Mesh,Vector3} from 'three'
import {armorSize,pilotHiddenAt,seatCore,seatedAt} from '../engine/flight/nanoFit'
import {SkyArmor} from '../engine/flight/skyArmor'

test('胸芯跟随衣物表面，肩颈就位后与胸甲对齐，切换角色不会沿用上一人的位置',t=>{
  const armor=new SkyArmor()
  t.after(()=>armor.dispose())
  const pilot=new Group()
  pilot.position.set(80,21.076,113)
  pilot.rotation.y=2.3
  pilot.scale.setScalar(.92)
  armor.root.position.set(80,21.04,113)
  armor.root.rotation.copy(pilot.rotation)
  const chest=new Vector3(-.019,1.27,.149)
  function at(progress:number){
    const core=seatCore(chest.clone(),pilot,armor.root.position.y,progress)
    armor.update(0,progress,0,0,0,0,0,0,false,0,undefined,core)
    return armor.core.getWorldPosition(new Vector3())
  }
  assert.ok(at(.125).distanceTo(pilot.localToWorld(chest.clone()))<1e-6)
  const contact=at(.125),midway=at(.23),lock=at(seatedAt)
  assert.ok(midway.y>contact.y&&midway.y<lock.y)
  assert.ok(armor.core.position.distanceTo(new Vector3(0,1.36,.198))<1e-6)
  assert.ok(at(.125).distanceTo(contact)<1e-6)
  armor.update(0,1,0,0,0,0,0,0)
  assert.ok(armor.core.getWorldPosition(new Vector3()).distanceTo(lock)<1e-6)
})

test('拍胸前整套装甲保持隐藏，头盔在四肢后出现，反向卸甲时依次退回',t=>{
  const armor=new SkyArmor()
  t.after(()=>armor.dispose())
  const stages:[number,number[]][]=[
    [.125,[]],[.2,[0]],[.30,[0,3]],[.4,[0,1,3]],[.6,[0,1,3,4]],[.76,[0,1,3,4]],
    [.81,[0,1,2,3,4]],[pilotHiddenAt,[0,1,2,3,4]]
  ]
  for(const [fit,expected] of [...stages,...stages.slice().reverse()]){
    armor.update(0,fit,0,0,0,0,0,0)
    const visible=new Set<number>()
    armor.root.traverseVisible(mesh=>{
      if(!(mesh instanceof Mesh))return
      const region=mesh.geometry.getAttribute('nanoZone')
      if(region)visible.add(region.getX(0))
    })
    assert.deepEqual([...visible].sort(),expected)
  }
})

test('按角色头部和肩宽调整外甲，胸芯贴合衣物，不改变人物身高和骨架',t=>{
  const suit=new SkyArmor()
  t.after(()=>suit.dispose())
  const pilot=new Group()
  pilot.position.set(15,20.076,14)
  pilot.scale.setScalar(.98)
  pilot.rotation.y=-.77
  suit.root.position.set(15,20.04,14)
  suit.root.rotation.copy(pilot.rotation)
  const mark=(name:string,x:number,y:number)=>{
    const obj=new Group()
    obj.name=name
    obj.position.set(x,y,0)
    pilot.add(obj)
    return obj
  }
  const head=mark('head',0,1.46)
  const l=mark('upperarm_L',.15,1.24),r=mark('upperarm_R',-.15,1.24)
  const rig=()=>[pilot,head,l,r].map(o=>[o.position.toArray(),o.scale.toArray(),o.quaternion.toArray()])
  const original=rig(),base=suit.root.position.y
  const small=armorSize(pilot,base)
  suit.root.scale.copy(small)
  const chest=new Vector3(0,1.18,.15)
  for(const fit of [.12,.45,.88,1,.56,0,.21,.83,1]){
    const center=seatCore(chest.clone(),pilot,base,fit,small)
    suit.update(0,fit,0,0,0,0,0,0,false,0,undefined,center)
    if(fit===.12)assert.ok(suit.core.getWorldPosition(new Vector3()).distanceTo(pilot.localToWorld(chest.clone()))<1e-6)
    if(fit===1)assert.ok(Math.abs(suit.core.getWorldPosition(new Vector3()).y-base-small.y*1.36)<1e-6)
    assert.deepEqual(rig(),original)
  }
  l.position.x=.19;r.position.x=-.19
  const broad=armorSize(pilot,base)
  assert.ok(broad.x>small.x&&broad.y===small.y)
  head.position.y+=.19
  const tall=armorSize(pilot,base)
  assert.ok(tall.y>broad.y+.1)
  pilot.position.y+=24
  assert.ok(tall.distanceTo(armorSize(pilot,base+24))<1e-6)
})

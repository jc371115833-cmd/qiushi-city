import * as THREE from 'three'
import { createCrowd, population } from '../../../gameplay/roaming/pedestrians.js'

// Campus visitors volunteer their own greetings. Keep them independent of
// clothing, skin tone and the three named exchange partners.
const greetings = [
  ['Rui', 'Olá!'], ['Emi', 'こんにちは！'], ['Mina', 'Hi!', '图书馆开架书库藏了纸飞机！', 'Find a paper plane in Open Stacks!'],
  ['Amir', 'Salom!'], ['Inès', 'Bonjour !'], ['Lina', '¡Hola!'],
  ['Jonas', 'Hallo!'], ['Pim', 'สวัสดี!'], ['Nia', 'Jambo!'],
]

export function createPedestrians(scene, walker, colliders, surfaceHeight, walks) {
  const { people, stand, welcome } = population(walks)
  for (const { pose, station, profile } of walks.ambassadors) {
    Object.assign(stand(...pose), {
      guide: true, station, profile, name: profile.name, gear: station ? 'bag' : 'cap',
      shirt: new THREE.Color(profile.color), height: 0.958 + station * 0.023,
    })
  }
  for (const p of people) {
    const { index } = p
    const visitor = index % 3 === 1 ? greetings[Math.floor(index / 3) % greetings.length] : null
    if (visitor && !p.profile) p.name = visitor[0]
    p.greeting = visitor ? visitor[1] + ' ' + (visitor[2] ?? '你好！')
      : ['你好呀！', '嗨，同学！', '一起去湖边吧！', '今天风真舒服！'][index % 4]
    p.greetingEn = visitor ? visitor[1] + ' ' + (visitor[3] ?? 'Hello!')
      : ['Hi!', 'Hello there!', 'Let’s visit the lake!', 'What a lovely breeze!'][index % 4]
  }
  const host = welcome(walks.host, '小义')
  host.greeting = '欢迎来义乌！'
  host.greetingEn = 'Welcome to Yiwu!'
  return createCrowd(scene, walker, colliders, surfaceHeight, people, pointToward)
}

// Indicate the actual chosen projection. Aim the upper arm and forearm
// independently, preserving the clip's roll and restoring it before reuse.
function pointToward(root) {
  const arm = ['upperarm_R','forearm_R'].map(name=>root.getObjectByName(name))
  const previous = arm.map(()=>new THREE.Quaternion())
  const inverse = new THREE.Quaternion(), turn = new THREE.Quaternion()
  const axis = new THREE.Vector3(), goal = new THREE.Vector3()
  let blend = 0, applied = false
  return {
    reset() {
      if (applied) arm.forEach((bone,i)=>bone.quaternion.copy(previous[i]))
      applied = false
    },
    aim(point,dt) {
      if (!point) { blend = 0; return }
      blend = Math.min(1,blend+dt*4)
      arm.forEach((bone,i)=>{
        previous[i].copy(bone.quaternion)
        bone.parent.getWorldQuaternion(inverse).invert()
        axis.set(0,1,0).applyQuaternion(bone.quaternion)
        goal.set(point.x-root.position.x,0,point.z-root.position.z)
        const lift = point.height ? Math.min(point.height*.23,goal.length()*.72) : 0
        goal.y = lift + (i ? .62 : -.75)
        goal.normalize().applyQuaternion(inverse)
        turn.setFromUnitVectors(axis,goal).multiply(previous[i])
        bone.quaternion.slerp(turn,blend)
      })
      applied = true
    },
  }
}

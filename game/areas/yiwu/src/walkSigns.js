import * as T from 'three'
import { canvasMap } from '../../../engine/scene/kit.js'

const { PI } = Math
const yellow = 0xffd36d
const ink = '#123e51'
const ocean = '#147776'
const brass = '#f6b04b'
const white = '#fff6dc'
const accent = [[ocean,'#9e4247'],['#bc5638',ocean],['#a75b20','#216aa5']]

function part(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const material = surface.isMaterial ? surface : new T.MeshBasicMaterial({
    toneMapped: false, ...(surface.isTexture ? { map: surface, alphaTest: .45 } : { color: surface }),
  })
  const piece = new T.Mesh(geometry,material)
  parent.add(piece)
  piece.position.set(x,y,z)
  return piece
}
function words(g, text, size, x, y, width, color = white) {
  g.fillStyle = color
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold '+size+'px Arial, Microsoft YaHei, sans-serif'
  g.fillText(text,x,y,width)
}
function disk(g, x, y, radius, color) {
  g.beginPath()
  g.arc(x,y,radius,0,2*PI)
  g.fillStyle = color
  g.fill()
}

// The two projections are read from the direction of travel.
// Their chevrons match the two sides of the footpath, not camera controls.
function choiceCard(route, n) {
  const i = route.station
  const choices = [
    [['Jambo!', 'NAIROBI'], ['你好', 'YIWU']],
    [['14:00', 'TASHKENT'], ['17:00', 'YIWU']],
    [['金鳞', 'GOLD SCALES'], ['蓝鳍', 'BLUE FINS']],
  ]
  return canvasMap(384,192,g => {
    g.beginPath()
    g.roundRect(5,5,374,182,36)
    g.fillStyle = accent[i][n]
    g.fill()
    g.strokeStyle = white
    g.lineWidth = 7
    g.stroke()
    const [main, subtitle] = choices[i][n]
    words(g,main,78,192,80,250)
    words(g,subtitle,30,192,148,277)
    words(g,n?'›':'‹',92,n?347:37,86,45,brass)
  })
}

function fork(root, route) {
  const cards = [0,1].map(n => {
    const x = n ? 1.37 : -1.37
    const card = part(root,new T.PlaneGeometry(2.36,1.18),choiceCard(route,n),x,1.02)
    const strip = part(root,new T.BoxGeometry(1.92,.025,4.2),yellow,x,.026,3.26)
    strip.material.transparent = true
    strip.material.depthWrite = false
    const edge = part(root,new T.BoxGeometry(1.9,.052,.052),yellow,x,.36)
    return { card, strip, edge }
  })
  return (choice,t) => cards.forEach(({card,strip,edge},i) => {
    const on = choice === i
    card.scale.setScalar(on ? 1.08 : .87)
    card.position.y = on ? 1.22 + .045 * Math.sin(3*t) : 1
    card.material.color.setScalar(on ? 1 : .64)
    strip.material.opacity = on ? .38 : .11
    edge.visible = on
  })
}

function lantern(root) {
  const sides = [0,1].map(n => canvasMap(512,352,g => {
    g.fillStyle = accent[0][n]
    g.fillRect(0,0,512,352)
    for (const x of [0,512]) for (let r = 50; r<=165; r+=36) {
      g.beginPath()
      g.arc(x,0,r,0,2*PI)
      g.strokeStyle = '#ffffff42'
      g.lineWidth = 3
      g.stroke()
    }
    words(g,n?'你好':'Jambo!',110,256,130,475)
    words(g,n?'Jambo!':'你好',57,256,241,442)
    words(g,'NAIROBI   /   YIWU',26,256,304,400)
  }))
  const golden = new T.MeshBasicMaterial({color:yellow,toneMapped:false})
  const box = part(root,new T.BoxGeometry(1.94,1.34,1.1),sides[0])
  for (const s of [-1,1]) {
    part(root,new T.BoxGeometry(2.07,.095,1.24),golden,0,s*.7)
    part(root,new T.BoxGeometry(.047,1.36,.048),golden,s*.956,0,.555)
    part(root,new T.CylinderGeometry(.034,.075,.43,8),golden,s*.78,-.95)
  }
  return (choice,t) => {
    box.material.map = sides[choice]
    root.rotation.y = Math.sin(1.3*t)*.24
    root.rotation.z = Math.cos(1.6*t)*.052
  }
}

// Print the cities and digital time on separate pages. The spinning
// hands stay inside their blank dials and never strike through a label.
function bookFace(g) {
  g.translate(432,288)
  for (const sign of [-1,1]) {
    const x = 205*sign, theme = accent[1][sign===1 ? 1 : 0]
    function page(extra, lift, color) {
      g.beginPath()
      g.moveTo(0,-239+lift)
      g.quadraticCurveTo(x,-281+lift,sign*(396+extra),-247+lift)
      g.lineTo(sign*(396+extra),241+lift)
      g.quadraticCurveTo(x,211+lift,0,250+lift)
      g.closePath()
      g.fillStyle = color
      g.fill()
    }
    page(21,23,ink)
    page(12,14,brass)
    page(4,7,'#d8b680')
    page(0,0,white)
    for (const side of [-1,1]) {
      g.fillStyle = theme
      g.fillRect(x+side*137-13,180,26,5)
    }
    words(g,sign===1?'YIWU':'TASHKENT',48,x,-200,314,theme)
    words(g,sign===1?'17:00':'14:00',54,x,182,210,ink)
  }
  g.fillStyle = '#cba979'
  g.fillRect(-4,-239,8,488)
}

function clocks(root) {
  part(root,new T.PlaneGeometry(3.6,2.4),canvasMap(864,576,bookFace),0,0,-.093)
  const mark = part(root,new T.PlaneGeometry(.23,.51),canvasMap(64,128,g=>{
    g.beginPath()
    g.moveTo(0,0);g.lineTo(64,0);g.lineTo(64,128);g.lineTo(32,103);g.lineTo(0,128)
    g.fillStyle = '#a33427'
    g.fill()
    disk(g,32,26,9,brass)
  }),0,-1.01,-.082)
  const texture = canvasMap(320,320,g=>{
    disk(g,160,160,159,brass)
    disk(g,160,160,148,'#fffdf0')
    for(let j=0;j<60;j++) {
      const a=j*PI/30
      disk(g,160+130*Math.sin(a),160-130*Math.cos(a),j%5?1.9:j%15?5:9,ocean)
    }
  })
  const faces = [0,1].map(n => {
    const plate = part(root,new T.CylinderGeometry(.653,.653,.125,40),yellow,(n?1:-1)*205/240,.034)
    plate.rotation.x = PI/2
    const dial = part(root,new T.PlaneGeometry(1.31,1.31),texture,plate.position.x,.034,.066)
    const pivot = new T.Group()
    root.add(pivot)
    pivot.position.copy(dial.position).z = .095
    part(pivot,new T.BoxGeometry(.064,.395,.034),ink,0,.157)
    part(pivot,new T.CylinderGeometry(.052,.052,.045,12),ink).rotation.x = PI/2
    part(dial,new T.BoxGeometry(.029,.49,.029),ocean,0,.235,.01)
    return { dial, pivot }
  })
  return (choice,_time,progress) => {
    mark.position.x = choice ? 1.45 : -1.45
    faces.forEach(({dial,pivot},i)=>{
      const delay = i === choice ? 0 : .37
      const turn = T.MathUtils.smoothstep(progress, delay, delay+.6)
      pivot.rotation.z = -(i ? 5 : 2)*PI/6*turn
      dial.material.color.setScalar(.45+.55*turn)
    })
  }
}

function fish(root) {
  const body = part(root,new T.SphereGeometry(.65,22,12),brass)
  body.scale.set(1.35,.78,.6)
  const tail = part(root,new T.ConeGeometry(.58,.94,4),ocean,-.99)
  tail.rotation.z = -PI/2
  const fins = new T.MeshBasicMaterial({color:yellow,toneMapped:false})
  for (const d of [-1,1]) {
    part(root,new T.SphereGeometry(.121,12,8),white,.5,.14,d*.28)
    part(root,new T.SphereGeometry(.063,10,6),ink,.54,.16,d*.36)
    const fin = part(root,new T.ConeGeometry(.42,.68,4),fins,-.26,.4*d)
    fin.rotation.z = d*.63
    for (const x of [-.38,-.08,.22]) {
      const scale = part(root,new T.TorusGeometry(.162,.033,4,14,PI),white,x,.03,d*(.386-Math.abs(x)*.094))
      scale.rotation.z = PI/2
    }
  }
  return (choice,t) => {
    fins.color.set(choice ? 0x72e0fa : yellow)
    body.material.color.set(choice ? 0x2f88c5 : 0xf79733)
    tail.material.color.set(choice ? 0x36c7db : 0xdb5e3e)
    tail.rotation.y = .5*Math.sin(t*3.5)
    root.rotation.y = .41*Math.sin(t*1.7)
    root.rotation.z = .16*Math.cos(t*1.8)
  }
}

// Build a projection only when its partner is invited or its completed work
// is nearby. All are overhead or flush floor lighting, with no solid supports.
export function walkGallery(scene, routes, journal, height) {
  function mount(route, p) {
    const group = new T.Group()
    group.position.set(p.x,height(p.x,p.z)+.038,p.z)
    group.rotation.y = -route.yaw
    scene.add(group)
    return group
  }
  const slots = routes.map(route => ({ route }))
  return (state,pos,time) => {
    for (const slot of slots) {
      const { route } = slot
      const current = state?.route === route ? state : null
      const picking = current && !current.stage
      if (picking && !slot.cards) {
        const root = mount(route,route.point(route.stops[0]+3.7))
        slot.cards = { root, animate: fork(root,route) }
      }
      if (slot.cards) {
        slot.cards.root.visible = !!picking
        if (picking) slot.cards.animate(current.choice,time)
      }
      const choice = current?.stage ? current.choice : journal.finished[route.id]
      const visible = choice !== undefined && Math.hypot(pos.x-route.stand.x,pos.z-route.stand.z)<80
      if (visible && !slot.work) {
        const root = mount(route,route.stand)
        const art = new T.Group()
        root.add(art)
        const animate = [lantern,clocks,fish][route.station](art)
        slot.work = { root, art, animate }
      }
      if (!slot.work) continue
      const { root, art, animate } = slot.work
      root.visible = visible
      if (!visible) continue
      const placing = current?.stage === 1
      const t = current?.stage === 2 ? Math.min(1,(4.2-current.response)/1.5) : 1
      const k = placing ? 0 : T.MathUtils.smoothstep(t,0,.8)
      art.position.y = 1.32 + 1.65*k + .075*Math.sin(2*time)
      art.scale.setScalar(.45+.55*k)
      animate(choice,time,placing ? 0 : t)
    }
  }
}

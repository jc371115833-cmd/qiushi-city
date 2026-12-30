import * as T from 'three'

// A small canvas shoulder bag for the cardigan outfit. Mount on the animated
// upper spine, independently of the daypack and of the hand prop sockets.
const totes = new Map()
export function wearTote(root, active, frame) {
  const chest = root.getObjectByName('chest')
  let tote = chest.getObjectByName('Canvas tote')
  if (!active || !frame) {
    if (tote) tote.visible = false
    return
  }
  if (!totes.has(frame)) {
    const group = new T.Group()
    group.name = 'Canvas tote'
    const canvas = new T.MeshStandardMaterial({color:'#ecdbc2',roughness:.96,side:T.DoubleSide})
    const hem = new T.MeshStandardMaterial({color:'#c4a981',roughness:.95})
    const strap = new T.MeshStandardMaterial({color:'#fff1d5',roughness:.92})
    const origin = frame.shoulder
    const x = -origin-.066
    const add = (geometry,material) => {
      const part = new T.Mesh(geometry,material)
      part.castShadow = part.receiveShadow = true
      group.add(part)
      return part
    }
    const handle = (points, width, paint) => {
      const curve = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
      const tube = new T.TubeGeometry(curve,40,width,8,false)
      add(tube,paint)
    }
    const top = .218+.26*frame.trunk
    const depth = .126*frame.chest
    const path = [[x,-.185,.056],[x+.015,-.125,.075],[-origin+.027,-.044,depth+.008],
      [-origin+.036,.118,depth],[-origin+.039,top-.012,.065],[-origin+.038,top,-.006],
      [-origin+.022,top-.04,-.085],[-origin+.011,.08,-depth-.045],[x+.03,-.07,-.166],[x,-.178,-.196]]
    handle(path,.012,strap)
    // Taper towards the folded top and leave a gentle crease in the canvas.
    const cloth=new T.SphereGeometry(1,40,24)
    const v=cloth.attributes.position
    const curve=(t,exponent)=>Math.sign(t)*Math.abs(t)**exponent
    for(let i=0;i<v.count;i++){
      const h=curve(v.getY(i),.39), z=curve(v.getZ(i),.42)
      const fold=.005*Math.sin(8*z+1.8*h)
      v.setXYZ(i,x+curve(v.getX(i),.58)*(.052-.016*h)+fold-.023*h,
        -.296+.167*h+.014*z*z,-.089+.166*z-.015*h)
    }
    cloth.computeVertexNormals()
    add(cloth,canvas)
    handle([[x-.035,-.143,-.23],[x-.048,-.159,-.074],[x-.045,-.143,.061]],.002,hem)
    totes.set(frame,group)
  }
  if (tote?.userData.frame !== frame) {
    tote?.removeFromParent()
    tote=totes.get(frame).clone()
    tote.userData.frame=frame
    chest.add(tote)
  }
  tote.visible=true
}

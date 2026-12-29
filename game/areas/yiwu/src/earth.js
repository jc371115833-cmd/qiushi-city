import * as T from 'three'
import { canvasMap } from '../../../engine/scene/kit.js'
import { connection, destinations, spherePoint, yiwu } from './cities.js'
import land from './land.json' with { type: 'json' }

// Equirectangular land silhouettes, without country boundaries. See NOTICE.
// The exhibition and the partner cards below share the same coastline.
let outlines
export function coast(g,left,top,width,height,landColor,gridColor){
  outlines ??= land.map(d=>new Path2D(d))
  g.save()
  g.translate(left,top)
  g.scale(width/3600,height/1800)
  g.fillStyle=landColor
  for(const shape of outlines)g.fill(shape,'evenodd')
  g.beginPath()
  for(let u=0;u<3600;u+=150){g.moveTo(u,0);g.lineTo(u,1800)}
  for(let v=0;v<1800;v+=150){g.moveTo(0,v);g.lineTo(3600,v)}
  g.lineWidth=2.6
  g.strokeStyle=gridColor
  g.stroke()
  g.restore()
}

export function exchangeSphere(root){
  const canvas=canvasMap(1024,512,(g,w,h)=>{
    const ramp=g.createLinearGradient(0,0,0,h)
    ramp.addColorStop(0,'#206c85')
    ramp.addColorStop(.48,'#055365')
    ramp.addColorStop(1,'#14334c')
    g.fillStyle=ramp
    g.fillRect(0,0,w,h)
    coast(g,0,0,w,h,'#60cfb1','#bcebe667')
  })
  const paint=new T.MeshPhongMaterial({
    map:canvas,color:0xe1ffff,emissiveMap:canvas,emissive:0x539191,specular:0x467b8b,shininess:35,
  })
  const planet=new T.Mesh(new T.SphereGeometry(2.58,56,32),paint)
  root.add(planet)
  const pin=(city,tint,radius)=>{
    const dot=new T.Mesh(new T.SphereGeometry(radius,12,10),new T.MeshBasicMaterial({color:tint}))
    dot.position.fromArray(spherePoint(city)).multiplyScalar(2.62)
    planet.add(dot)
    return dot
  }
  pin(yiwu,0xffe5aa,.127)
  const links=destinations.map((p,i)=>{
    const color=[0x76ffe4,0xff996b,0xffe18d][i]
    const end=pin(p,color,.089)
    const points=[]
    for(let j=0;j<=44;j++){
      const u=j/44
      points.push(new T.Vector3(...connection(p,u)).multiplyScalar(2.623+(.64-i*.16)*Math.sin(Math.PI*u)))
    }
    const trail=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),44,.041,7,false),
      new T.MeshBasicMaterial({color,toneMapped:false}))
    planet.add(trail)
    return {end,trail}
  })
  // Face the welcome path. The frame tilts down to the observer's eye.
  planet.rotation.order='ZYX'
  planet.rotation.z=-.36
  return (time,stamps)=>{
    planet.rotation.y=-.97+.55*Math.sin(.11*time)
    links.forEach(({end,trail},i)=>{
      trail.visible=!!stamps[i]
      end.scale.setScalar(stamps[i]?1.28+.13*Math.sin(time*3+i):.9)
    })
  }
}

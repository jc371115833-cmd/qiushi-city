import * as T from 'three'
import {geometry,painted,pi} from './art'
import {entryYaw,random,roomDepth,type Building} from './campus'
import {furniture,type Game} from './game'
import {readingPlan} from './reading-plan'

type Surface=CanvasRenderingContext2D
const lightOak=['#b88556','#be8b5c','#c08e62','#b18055','#b78257','#b78354']
const sandstone=['#dbd6c2','#dbd4bf','#e3ddcd','#dad8c7','#ddd7c2']

function boards(c:Surface,w:number,d:number,stone:boolean){
  const rand=random(83)
  const colour=stone?sandstone:lightOak
  const step=stone?.81:.255
  c.fillStyle=stone?'#b3ac9c':'#744932'
  c.fillRect(-w/2,-d/2,w,d)
  for(let i=-Math.ceil(w/(2*step));i<=Math.ceil(w/(2*step));i++){
    const x=step*(i-.5)
    for(let z=stone?-Math.ceil(d/(2*step))*step:-d/2-rand()*2.1;z<d/2;){
      const height=stone?step:1.88+rand()*1.13
      c.fillStyle=colour[Math.floor(rand()*colour.length)]
      c.fillRect(x,z,step-.009,height-.017)
      if(stone){
        c.fillStyle='#fff5df61';c.fillRect(x,z,step,.023)
        c.fillStyle='#7063532b';c.fillRect(x,z,.019,height)
      }else{
        c.fillStyle='#fff8d935';c.fillRect(x,z,.014,height-.03)
        for(let n=0;n<5;n++){
          c.fillStyle=n%2?'#572f1717':'#ffebb426'
          c.fillRect(x+.01+rand()*.214,z+rand()*height*.23,.012+rand()*.015,height*(.22+.51*rand()))
        }
      }
      z+=height
    }
  }
}

function runner(c:Surface,depth:number,chapel:boolean){
  const width=chapel?2.34:1.95,span=depth-3.7,z=.6-span/2
  c.fillStyle=chapel?'#923f31':'#245451'
  c.fillRect(-width/2,z,width,span)
  c.strokeStyle='#d1ae6a'
  for(const n of [.06,.17]){
    c.lineWidth=n===.06?.042:.022
    c.strokeRect(-width/2+n,z+n,width-2*n,span-2*n)
  }
  c.fillStyle='#d2bd82'
  for(let n=0;n<span-.66;n+=.38)for(const s of [-1,1]){
    c.save()
    c.translate(s*(width/2-.12),z+.33+n)
    c.rotate(pi/4);c.fillRect(-.037,-.037,.074,.074)
    c.restore()
  }
  c.strokeStyle='#f3de9d54'
  for(let n=1.2;n<span-.6;n+=2.16){
    c.beginPath()
    c.moveTo(-.24,z+n);c.lineTo(0,z+n-.33);c.lineTo(.24,z+n)
    c.lineTo(0,z+n+.33);c.closePath();c.stroke()
    c.beginPath();c.arc(0,z+n,.095,0,2*pi);c.stroke()
  }
}

function surface(b:Building,lower:boolean,w:number,d:number){
  const scale=Math.min(42,1200/Math.max(w,d)),room=b.room
  const tile=room==='dining'||room==='market'||room==='seminar'
  // Local coordinates follow the aisle, including the science hall side door.
  const items=room==='science'||room==='seminar'?readingPlan(b):
    furniture(b,lower).map(t=>({u:t.x-b.x,v:t.z-b.z,w:t.w,d:t.d}))
  return painted(Math.round(w*scale),Math.round(d*scale),c=>{
    c.translate(c.canvas.width/2,c.canvas.height/2)
    c.scale(scale,scale)
    boards(c,w,d,tile)
    if(room==='chapel'||room==='science'||room==='library')runner(c,d,room==='chapel')
    if(room==='seminar')for(const side of [-1,1]){
      c.fillStyle='#48726c';c.fillRect(side*1.62-.071,-d/2,.142,d)
      c.fillStyle='#b89253';c.fillRect(side*1.459-.022,-d/2,.044,d)
    }
    // Shadow footprints use the walking colliders, with a softer edge
    // outside the footprint and a narrower band directly beneath it.
    c.fillStyle='#27181156'
    c.shadowColor='#23140bee';c.shadowBlur=.42*scale
    for(const item of items){
      const left=item.u-item.w/2,back=item.v-item.d/2
      c.fillRect(left,back,item.w,item.d)
      c.fillRect(left+.07,back+.07,item.w-.14,item.d-.14)
    }
    c.shadowBlur=0
    for(const side of [-1,1]){
      const wall=c.createLinearGradient(side*w/2,0,side*(w/2-1.43),0)
      wall.addColorStop(0,'#311e16ba');wall.addColorStop(1,'#311e1600')
      c.fillStyle=wall;c.fillRect(-w/2,-d/2,w,d)
      const end=c.createLinearGradient(0,side*d/2,0,side*(d/2-1.18))
      end.addColorStop(0,'#311e168c');end.addColorStop(1,'#311e1600')
      c.fillStyle=end;c.fillRect(-w/2,-d/2,w,d)
    }
  })
}

// A single reusable floor bounds GPU memory. The mesh is hidden outside
// and we only bake the next room when the player actually enters it.
export function roomFloor(scene:T.Scene){
  const material=new T.MeshLambertMaterial()
  const floor=new T.Mesh(geometry.leaf,material)
  floor.visible=false
  scene.add(floor)
  let cached:Building|undefined,down=false
  return (game:Game,inside:boolean)=>{
    const b=game.room
    floor.visible=inside&&!!b
    if(!b||!inside||(cached===b&&down===game.lower))return
    cached=b;down=game.lower
    const width=b.room==='science'?b.d:b.w,depth=roomDepth(b)
    material.map?.dispose()
    material.map=surface(b,down,width,depth)
    material.needsUpdate=true
    floor.scale.set(width,depth,1)
    floor.position.set(b.x,game.height+.006,b.z)
    floor.rotation.set(-pi/2,-entryYaw(b),0,'YXZ')
  }
}

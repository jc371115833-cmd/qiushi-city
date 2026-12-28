import * as T from 'three'
import {Geo,basicMat,canvasMap} from '../core/mesh'
import {type PingFinish} from './pingSurface'
import {pingTables,tableLength,tableWidth,tableHeight,netHeight,guardU,guardHalf,floorY} from '../../world/sports/pingHall'

const black='#141922',foot='#323741',white='#eef5fb'
export function pingEquipment(root:T.Group,m:PingFinish){
  const g=new Geo(),net=new Geo(),guards=new Geo()
  const h=tableHeight,w=tableLength,d=tableWidth
  for(const s of [-1,1]){
    g.box(w*s*.251,h-.017,0,w*.498,.034,d,'#1c6ba3')
    g.box(s*(w/2-.007),h-.048,0,.026,.088,d,'#1c3662')
    g.flat(s*(w/2-.011),h+.001,0,.02,d,white)
    g.flat(0,h+.001,s*(d/2-.011),w,.02,white)
    g.box(0,h-.046,s*d/2,w,.086,.019,'#24416b')
    g.box(0,h-.016,s*(d/2+.009),w,.014,.004,'#69b7cf')
    const x=s*.967
    for(const a of [-1,1]){
      const z=a*.598
      g.box(x,h-.101,z,.616,.091,.064,black)
      g.rod([x+s*.138,.091,z],[x-s*.071,h-.126,z],.057,.071,black,5,false)
      g.rod([x-s*.318,.142,z],[x+s*.192,h-.121,z],.035,.037,foot,5,false)
      g.box(x-.074*s,.119,z,.716,.078,.10,black)
      for(const u of [x-.31*s,x+.194*s]){
        g.pole(u,.017,z,.056,.041,.061,foot,7)
        g.pole(u,.068,z,.022,.022,.059,'#9298a0',7)
      }
      g.box(x+.088*s,h-.089,z+a*.042,.082,.038,.027,'#bc4934')
    }
    g.box(x+s*.054,.296,0,.047,.044,1.236,foot)
    g.box(s*.577,h-.129,0,.728,.045,.082,black)
    g.box(s*.244,h-.051,s*(d/2+.019),.218,.025,.006,'#d0dfed')
    g.box(0,h-.042,s*(d/2+.057),.085,.046,.194,black)
    g.pole(0,h-.063,s*(d/2+.141),.015,.016,.219,black,7)
  }
  g.box(0,h+netHeight-.005,0,.009,.013,d+.3,'#fffcf1')
  g.box(0,h+.003,0,.007,.005,d+.291,'#2f4351')
  const z=d/2+.137
  net.quad([0,h,-z],[0,h,z],[0,h+netHeight,z],[0,h+netHeight,-z],'#526375')
  g.flat(0,h+.001,0,w,.003,white)
  guards.box(0,.418,0,.038,.648,guardHalf*2,'#3570b0')
  guards.box(0,.729,0,.043,.043,guardHalf*2+.023,'#407fc1')
  for(const k of [-1,1]){
    guards.box(0,.414,k*guardHalf,.04,.784,.05,'#233851')
    guards.box(0,.019,k*guardHalf,.376,.037,.069,foot)
    guards.box(k*.023,.379,0,.006,.058,2.95,'#2c60a3')
  }
  for(const [geo,mat] of [[g,m.room],[net,m.net],[guards,m.room]] as const){
    const mesh=new T.InstancedMesh(geo.geometry(),mat,pingTables.length)
    mesh.name=geo===g?'蓝色球台':geo===net?'球网':'蓝色挡球板'
    for(const [i,{u,d,side}] of pingTables.entries())
      mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(geo===guards?guardU*side:u,floorY,-d))
    root.add(mesh)
  }
  const numbers=canvasMap(512,512,c=>{
    c.textAlign='center';c.textBaseline='middle';c.font='bold 44px Arial'
    for(let j=0;j<pingTables.length;j++){
      c.fillStyle='#134279';c.fillRect(j%4*128,(j>>2)*72,128,72)
      c.fillStyle='#e2eef5';c.fillText(String(j+1).padStart(2,'0'),64+j%4*128,37+(j>>2)*72)
    }
  })
  const marks=new Geo()
  for(const [j,{u,d,side}] of pingTables.entries()){
    const x=u-side*w*.512,y=floorY+h-.039,off=j%4/4,t=(j>>2)*72/512
    const a=-d-side*.146,b=-d+side*.146
    marks.quad([x,y-.078,a],[x,y-.078,b],[x,y+.078,b],[x,y+.078,a],white,[off+.01,.865-t,off+.238,.998-t])
  }
  root.add(marks.mesh(basicMat({map:numbers,side:T.DoubleSide}),false,false))
}

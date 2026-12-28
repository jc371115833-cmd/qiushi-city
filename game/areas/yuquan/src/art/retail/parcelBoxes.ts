import {depot as f,contact,type Zone} from './shopfront'
import {rng,sample} from '../../math'
import {canvasMap,flatMat,Geo,type P3} from '../core/mesh'
import {type} from './shopDetails'

// Eight rows of fictional aisle stickers. The stripes are decorative.
// No names, contact information or actual routing codes are used.
function tags(){
  const random=rng(4541)
  const sheet=canvasMap(768,1024,c=>{
    const coat=['#377eac','#d84b27','#ca941f','#29796a']
    for(let i=0;i<48;i++){
      c.save();c.translate(i%6*128,Math.floor(i/6)*128)
      c.fillStyle='#f6f5ee';c.fillRect(0,0,128,128)
      c.fillStyle=coat[i%4];c.fillRect(0,0,128,23)
      const label=String.fromCharCode(65+Math.floor(i/6))+'-'+(i%6+1)
      type(c,'玉 泉　·　收 件',64,13,16,'#fffefa',111)
      type(c,label,36,48,34,'#1a2223',66,900)
      c.fillStyle='#263239'
      for(let j=0;j<4;j++)c.fillRect(74,28+j*9,31+17*random(),4)
      for(let j=9;j<121;j+=3+Math.round(random()*3))c.fillRect(j,76,1+Math.floor(random()*3.4),29)
      type(c,'QS   1897    '+label,64,116,12,'#2d3a3e',104)
      c.restore()
    }
  })
  return flatMat({map:sheet,emissive:0x353533,emissiveMap:sheet})
}

const paper=['#ac8157','#cc9f67','#b9926a','#d5b48c','#c5a279','#dcd9cc','#ac764b','#bda384','#ac987f']
export class Parcels{
  private geo=new Geo()
  private random=rng(87332)
  constructor(private k:Zone){}
  finish(){
    // The entire hall shares one material and one draw call.
    const mesh=this.geo.mesh(tags(),false,true)
    this.k.signs.add(mesh)
    const center=f.at(20,0,-6)
    mesh.geometry.translate(-center[0],0,-center[2])
    mesh.position.set(...center)
    mesh.userData.reach=33
  }
  // Local coordinates are relative to the bottom centre of a box.
  parcel(x:number,y:number,d:number,w:number,h:number,l:number,aisle:number,level:number,near=true){
    const k=this.k,r=this.random,shirt=sample(r,paper)
    const tape=r()>.27?'#d6ab67':'#a88760',red=r()<.119
    f.box(k.fixtures,x,y+h/2,d,w,h,l,shirt)
    const bw=Math.min(.056,w*.158)
    f.box(k.fixtures,x,y+h*.5,d,bw,h+.003,l+.005,red?'#a9482c':tape)
    f.box(k.fixtures,x,y+h+.002,d,.003,.004,l-.006,'#96774f')
    f.box(k.fixtures,x,y+.018,d,w+.003,.033,l+.002,'#99836b')
    if(r()<.23)f.box(k.fixtures,x,y+h*.5,d,w+.006,h+.006,.037,tape)
    const n=aisle*6+level,uv=[n%6/6+.002,1-(aisle+1)/8+.002,(n%6+1)/6-.002,1-aisle/8-.002] as [number,number,number,number]
    const s=Math.min(.148,w*.368,h*.789,l*.515)
    const shift=(w-s)*.332*(r()>.5?1:-1)
    const y0=y+h*.53-s*.5,y1=y0+s
    if(near){
      const e=d+l/2+.007
      this.geo.quad(f.at(x+shift-s/2,y0,e),f.at(x+shift+s/2,y0,e),f.at(x+shift+s/2,y1,e),f.at(x+shift-s/2,y1,e),'#fffef6',uv)
    }
    const corner=(a:number,b:number):P3=>f.at(x+shift+a*s/2,y+h+.006,d+b*s/2)
    this.geo.quad(corner(-1,1),corner(1,1),corner(1,-1),corner(-1,-1),'#fffafa',uv)
    if(!near){
      const v=w/2+.006,sign=r()>.5?1:-1
      this.geo.quad(f.at(x+v*sign,y0,d+sign*s/2),f.at(x+v*sign,y0,d-sign*s/2),
        f.at(x+v*sign,y1,d-sign*s/2),f.at(x+v*sign,y1,d+sign*s/2),'#fffefa',uv)
    }
  }
  load(u:number,d:number,aisle:number){
    const r=this.random
    contact(f,this.k,u,.415,d,2.625,5.563)
    for(let i=0;i<5;i++){
      const y=.626+i*.462
      let depth=d+1.755
      for(let n=0;n<9&&depth>d-1.47;n++){
        const l=Math.min(.339+r()*.342,depth-d+1.77),h=.151+r()*.219
        depth-=l
        if(n===0){
          const w=.34+r()*.311
          this.parcel(u-.494+w/2,y,depth+l/2,w,h,l-.037,aisle,i)
          this.parcel(u+.499-(.969-w)/2,y,depth+l/2,.969-w,.146+r()*.213,l-.033,aisle,i+1)
        }else{
          const w=.331+r()*.569,x=u+(r()-.5)*(1.01-w)
          if(r()>.093)this.parcel(x,y,depth+l/2,w,h,l-.032,aisle,i,false)
        }
      }
    }
  }
}

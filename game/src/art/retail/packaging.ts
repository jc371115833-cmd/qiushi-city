import {canvasMap,flatMat,type Geo,type P3} from '../core/mesh'
import {rng,TAU,cos,sin} from '../../math'
import {Front} from '../core/front'

// A small original packaging atlas. A page holds single packs, not a
// pre-rendered shelf: each row has its own perspective and shelf returns.
const labels=[
  '碧玉','清泉','乌龙','白桃','龙井','柠茶','冰萃','青梅',
  '豆乳','酸奶','香草','可可','牛乳','橙汁','燕麦','红茶',
  '海苔','薯片','花生','曲奇','薄饼','话梅','坚果','饼干',
  '桂花','片儿川','小面','面包','麻薯','饭团','蛋卷','肉松',
  '手账','便笺','胶带','速写','封套','画纸','明信片','书签',
  '棉柔','纸巾','衣皂','花香','护手','香皂','清新','柔顺'
]
const paints=['#386c77','#4b8cbc','#9b5233','#dc815f','#407646','#d5821d','#5e3d2c','#71a84c',
  '#ebc282','#be4960','#71bbd5','#764937','#1f74a0','#e58f23','#b4774d','#be383b']
export function packaging(){
  const rand=rng(611)
  const map=canvasMap(1024,1152,c=>{
    for(let i=0;i<labels.length;i++){
      c.save()
      c.translate(i%8*128,Math.floor(i/8)*192)
      const beverage=i<16,book=i>=32&&i<40,comfort=i>=40
      const main=paints[(i+Math.floor(i/16)*3)%16],light=i%3?'#fbf1d0':'#eef4df'
      c.fillStyle='#2f2b24';c.fillRect(0,0,128,192)
      c.fillStyle=beverage||book?light:main;c.fillRect(4,2,120,189)
      c.fillStyle=beverage||book?main:light
      c.fillRect(4,6,120,book?23:9)
      c.fillRect(4,170,120,12)
      c.beginPath()
      for(let j=0;j<9;j++)c.lineTo(4+j*15,56+8*sin(i*1.17+j*.46))
      for(let j=8;j>=0;j--)c.lineTo(4+j*15,114+9*sin(i+j*.45))
      c.closePath();c.fill()
      c.textAlign='center';c.font='bold 13px "Microsoft YaHei",sans-serif';c.fillStyle=book?'#ffffff':beverage?main:light
      c.fillText(book?'YUQUAN':i%2?'求 是':'玉 泉',64,book?23:39)
      c.fillStyle=beverage||book?'#fff8ea':'#34392b';c.font='900 39px "Microsoft YaHei",sans-serif'
      c.fillText(labels[i],64,98,102)
      if(book){
        c.fillStyle=main
        c.fillRect(7,7,9,176)
        for(let j=0;j<4;j++)c.fillRect(29,126+j*10,77,1)
      }else if(comfort){
        for(let j=0;j<5;j++){
          const a=j*TAU/5
          c.fillStyle=light;c.beginPath();c.ellipse(63+cos(a)*17,141+sin(a)*17,13,9,a,0,TAU);c.fill()
        }
      }else{
        c.fillStyle=beverage?main:light;c.beginPath()
        c.ellipse(64,142,27,21,0,0,TAU);c.fill()
        c.fillStyle=i%2?'#eeae54':'#b06b24'
        for(let k=0;k<17;k++){
          c.beginPath();c.ellipse(49+rand()*30,133+rand()*17,5,3,rand()*3.1,0,TAU);c.fill()
        }
        c.fillStyle='#8cb747';c.beginPath();c.ellipse(83,126,13,6,-.75,0,TAU);c.fill()
      }
      c.fillStyle='#f8f4e3';c.fillRect(79,151,37,15)
      c.fillStyle='#35343b'
      for(let j=0;j<10;j++)c.fillRect(81+j*3.23,152,rand()*2.4,13)
      const sheen=c.createLinearGradient(3,0,126,0)
      for(const [x,a] of [[0,.56],[.073,.28],[.176,-.14],[.236,-.34],[.27,-.14],[.65,.02],[.897,.2],[1,.617]])
        sheen.addColorStop(x,a>0?'rgba(28,17,6,'+a+')':'rgba(255,255,255,'+(-a)+')')
      c.fillStyle=sheen;c.fillRect(4,2,120,189)
      const shade=c.createLinearGradient(0,3,0,190)
      shade.addColorStop(0,'#1415244b');shade.addColorStop(.36,'#25231700');shade.addColorStop(.91,'#17162211');shade.addColorStop(1,'#18161f8a')
      c.fillStyle=shade;c.fillRect(4,1,120,190)
      c.restore()
    }
  })
  map.anisotropy=4
  const mat=flatMat({map,emissiveMap:map,emissive:0x605953})
  return mat
}
export function packets(f:Front,g:Geo,x:number,y:number,d:number,w:number,h:number,id:number,n=4,side=0){
  const pitch=w/n
  for(let j=0;j<n;j++){
    const idx=(id+(j>n*.6?1:0))%48,t=(idx%8)/8,v=1-Math.floor(idx/8)/6
    const a=(j-n*.5)*pitch,b=a+pitch,slip=.0034*sin(2.261*x+d*3.6+j*9)
    const p=(s:number,k:number):P3=>side===0?f.at(x+s,y+k,d+slip):f.at(x+slip,y+k,d-side*s)
    g.quad(p(a,0),p(b,0),p(b,h),p(a,h),'#fffdf5',[t+.002,v-1/6+.002,t+.123,v-.002])
  }
}
export function packageCategory(label:string){
  const index=['饮料','乳品','零食','速食','文具','日用'].indexOf(label)
  return index<0?(label==='烘焙'?3:4):index
}

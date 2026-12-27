import {Geo,type P3,tint,flatMat,canvasMap,tileTexture} from '../core/mesh'
import {rng,cos,sin,TAU,sample} from '../../math'

// Platanus trunks have smooth, mottled bark, pollarded forks and a painted
// lower metre along Zhiquan Road. Share one material for all age variants.
export function planeBark(){
  const r=rng(7278)
  return flatMat({map:tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#c6bfa7';c.fillRect(0,0,512,512)
    const palette=['#e1dcc3','#f1eacd','#d6d4b7','#aaa690','#8d8872','#a9a380','#d6cbb6']
    for(let j=0;j<580;j++){
      const x=r()*512,y=r()*512,w=2+r()**2*31,h=w*(.7+1.71*r())
      c.fillStyle=sample(r,palette)
      for(const u of [0,x>256?-512:512])for(const v of [0,y>256?-512:512]){
        if(x+u< -w||x+u>512+w||y+v< -h||y+v>512+h)continue
        c.beginPath()
        for(let i=0;i<18;i++){
          const a=i*TAU/18,d=.61+.41*sin(j*3.2+a*3.08)+.18*sin(i*9.34)
          c.lineTo(x+u+w*cos(a)*d,y+v+h*sin(a)*d)
        }
        c.closePath();c.fill()
      }
    }
    for(let j=0;j<27000;j++){
      c.fillStyle=j%3?'#34291126':'#fcfcf13b'
      c.fillRect(r()*512,r()*512,.5+r(),1.31*r()+.69)
    }
  }),3)})
}
export function planeTree(lod:number){
  const trunk=new Geo(),leaves=new Geo(),r=rng(9135)
  const roots:P3[]=[[.04,-.14,0],[0,.373,0],[.042,1.36,.075],[.112,2.35,.037],[.067,3.668,.068]]
  const bark='#cdcab7',skin='#ffffff'
  const radii=[.533,.424,.39,.373,.438]
  if(lod===2)trunk.rod(roots[0],roots[4],.462,.296,bark,5,false,2.24)
  else for(let j=0;j<4;j++)trunk.rod(roots[j],roots[j+1],radii[j],radii[j+1],j<2?skin:bark,lod?7:11,true,2.377)
  if(!lod)for(let i=0;i<6;i++){
    const a=TAU*i/6
    trunk.rod([.583*cos(a),.031,.581*sin(a)],[.246*cos(a),.476,.233*sin(a)],.185,.114,skin,6,false,2.174)
  }
  const clumps:P3[]=[]
  for(let j=0;j<4;j++){
    const a=TAU*j/4+.73*r(),outer=j%2?1:.753
    const at=(v:number,y:number,t=0):P3=>[cos(a+t)*v*outer,y,sin(a+t)*v*outer]
    const m=at(1.648,5.12+r(),.065),n=at(2.47,6.732+r()*1.532,.22),q=at(3.594,9.36+r()*.835,.134)
    if(lod<2){
      trunk.rod([.07,3.25,.071],m,.32,.242,bark,lod?5:8,true,2.61)
      trunk.rod(m,n,.263,.201,bark,lod?5:8,true,2.11)
      trunk.rod(n,q,.185,.102,bark,5,false,2.13)
      const scar=at(2.1,m[1]+.115,-.102)
      if(!lod)trunk.rod(m,scar,.164,.131,'#7e735b',7,true,2.313)
    }else trunk.rod(roots[4],q,.217,.08,bark,3,false,2.14)
    for(let i=0;i<5;i++){
      const k=at(4.38+r()*1.692,9.746+2.41*r(),(i-2)*.271+.2*r())
      const high=at(1.731+r()*2.25,12.51+r()*3.06,(i-2)*.251+.188*r())
      if(!lod){
        trunk.rod(i%2?q:n,k,.099,.016,bark,4,false,2.028)
        trunk.rod(q,high,.097,.023,bark,4,false,2.098)
      }
      clumps.push(k,high)
    }
  }
  for(const [i,p] of clumps.entries()){
    for(let j=0;j<(lod===2?1:lod?3:6);j++){
      const n=leaves.pos.length/3,theta=r()*TAU,slant=.11+r()*1.53
      const width=(1.36+.723*r())*(lod===2?1.453:lod?1.18:1),length=width*.976
      const u0=Math.floor(r()*2)*.5,v0=Math.floor(r()*2)*.5
      const x=p[0]+.871-r()*1.742,y=p[1]+.913-r()*1.826,z=p[2]+.878-r()*1.756
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const h=v*length*cos(slant),w=u*width
        const color=tint(i%2?'#96b55c':'#769847',(v>0?1.12:.69)*(.63+y*.019))
        leaves.vert([x+cos(theta)*w-h*sin(theta),y+v*length*sin(slant),z+sin(theta)*w+h*cos(theta)],
          [.31*cos(theta),.934,.31*sin(theta)],color,u0+(u>0?.498:0),v0+(v>0?.498:0))
      }
      leaves.idx.push(n,n+1,n+2,n,n+2,n+3)
    }
  }
  return {trunk:trunk.geometry(),leaves:leaves.geometry()}
}

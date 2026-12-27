import * as T from 'three'
import {Batch,canvasMap} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {Front} from '../core/front'
import {porcelain,glazing} from '../library/readingRoom'
import {scienceCourt} from './scienceCourt'
import {curtainWall} from '../core/curtainWall'
import {buildings} from '../../world/campus'
import {rng,type Point} from '../../math'
import {SCIENCE,SX,SZ,terrace as base,wingHeight as h,towerHeight as ht,tower,insideScience} from '../../world/buildings/scienceHall'
import {foyer} from './scienceLobby'
import {auditorium} from './auditorium'

function ledSign(root:T.Object3D){
  const map=canvasMap(1024,72,c=>{
    c.fillStyle='#101617';c.fillRect(0,0,1024,72)
    c.fillStyle='#ff5437';c.textAlign='center';c.textBaseline='middle'
    c.font='bold 48px "Microsoft YaHei",sans-serif'
    c.fillText('邵 逸 夫 科 学 馆    ·    1 1 7  报 告 厅',512,38,990)
    c.fillStyle='#080b0d';c.globalAlpha=.48
    for(let i=0;i<1024;i+=3)c.fillRect(i,0,1,72)
    for(let i=0;i<72;i+=3)c.fillRect(0,i,1024,1)
  })
  const screen=new T.Mesh(new T.PlaneGeometry(9.57,.607),new T.MeshBasicMaterial({map}))
  screen.position.set(-.454,5.622,.505)
  root.add(screen)
}
export function scienceHall(s:Surfaces){
  const root=new T.Group(),details=new T.Group(),shell=new T.Group()
  root.position.set(SX,0,SZ)
  root.add(shell);shell.add(details)
  const footprint=buildings.find(b=>b.id===SCIENCE)!.p.map(([x,z]):Point=>[x-SX,z-SZ])
  const outer:Point[]=[...footprint.slice(0,10),[-23.315,-8.96],[-23.485,-6.87],[-10.36,-5.52],[-10.36,.628],[10.83,.628],[10.83,-.06]]
  const main=new Batch(),detail=new Batch(),r=rng(288874058),ceramic=porcelain(),windows=glazing()
  const g=main.get(s.plain),m=main.get(s.metal),tiles=main.get(ceramic),glass=main.get(windows),lamps=main.get(s.lit)
  const steel=detail.get(s.metal)
  const rose='#f3ddd4',flake='#e5d6cd'
  function strip(f:Front,x:number,y:number,w:number,height:number,n:number,shade=false){
    f.box(g,x,y,.004,w+.19,height+.28,.049,'#8c7e75')
    f.box(g,x,y,.038,w+.06,height+.102,.059,'#262931')
    for(let i=0;i<n;i++){
      const left=x-w/2+w*i/n,right=left+w/n,k=Math.floor(r()*8)
      glass.quad(f.at(left,y-height/2,.077),f.at(right,y-height/2,.077),f.at(right,y+height/2,.077),f.at(left,y+height/2,.077),
        shade?'#8c8587':'#b9b7b7',[k/8+.003,.503,(k+1)/8-.003,.983])
      f.box(steel,left,y,.103,.052,height,.056,'#242429')
    }
    f.box(m,x,y+height*.267,.087,w,.068,.076,'#3c3533')
    f.box(steel,x,y-height/2-.046,.111,w+.163,.077,.226,'#cbbab0')
  }
  // Keep the service street kinks rather than replacing the building
  // with its bounding rectangle. Side windows are estimated on unseen walls.
  g.floor(outer,h-.32,'#9e958e',2.12)
  g.floor(tower,ht-.18,'#918a86',2.12)
  function lid(f:Front,y:number){
    f.box(g,f.len/2,y-.159,-.071,f.len+.091,.328,.247,'#c5b7ac')
    f.box(m,f.len/2,y+.008,-.04,f.len+.12,.033,.232,'#a3978d')
  }
  for(let i=0;i<outer.length;i++){
    const f=new Front(outer[i],outer[(i+1)%outer.length])
    const y0=i===13?6.278:i===12||i===14?base:-.34
    f.box(tiles,f.len/2,(h+y0)/2,-.088,f.len+.082,h-y0,.177,i===9?'#f1d4c1':rose,2.01)
    lid(f,h)
    if(y0<0)f.box(g,f.len/2,.212,.003,f.len,.557,.127,'#84756e')
    if(i===9){
      strip(f,7.946,4.314,12.311,2.48,7,true)
      strip(f,7.946,9.302,12.311,2.48,7,true)
      const door=new Front([-25.062,-16.12],[-24.806,-14.694])
      door.box(m,.65,base+1.241,.043,1.39,2.568,.167,'#3a3530')
      door.face(glass,.663,base+1.569,.141,1.228,1.516,'#8e8882')
      continue
    }
    if(i>8||f.len<5.11)continue
    const count=Math.max(1,Math.floor(f.len/14.8))
    for(let j=0;j<count;j++){
      const start=f.len*j/count,len=f.len/count,x=start+len/2
      if(i===0&&j===0)continue
      for(let k=0;k<3;k++){
        const w=Math.max(2.87,len-3.812)
        strip(f,x,2.55+k*4.18,w,2.033,Math.round(w/1.73),i===0)
      }
      f.box(steel,start+.795,6.961,.087,.148,13.827,.155,'#aca399')
    }
  }
  for(let i=0;i<2;i++){
    const f=i?new Front(tower[0],tower[1]):new Front(tower[3],tower[0])
    f.box(tiles,f.len/2,1.022,-.123,f.len+.073,2.54,.248,'#98877e',2.312)
    f.box(g,f.len/2,.136,.018,f.len,.343,.104,'#61594f')
  }
  const mirrors=curtainWall(shell,g,s.sky,[new Front(tower[3],tower[0]),new Front(tower[0],tower[1])],base+.024,ht-.098)
  for(let i=0;i<4;i++){
    const a=new Front(tower[i],tower[(i+1)%4])
    lid(a,ht)
    if(i===1||i===2){
      a.box(tiles,a.len/2,(h+ht)/2,-.074,a.len+.17,ht-h+.022,.211,flake,1.936)
      if(i===2)strip(a,a.len*.5,h+2.63,7.672,1.745,4,true)
    }
  }
  // Roof visible from the glider. The projecting vents belong to the
  // decorative layer and never obstruct the entry walk.
  for(let i=0;i<4;i++){
    g.box(14.52,h+.139,-44.71-i*3.13,4.44,.871,2.35,'#aca9a4')
    for(let j=0;j<2;j++){
      const u=13.534+j*1.936,z=-44.71-i*3.13
      m.pole(u,h+.572,z,.731,.712,.09,'#d5d2cd',16)
      g.disk(u,h+.663,z,.63,'#555a5b',15)
      for(let b=-4;b<=4;b++)steel.box(u+b*.123,h+.672,z,.041,.024,1.194,'#9c9d99')
    }
  }
  const front=new Front([-10.31,.04],[10.847,.04])
  front.box(tiles,10.337,6.338,-.351,21.016,.255,3.092,'#d9c1b6',2.1)
  front.box(g,10.312,6.075,.061,20.833,.128,5.062,'#414141')
  for(let i=0;i<4;i++){
    front.box(m,10.326,6.113+i*.028,2.471-i*.663,21.134+i*.284,.224,.173,'#363737')
    front.box(steel,10.326,6.169+i*.028,2.579-i*.663,21.141+i*.284,.037,.052,'#8b9290')
  }
  front.box(g,10.265,5.65,.151,20.758,.726,.529,'#1b2221')
  for(let j=0;j<6;j++){
    const x=-8.334+3.321*j
    m.pole(x,5.76,1.275,.263,.294,.231,'#2e3031',20)
    lamps.pole(x,5.697,1.275,.216,.236,.071,'#fffada',20)
    m.box(x,5.772,1.778,.104,.38,1.47,'#444442')
  }
  ledSign(details)
  const plaque=new Front([10.859,-.07],[27.95,-.07])
  for(const j of [0,1]){
    const y=base+2.717-j*.83
    plaque.box(steel,1.26,y,.109,1.497,.766,.101,j?'#d5b175':'#917148')
    plaque.box(steel,1.26,y,.165,1.404,.676,.021,j?'#f1ca86':'#ae8862')
    plaque.panel(details,1.26,y,.186,1.389,.59,j?'浙江大学':'邵逸夫科学馆',{color:'#34241b',sub:j?'ZHEJIANG UNIVERSITY':'SHAW SCIENCE HALL',emissive:.26})
  }
  g.box(-.012,6.255,-4.226,20.93,.082,8.982,'#9f938a')
  g.box(-10.216,4.314,-1.318,.341,4.105,3.182,'#9f9186')
  g.box(10.45,4.314,-1.16,.719,4.105,2.676,'#af9a8b')
  scienceCourt(s,shell,details,main,detail)
  const lobby=foyer(s)
  root.add(lobby.root)
  main.finish(shell);detail.finish(details)
  let room:ReturnType<typeof auditorium>|undefined
  return {root,mirrors,update(x:number,y:number,z:number,night:number,closed:boolean){
    const u=x-SX,d=SZ-z,dist=u*u+d*d
    const inside=insideScience({x,y,z})
    const interior=inside&&d>11.8
    shell.visible=dist<460*460&&!interior
    details.visible=dist<97*97
    lobby.root.visible=!closed&&dist<118*118
    if(shell.visible)windows.emissiveIntensity=night*.486
    if(dist<61*61&&!room){
      room=auditorium(s);root.add(room.root)
    }
    if(room){
      room.root.visible=dist<76*76
      room.door.visible=closed
    }
    if(lobby.root.visible)lobby.update(night)
  },get room(){return room}}
}

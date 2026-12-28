import {clinicPot} from './clinicGarden'
import {wardReception} from './wardReception'
import {Front} from '../core/front'
import {inpatient,wardEntry,wardPorch,inpatientBlock,wardLobby} from '../../world/buildings/clinic'
import {letters,windowPane,ledStrip,contact,type Zone} from '../retail/shopfront'

// Red individual letters above a sheltered entrance. The thin pale bands
// and the strip of green stair glazing are visible in the campus directory.
export const wardFront=new Front(inpatient.a,inpatient.b)
export function inpatientDoor(k:Zone){
  const f=wardFront
  const {finish,g,metal,wall,little}=k
  const end=inpatient.w,h=inpatientBlock.h,u=wardEntry
  const spine=u-2.088,top=wardPorch.top,stone='#b2a398',pale='#ede9df'
  const width=2.056,edge=spine+width/2
  const left=spine-width/2,right=end-3.985
  for(const [a,b] of [[0,left],[edge,right]]){
    f.box(wall,(a+b)/2,(h+top)*.5,.229,b-a,h-top,.503,stone,3.159)
    f.box(g,(a+b)/2,top+.023,.237,b-a,.138,.575,'#675c57')
    for(const y of [8.101,11.842,15.58]){
      f.box(g,(a+b)/2,y,.477,b-a,.169,.061,pale)
      f.box(finish,(a+b)/2,y-.104,.479,b-a,.032,.04,'#84786b')
    }
  }
  f.face(g,spine,(top+h)*.5,.071,width,h-top,'#173937')
  for(let i=0;i<6;i++){
    const y=top+(i+.5)*1.926
    for(const side of [-1,1]){
      const x=spine+side*.485
      f.face(finish,x,y,.123,.916,1.857,i%3===1?'#305956':'#38665f')
      f.face(finish,x,y+.609,.129,.908,.41,'#548174')
      f.face(finish,x,y-.589,.131,.908,.199,'#213f40')
      f.face(k.clear,x,y,.141,.922,1.876,'#8acabd')
    }
    f.box(metal,spine,y,.171,.054,1.939,.089,'#465652')
    f.box(metal,spine,y-.919,.177,width,.084,.132,'#7a867d')
    if(i%2===1)f.box(finish,spine,y-.524,.215,.622,.482,.073,'#77766b')
    if(i===2||i===4){
      for(const s of [-1,1])f.line(metal,[spine+s*.41,y+.475,.281],[spine+s*.41,y-.078,.533],.022,'#4a625e')
      f.box(finish,spine,y+.181,.434,.893,.648,.07,'#1b3d3e')
    }
  }
  for(let i=0;i<4;i++){
    const y=i===0?2.05:6.451+(i-1)*3.741
    windowPane(f,k,end-1.861,y,.107,2.503,1.831,i%2===0)
    for(const d of [-.403,.403])f.box(finish,end-1.861+d,y,.131,.061,1.844,.079,pale)
    f.box(finish,end-1.861,y+.317,.134,2.553,.066,.081,pale)
    if(i===0){
      for(const x of [1.508,3.514])windowPane(f,k,x,y,.071,1.666,1.811)
      windowPane(f,k,14.193,y,.071,1.193,1.811,false)
    }else f.box(g,(end+right)/2,y-2.109,.045,end-right,.151,.145,pale)
  }
  const {left:a,right:b,depth,soffit}=wardPorch
  for(const [l,r] of [[0,u-2*wardLobby.half],[u+2*wardLobby.half,end]]){
    f.face(k.stucco,(l+r)/2,1.726,.011,r-l,3.454,'#c5b8ac',3.31)
    f.box(g,(l+r)/2,.179,.066,r-l,.362,.142,'#8c8984')
  }
  f.box(g,u,2.975,.193,4.775,.902,.544,'#a49181')
  f.box(k.stone,u,(soffit+top)*.5,depth*.5,b-a,top-soffit,depth,'#b9aba1',2.677)
  f.box(g,u,top,depth*.5,b-a+.16,.092,depth+.13,'#645b53')
  f.box(finish,u,soffit+.018,depth*.5,b-a-.109,.058,depth-.034,'#f1e7d4')
  for(const s of [-1,1]){
    const x=u+s*3.262
    f.box(k.stone,x,1.722,.292,1.773,3.412,.554,'#b1a296',2.613)
    f.box(g,x,.157,.328,1.815,.302,.633,'#6b615a')
    f.panel(k.signs,x,1.854,.581,.574,.428,s===1?'住院部':'住 院',{color:pale,bg:'#44766d',width:196})
    clinicPot(f,k,u+s*3.594,3.497,0,.987)
    ledStrip(f,k,u+s*1.912,soffit-.028,2.144,1.803,.185)
  }
  wardReception(k,f)
  letters(f,k,u+.71,top+.92,depth-.039,5.111,1.745,'住院部','#b6524a','#6e332d','600',.17)
  for(let j=-1;j<=1;j++){
    const x=u+.71+j*1.63
    f.box(metal,x,top+.593,depth-.141,.049,1.37,.087,'#503e37')
    f.line(little,[x,top+.792,depth-.14],[x,top+.032,depth-1.125],.026,'#653d37')
  }
  f.panel(k.signs,u,3.754,depth+.019,4.762,.432,'浙江大学校医院',{color:'#924339',width:632})
  contact(f,k,u,.059,1.774,8.535,4.751)
}

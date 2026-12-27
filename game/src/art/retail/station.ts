import {metro} from '../../world/streets/xixi'
import {Front} from '../core/front'
import {type Zone} from './shopfront'

const f=new Front(metro.a,metro.b)
const rail='#56616a',alloy='#96999b',black='#2d363e',white='#dddfe1',yellow='#ffc435'
// C exit is a street landmark. There is no path down into the underground concourse.
export function station(k:Zone){
  const {g,metal,wall,clear,finish,signs,bright,little}=k
  const m=f.len*.5
  f.box(g,m,.143,-5,f.len+.316,.277,10.433,'#776f66')
  f.box(g,m,1.572,-10.121,f.len,2.932,.134,black)
  f.box(g,m,3.811,-4.45,f.len+.617,.213,11.946,rail)
  for(const sign of [-1,1]){
    const u=m+sign*m
    f.box(wall,u,.426,-4.882,.254,.831,10.217,'#7a8482',2.643)
    f.box(g,u,.868,-4.88,.317,.107,10.378,rail)
    f.box(g,u,3.596,-4.44,.361,.462,12.044,rail)
    f.box(clear,u,2.133,-4.958,.034,2.555,9.991,'#77a3b0')
    for(let i=0;i<5;i++)f.box(finish,u,1.956,-2.486*i,.117,3.771,.134,black)
    for(const t of [-.85,.85])f.box(finish,u+sign*.117,2.687,-5.224+t,.021,.143,1.571,'#98aab4')
    f.box(g,m+sign*(m+.152),1.93,.113,.305,3.853,.316,alloy)
    f.box(g,m+sign*(m+.113),3.73,-4.45,.261,.338,11.93,alloy)
    f.box(finish,m+sign*(m-.061),.196,-.319,.318,.174,1.28,rail)
  }
  for(let i=0;i<6;i++)f.box(g,m,3.386,1.392-i*2.176,f.len,.142,.152,black)
  for(let i=0;i<5;i++)f.box(finish,i*f.len/4,3.376,-4.378,.069,.068,11.668,black)
  f.box(g,m,3.569,1.459,f.len+.549,.652,.176,rail)
  f.box(finish,m,3.548,1.572,f.len+.178,.477,.065,'#494f55')
  f.panel(signs,m,3.543,1.615,1.499,.435,'古 荡 站',{sub:'Gudang Station',color:'#f4edd9',font:'KaiTi,serif',emissive:.56,width:336})
  f.panel(signs,.417,3.546,1.615,.36,.302,'3',{bg:yellow,color:'#473f37',width:84})
  f.panel(signs,f.len-.53,3.544,1.615,.969,.396,'C 出入口',{sub:'Entrance',width:218,emissive:.67})
  f.panel(signs,m,2.675,-1.74,2.041,.283,'本站可换乘地面公交',{bg:'#12222b',color:'#ffd186',emissive:.96,width:384})
  for(const side of [-1,1]){
    const u=m+side*.865
    f.box(g,u,1.383,-9.214,1.459,2.088,.054,'#333b44')
    f.box(g,u,.26,-4.541,1.544,.101,8.701,rail)
    for(let j=0;j<26;j++){
      const d=-.492-j*.311
      f.box(finish,u,.323,d,1.499,.044,.271,'#888d8e')
      f.box(little,u,.349,d+.123,1.48,.017,.023,'#ccc651')
    }
    for(const d of [-1,1]){
      f.box(metal,u+.711*d,.653,-4.489,.084,.821,8.448,alloy)
      f.box(g,u+.711*d,1.092,-4.475,.108,.098,8.547,black)
      f.line(metal,[u+.711*d,1.091,-.243],[u+.711*d,.437,.159],.058,black)
    }
    f.box(g,u,2.702,-.516,1.583,.377,.149,black)
    f.box(bright,u,2.694,-.438,.187,.189,.017,'#ed534c')
    f.box(g,u,2.688,-.427,.121,.055,.019,white)
  }
  for(const side of [-1,1]){
    f.box(bright,m+side*.741,3.265,-.551,.071,.054,2.984,'#f5f0c1')
    f.box(finish,m+side*.741,3.852,-3.997,.032,.011,10.592,black)
  }
  const u=-1.687,d=2.056
  f.box(g,u,2.142,d,.205,4.246,.228,'#484b51')
  f.box(g,u,4.112,d,.779,2.566,.232,'#2a343d')
  for(const side of [-1,1]){
    const write=(text:string,y:number,h:number,bg:string,color:string,sub='')=>{
      const symbol=f.panel(signs,u,y,d+side*.125,.701,h,text,{color,bg,sub,width:172,emissive:.447})
      if(side<0)symbol.rotation.y+=Math.PI
    }
    write('地铁',4.91,.641,'#b03737','#fff','METRO')
    write('3',4.28,.539,yellow,'#252d35')
    write('C',3.428,1.039,'#2f3d4a','#fcf5e8','古荡站')
  }
  for(let i=0;i<12;i++){
    f.box(finish,m,.065,1.056+i*.204,4.113,.024,.201,'#c1b278')
    for(const s of [-1,0,1])f.box(little,m,.082,1.056+i*.204+s*.059,4.09,.014,.017,'#dcce98')
  }
}

import type * as T from 'three'
import {southGate,plumSite,tiledWall,southPost} from '../../world/streets/south'
import {type Point,PI,sin,cos,rng,sample} from '../../math'
import type {Surfaces} from '../core/surfaces'
import {type Batch,type Geo,type P3,textPlate} from '../core/mesh'
import {Front} from '../core/front'
import {panels} from '../../world/streets/perimeter'


const chalk='#edeee6',mortar='#cbc8b9',slate='#464644',grey='#706f66',dark='#25292b',gold='#d6b364'
const {pos,yaw}=southGate
const at=(u:number,y:number,d:number):P3=>{const [x,z]=pos(u,d);return [x,y,z]}
function laneDetails(b:Batch,s:Surfaces){
  const g=b.get(s.plain),plants=b.get(s.bushes),r=rng(32072),bars=b.get(s.metal)
  const runs:[Point,Point,number][]=[
    [[-416.42,-396.481],[-416.26,-389.415],.94],[[-415.275,-379.203],[-414.693,-367.929],1.02],
    [[-420.137,-414.581],[-420.43,-405.669],1.082],[[-417.709,-431.71],[-417.66,-419.914],.773],
    [[-402.699,-380.803],[-401.83,-363.362],.662],[[-388.998,-389.391],[-379.689,-389.463],.791],
    [[-398.356,-389.477],[-394.91,-389.551],.686]
  ]
  for(const [a,c,h] of runs){
    const f=new Front(a,c),n=Math.ceil(f.len/.617)
    f.box(g,f.len/2,.17,0,f.len,.305,1.169,'#968778')
    f.box(g,f.len/2,.274,0,f.len+.161,.081,1.221,'#bcb19f')
    f.box(plants,f.len/2,h*.426+.241,0,f.len-.08,h*.704,.965,'#436239')
    for(let j=0;j<n;j++){
      for(const sign of [-1,1]){
        const u=(j+r())*f.len/n
        plants.ellipsoid(...f.at(u,h*.717+.238,sign*.246),.443,.397*r()+.188,.417,
          sample(r,['#3e6033','#3b5b38','#597e39','#506d29']),6,4)
      }
    }
  }
  for(const z of [-370.79,-377.1,-389.545,-398.566,-416.592,-434.669]){
    const x=z> -384?-412.42+(z+384)*.092:-412.417
    g.disk(x,.051,z,.346,'#414951',18)
    g.disk(x,.052,z,.316,'#646863',18)
    for(let j=-2;j<=2;j++)bars.box(x+.073*j,.055,z,.048,.006,.289,'#4a5357')
  }
}
function whiteWalls(b:Batch,s:Surfaces,letters:T.Group){
  const g=b.get(s.plain),wall=b.get(s.masonry),ash=b.get(s.stone)
  let panel=0
  for(const {a,b:to} of panels){
    if(!tiledWall(a,to))continue
    const f=new Front(to,a),len=f.len,m=len/2
    const n=Math.max(1,Math.round(len/5.18)),w=len/n
    f.box(g,m,1.318,0,len+.025,1.978,.256,chalk)
    f.box(wall,m,.193,0,len+.021,.433,.284,'#948879',1.441)
    f.box(g,m,.432,0,len,.049,.326,mortar)
    f.box(g,m,2.212,0,len+.022,.143,.337,'#a29d8f')
    f.box(g,m,2.342,0,len+.062,.143,.611,slate)
    f.box(g,m,2.442,0,len+.077,.175,.262,'#5a5954')
    f.box(g,m,2.562,0,len+.058,.109,.147,'#383938')
    for(let j=0;j<n;j++){
      const u=w*(j+.5)
      f.box(g,u-w/2,1.162,0,.231,2.481,.428,'#deded7')
      f.box(g,u-w/2,2.381,0,.341,.111,.518,slate)
      if(w<3.72)continue
      const notice=Math.abs(to[1]+391)<7.5||panel%3===1
      if(notice||panel%4===2){
        const a=Math.min(3.52,w-1.052)
        f.box(g,u,1.298,.154,a+.105,1.225,.063,'#46484b')
        f.box(ash,u,1.298,.192,a,1.128,.043,notice?'#dbdfd3':'#cecbb5',1.77)
        // Ink hills and pale layers of distant trees on the framed murals.
        const r=rng(panel*3+78)
        for(let row=0;row<3;row++){
          const d=.218+row*.009
          let v=.937+row*.097
          for(let k=0;k<16;k++){
            const h=1.047-row*.095+.187*sin(k*.73+row)+r()*.226
            const u0=u-a*.474+k*a*.05925,u1=u0+a*.05925
            g.quad(f.at(u0,.792,d),f.at(u1,.792,d),f.at(u1,h,d),f.at(u0,v,d),['#a4afa5','#778b85','#51645e'][row]);v=h
          }
        }
        if(notice){
          f.panel(letters,u,1.582,.259,a*.731,.31,panel%2?'求 是 创 新':'请 勿 停 车',
            {width:320,color:panel%2?'#37484a':'#a93931'})
          f.box(g,u-a*.409,1.525,.247,.116,.217,.024,'#a53e38')
        }
      }
      panel++
    }
    const count=Math.round(len/.201),tileStep=len/count
    for(let i=0;i<count;i++){
      const u=(i+.5)*tileStep
      const tone=i%4===3?'#555452':i%3===0?'#444442':'#50504d'
      // Barrel tiles turn down on both sides of the ridge.
      for(const side of [-1,1]){
        const high=f.at(u,2.492,.018*side),low=f.at(u,2.382,.411*side)
        g.rod(low,high,.089,.079,tone,7,false)
        const p=f.at(u,2.374,.426*side)
        g.rod(p,low,.086,.093,i%3===2?'#696861':'#52524d',8)
      }
    }
  }
}
function plum(b:Batch,s:Surfaces){
  const tree=b.get(s.bark),flowers=b.get(s.bushes),r=rng(1793)
  const [x,z]=plumSite
  const base:P3=[x,0,z],fork:P3=[x+.18,2.619,z-.322]
  tree.rod(base,fork,.203,.144,'#664338',9)
  for(let j=0;j<9;j++){
    const angle=j*2.4,spread=1.182+r()*1.987,h=1.57+2.218*r()
    const mid:P3=[fork[0]+cos(angle)*spread*.6,fork[1]+h*.49,fork[2]+sin(angle)*spread*.59]
    tree.rod(fork,mid,.096,.053,'#694439',7)
    for(let k=0;k<5;k++){
      const a=angle+.327*(k-2)
      const tip:P3=[fork[0]+cos(a)*(spread+1.036*r()),fork[1]+h+1.177*r(),fork[2]+sin(a)*(spread+.918*r())]
      tree.rod(mid,tip,.055,.013,'#694133',6)
      for(let w=0;w<8;w++){
        const u=tip[0]+1.435*r()-.718,v=tip[2]+1.496*r()-.748,y=tip[1]+r()*.866-.368
        if(w%2)tree.rod(tip,[u+.087,y+.112,v],.018,.006,'#764536',5,false)
        const tone=sample(r,['#d77389','#da8596','#af4c6c','#ec9fa1','#ffb2bb'])
        flowers.ellipsoid(u,y,v,.153+r()*.332,.129+r()*.288,.169+r()*.27,tone,6,4)
      }
    }
  }
}

export function southGateway(b:Batch,s:Surfaces,letters:T.Group){
  laneDetails(b,s)
  whiteWalls(b,s,letters)
  plum(b,s)
  const g=b.get(s.plain),m=b.get(s.metal),wall=b.get(s.masonry),glass=b.get(s.glass),bright=b.get(s.lit)
  const blue='#285a9a',greyBlue='#204772'
  const box=(mesh:Geo,u:number,y:number,d:number,w:number,h:number,l:number,c:string,tile=0)=>mesh.box(...at(u,y,d),w,h,l,c,yaw,tile)
  const panel=(u:number,y:number,d:number,w:number,h:number,label:string,side=1,sub='')=>{
    const t=textPlate(label,w,h,{bg:'#175486',border:'#d6e3d3',width:256,color:'#f6f5e7',sub})
    t.position.set(...at(u,y,d));t.rotation.y=yaw+(side>0?0:PI);letters.add(t)
  }
  for(const side of [-1,1]){
    const u=side*2.37
    box(g,u,1.298,0,.599,2.691,.706,chalk)
    box(wall,u,.151,0,.65,.383,.734,'#908c7c',1.216)
    box(g,u,2.687,0,.718,.137,.834,'#67655c')
    const corners=[[-.357,-.41],[.357,-.41],[.357,.41],[-.357,.41]]
    for(let i=0;i<4;i++){
      const a=corners[i],c=corners[(i+1)%4]
      g.tri(at(u+a[0],2.749,a[1]),at(u,2.938,0),at(u+c[0],2.749,c[1]),'#a19a86')
    }
    if(side===1)panel(u,1.398,.362,.532,.297,'南 门',1,'行 人 通 道')
    else panel(u,.781,.362,.54,.309,'请勿停车')
    panel(u,1.53,-.359,.519,.318,'南 门',-1)
    // Wrought-iron leaves are open inwards. Each gold corner follows the
    // rising arc of the rails, so the leaves also read clearly in silhouette.
    const leaf=(t:number,y:number)=>at((1.975-.25*t)*side,y,.246-t*1.869)
    for(let j=0;j<=8;j++){
      const t=j/8,h=2.135+.343*sin(PI*.5*t)
      m.rod(leaf(t,.083),leaf(t,h),j%4?.021:.033,.021,dark,6)
      m.rod(leaf(t,h-.013),leaf(t,h+.133),.051,.002,'#565247',6)
      if(j===8)continue
      const next=t+.125,top=2.135+.343*sin(PI*.5*next)
      for(const a of [0,.211]){
        m.rod(leaf(t,h-a),leaf(next,top-a),.028,.028,dark,6)
      }
      for(const y of [.179,.321,1.304])m.rod(leaf(t,y),leaf(next,y),.023,.023,dark,6)
      const mid=t+.0625,center=leaf(mid,h-.108)
      for(const v of [-1,1]){
        m.rod(center,leaf(mid+v*.04,h-.047),.043,.021,gold,6)
        m.rod(center,leaf(mid+v*.046,h-.079),.031,.009,gold,6)
      }
    }
    const [x,z]=pos(southPost*side,.498)
    m.pole(x,.031,z,.067,.057,.803,'#c9cdcf')
    for(const y of [.341,.651])m.pole(x,y,z,.069,.068,.089,'#b84235')
    box(m,1.213*side,.664,-3.741,.307,1.208,1.822,'#969c9a')
    box(g,1.213*side,1.249,-3.741,.332,.097,1.849,'#262f32')
    for(const t of [-1,1]){
      box(bright,side*1.213,1.297,-3.741+t*.706,.146,.029,.265,'#65c98e')
      box(m,side*1.185,.097,-3.746+t*.942,.339,.165,.137,'#dcab46')
    }
    for(const d of [-1.427,-6.693]){
      const u=side*2.078
      m.rod(at(u,.065,d),at(u,2.546,d),.05,.04,'#878d8d',7)
      m.rod(at(u,2.043,d),at(0,2.795,d),.035,.025,'#a2a3a3',6)
    }
    box(g,side*2.171,2.481,-4.071,.069,.209,5.52,greyBlue)
    const q=[at(side*2.193,2.589,-6.832),at(side*2.193,2.589,-1.316),at(0,3.212,-2.971),at(0,3.212,-5.182)]
    if(side>0)q.reverse()
    b.get(s.trim).quad(q[0],q[1],q[2],q[3],blue)
  }
  for(const side of [-1,1]){
    const end=-4.071+side*2.769
    box(g,0,2.493,end,4.419,.221,.051,greyBlue)
    b.get(s.trim).tri(at(-2.196,2.59,end),at(2.196,2.59,end),at(0,3.213,end-side*1.66),blue)
    panel(.018,2.48,end+side*.031,1.053,.232,'人行通道',side)
  }
  box(bright,0,2.79,-4.103,.111,.048,2.172,'#fff5d1')
  // One-storey guardhouse with the deep concrete overhang visible from the lane.
  box(wall,-4.45,1.668,-4.339,4.349,3.333,5.731,'#c6c5b9',1.98)
  box(g,-4.437,3.346,-4.515,5.899,.272,7.774,'#74736d')
  box(wall,-4.437,3.586,-4.515,5.909,.247,7.789,'#a5a395',1.922)
  box(g,-4.437,3.727,-4.515,5.935,.069,7.793,grey)
  for(const d of [-5.79,-2.89]){
    box(g,-2.271,1.86,d,.062,1.691,2.499,dark)
    box(glass,-2.237,1.86,d,.063,1.598,2.398,'#44525a')
    for(let i=-1;i<=1;i++)box(m,-2.181,1.873,d+i*.59,.101,1.581,.057,'#7b817e')
    box(g,-2.152,1.004,d,.244,.133,2.643,'#a7a298')
  }
  box(g,-4.205,1.489,-7.232,1.461,2.859,.059,'#403930')
  box(g,-4.208,1.412,-7.297,1.29,2.676,.078,'#51645e')
  box(glass,-4.213,1.955,-7.351,1.098,1.26,.062,'#45565e')
  for(let i=-2;i<=2;i++)box(m,-4.203+.229*i,1.944,-7.427,.027,1.245,.036,'#878e91')
  box(m,-4.712,1.295,-7.397,.172,.051,.081,'#bbbcbc')
  box(g,-5.592,1.881,-7.288,.796,1.293,.161,'#445258')
  box(g,-5.592,1.881,-7.377,.737,1.215,.033,'#f0efeb')
  panel(-5.597,2.296,-7.407,.697,.191,'南 门 值 班 室',-1)
  for(let j=0;j<7;j++)box(g,-5.581,2.013-j*.109,-7.411,.524,.031,.036,'#899ca4')
  box(g,-4.468,2.947,-1.139,3.531,.112,1.167,'#536455')
  box(g,-4.51,3.038,-1.132,3.621,.107,1.173,'#375d53')
  box(g,-4.314,1.884,-1.443,3.689,1.68,.137,'#3c4f59')
  for(let i=-4;i<=4;i++)box(m,-4.314+i*.432,1.881,-1.371,.034,1.683,.079,'#85817a')
}

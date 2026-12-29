import {PI,rng} from '../../math'
import {studyCourses,studyDesks,studyFurniture,type HallNumber as Hall} from '../../world/buildings/studyDesks'
import {Geo,basicMat,canvasMap} from '../core/mesh'
import {type RoomKit,loc,ink,pale,ash,teak,brass,jade} from '../library/libraryKit'
import {textbook} from '../library/libraryShelves'
import {smartCabinet,smartDesk,smartLectern} from './smartStudy'
export {smartDesk,smartStudy} from './smartStudy'

const metal='#556064',maple='#c99359',ivory='#ede5d2',slate='#355a58'
const spareChalk='#efd595',chalk='#e4ede4',blue='#a3d9eb'
// Four lessons per building. Each chalkboard fills a quadrant of its atlas.
// Keep the lesson order aligned with studyCourses and the classroom prompts.
const lessons:Record<Hall,string[][]>={
  1:[
    ['与门','Y = A · B','0 · 1 = 0','1 · 1 = 1'],
    ['电容充电','τ = RC','u(0) = 0','u(τ) ≈ 0.632 E'],
    ['幅度调制','m = 0.5','A(t) = 1 + m cos Ωt','s(t) = A(t) cos ωt'],
    ['真空平面波','E ⟂ H','S = E × H','c = λf']
  ],
  2:[
    ['切线方程','f(x) = x²','f′(1) = 2','y = 2x − 1'],
    ['向量相加','u = (2, 1)','v = (1, 2)','u + v = (3, 3)'],
    ['正态分布','X ~ N(μ, σ²)','E(X) = μ','D(X) = σ²'],
    ['简谐振动','F = −kx','ω² = k / m','x = A cos(ωt)']
  ],
  3:[
    ['折射定律','n₁ sin i = n₂ sin r','n₂ > n₁','0 < r < i'],
    ['光子能量','E = hf','c = λf','E = hc / λ'],
    ['谐振腔','2nL = qλ','q = 1, 2, 3, …','Δf = c / (2nL)'],
    ['开普勒望远镜','f₁ > f₂ > 0','L = f₁ + f₂','Γ = −f₁ / f₂']
  ],
  4:[
    ['三视图','长对正','高平齐','宽相等'],
    ['串联电阻','R = R₁ + R₂','U = IR','U₁ = IR₁'],
    ['周期信号','x(t) = A sin(ωt)','T = 2π / ω','x(t + T) = x(t)'],
    ['单位负反馈','e = r − y','y = Ge','T = G / (1 + G)']
  ]
}
function chalkPicture(c:CanvasRenderingContext2D,no:Hall,i:number){
  const line=(color:string,...xy:number[])=>{
    c.strokeStyle=color;c.beginPath();c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.stroke()
  }
  const curve=(fn:(x:number)=>number)=>{
    c.strokeStyle=blue;c.beginPath()
    for(let x=0;x<=180;x+=2)c.lineTo(x,fn(x))
    c.stroke()
  }
  c.translate(282,82);c.lineWidth=2.4;c.lineJoin=c.lineCap='round'
  if(no===1){
    if(i===0){
      for(const [j,[a,b]] of [[33,119],[75,164],[75,119]].entries()){
        const y=31+j*47
        c.fillStyle=chalk;c.fillText('ABY'[j],-12,y)
        line(j===2?spareChalk:blue,13,y,a,y,a,y-27,b,y-27,b,y,183,y)
      }
    }else if(i===1){
      line(chalk,0,2,0,127,184,127);line(spareChalk,0,57,48,57,48,127)
      curve(x=>127-110*(1-Math.exp(-x/48)))
      c.fillStyle=spareChalk;c.fillText('τ',41,151)
    }else if(i===2){
      line(chalk,0,71,181,71)
      const envelope=(x:number)=>43+21.5*Math.cos(x*PI/90)
      curve(x=>71+envelope(x)*Math.cos(x*PI/9))
      curve(x=>71-envelope(x));curve(x=>71+envelope(x))
    }else{
      line(chalk,64,92,64,4,56,16);line(chalk,64,4,72,16)
      line(blue,64,92,13,137,20,122);line(blue,13,137,29,134)
      line(spareChalk,64,92,177,92,163,84);line(spareChalk,177,92,163,100)
      c.fillStyle=chalk;c.fillText('E',79,25);c.fillText('H',1,102);c.fillText('S',149,78)
    }
    return
  }
  if(no===3){
    if(i===0){
      line(blue,0,72,190,72);line(chalk,92,1,92,144)
      line(spareChalk,21,7,92,72,126,142);line(spareChalk,51,46,63,45,61,34)
      c.fillStyle=chalk;c.fillText('n₁',142,42);c.fillText('n₂',142,118)
    }else if(i===1){
      line(chalk,0,3,0,128,188,128)
      curve(x=>128-2320/(x+19))
      c.fillStyle=spareChalk;c.fillText('E',11,25);c.fillText('λ',164,116)
    }else if(i===2){
      line(chalk,0,17,0,110);line(chalk,180,17,180,110)
      curve(x=>63+37*Math.sin(x*PI/45));curve(x=>63-37*Math.sin(x*PI/45))
      line(spareChalk,0,118,0,128,180,128,180,118)
      c.fillStyle=chalk;c.fillText('L',82,120)
    }else{
      line(chalk,0,75,189,75)
      for(const [x,r] of [[23,62],[159,37]]){
        line(blue,x,75-r,x,75+r,x-6,67+r);line(blue,x-6,83-r,x,75-r,x+6,83-r)
        line(blue,x,75+r,x+6,67+r)
      }
      for(const s of [-1,1])line(spareChalk,0,75+s*44,23,75+s*44,159,75-s*24,191,75-s*24)
    }
    return
  }
  const id=i+(no===4?4:0)
  if(id===0){
    line(chalk,0,100,184,100);line(chalk,90,0,90,131)
    curve(x=>100-((x-90)/10)**2)
    line(spareChalk,86,130,180,36)
    c.fillStyle=spareChalk;c.beginPath();c.arc(140,75,4,0,PI*2);c.fill()
  }else if(id===1){
    line(blue,0,127,118,84,177,0);line(chalk,0,127,59,43,177,0)
    line(spareChalk,0,127,177,0,160,3);line(spareChalk,177,0,168,16)
  }else if(id===2){
    line(chalk,0,123,180,123);line(spareChalk,90,123,90,12)
    curve(x=>123-110*Math.exp(-((x-90)**2)/1570))
    c.fillStyle=spareChalk;c.fillText('μ',83,144)
  }else if(id===3){
    line(chalk,5,3,5,116,182,116)
    const zig=[5,76,22,76]
    for(let i=1;i<12;i++)zig.push(22+i*8,i%2?56:96)
    line(blue,...zig,118,76,137,76)
    line(spareChalk,137,40,180,40,180,116,137,116,137,40)
  }else if(id===4){
    line(chalk,7,7,50,7,50,41,101,41,101,74,7,74,7,7)
    line(chalk,124,7,168,7,168,74,124,74,124,7);line(blue,124,41,168,41)
    line(chalk,7,94,101,94,101,138,7,138,7,94);line(blue,50,94,50,138)
  }else if(id===5){
    line(chalk,11,57,11,15,52,15);line(chalk,102,15,168,15,168,42)
    line(chalk,168,92,168,121,11,121,11,73)
    line(blue,52,6,102,6,102,24,52,24,52,6)
    line(blue,159,42,177,42,177,92,159,92,159,42)
    line(spareChalk,-3,57,25,57);line(spareChalk,4,73,18,73)
  }else if(id===6){
    line(chalk,0,69,191,69);line(chalk,0,2,0,135)
    curve(x=>69-51*Math.sin(x*PI/45))
    line(spareChalk,23,10,23,3,113,3,113,10)
  }else{
    line(chalk,-12,41,23,41);line(chalk,61,41,87,41);line(chalk,139,41,198,41,188,35)
    line(blue,170,41,170,126,42,126,42,60)
    c.strokeStyle=chalk;c.beginPath();c.arc(42,41,19,0,PI*2);c.stroke()
    line(spareChalk,87,13,139,13,139,69,87,69,87,13)
    c.fillStyle=chalk;c.fillText('G',103,50);c.fillText('−',49,77);c.fillText('+',14,31)
  }
}
function chalkAtlas(no:Hall){
  const rand=rng(4847)
  return basicMat({map:canvasMap(1024,512,c=>{
    for(const [id,[topic,...notes]] of lessons[no].entries()){
      c.save();c.translate(id%2*512,Math.floor(id/2)*256)
      const wash=c.createLinearGradient(0,0,0,256)
      wash.addColorStop(0,'#19382f');wash.addColorStop(.4,'#2d5045');wash.addColorStop(1,'#173831')
      c.fillStyle=wash;c.fillRect(0,0,512,256)
      c.fillStyle='rgba(250,251,236,.022)'
      for(let i=0;i<280;i++)c.fillRect(rand()*425,rand()*245,rand()*85,rand()*8)
      c.font='bold 32px KaiTi, STKaiti, "Microsoft YaHei", sans-serif'
      c.fillStyle=chalk;c.fillText(studyCourses[no][id],29,49,229)
      c.fillStyle=spareChalk;c.fillText(topic,274,49,221)
      c.fillRect(28,63,454,2)
      c.font='italic 26px "Cambria Math", KaiTi, serif'
      for(const [j,note] of notes.entries()){
        c.fillStyle=j===2?spareChalk:chalk
        c.fillText(note,34+j*5,111+j*50,233)
      }
      chalkPicture(c,no,id)
      c.restore()
    }
  })})
}
const chalkMaterial:Partial<Record<Hall,ReturnType<typeof chalkAtlas>>>={}
function classroom(k:RoomKit,no:Hall,level:number,h:number){
  const id=level-1,x=-5.835,board=new Geo()
  k.box(x,h+1.79,11.78,2.881,1.47,.077,metal)
  const a=id%2/2,b=1-Math.floor(id/2)/2
  board.quad(loc(x-1.39,h+1.095,11.735),loc(x+1.39,h+1.095,11.735),
    loc(x+1.39,h+2.485,11.735),loc(x-1.39,h+2.485,11.735),'#ffffff',
    [a+.003,b-.494,a+.497,b-.006])
  k.group.add(board.mesh(chalkMaterial[no]??=chalkAtlas(no),false,false))
  k.box(x,h+1.054,11.678,2.86,.042,.191,'#aab5b2')
  k.box(x-.91,h+1.104,11.666,.17,.057,.093,teak)
  for(let i=0;i<3;i++)k.box(x+.73+i*.109,h+1.086,11.648,.077,.018,.019,i?chalk:spareChalk)
  k.box(x,h+2.655,11.707,2.963,.103,.135,ivory)
  k.light(x,h+2.598,11.678,2.793,.013,.077)
  // A ceiling mount clear of both rows of lights.
  const ceiling=h+(level===1?3.8:no<=2?4.06:3.68)-.2
  const d=8.692
  k.box(x,ceiling-.216,d,.053,.432,.053,metal)
  k.box(x,ceiling-.49,d,.476,.148,.355,'#d4d7d0')
  k.box(x,ceiling-.49,d+.173,.451,.114,.028,ash)
  k.light(x+.121,ceiling-.488,d+.196,.086,.078,.019,'#c8e9ff')
  for(let i=0;i<6;i++)k.box(x-.175+i*.034,ceiling-.488,d-.179,.016,.072,.013,metal)
  const podium=studyFurniture[studyDesks.length],u=podium.u,z=podium.d
  if(no===4)return smartLectern(k,u,z,h)
  k.box(u,h+.51,z,podium.w-.13,1.02,podium.l-.09,teak)
  k.box(u,h+.597,z-.291,podium.w-.21,.693,.021,slate)
  k.box(u,h+.942,z-.304,podium.w-.185,.021,.03,brass)
  k.print(u,h+.594,z-.312,1.154,.244,studyCourses[no][level-1],pale,slate)
  k.box(u,h+.054,z,podium.w-.062,.106,podium.l-.03,ash)
  k.oak.box(u,h+1.027,-z,podium.w,.08,podium.l,maple,0,1.034)
  textbook(k,u+.337,h+1.068,z,level,.157)
  k.bar(loc(u-.422,h+1.062,z-.135),loc(u-.358,h+1.284,z+.102),.013,ash)
  k.box(u-.355,h+1.29,z+.113,.037,.034,.061,ink)
  k.contact(u,h,z,podium.w,podium.l)
}

function desk(k:RoomKit,index:number,h:number,seed:number,modern:boolean){
  const {u,d,study}=studyDesks[index],{w,l,d:centre}=studyFurniture[index]
  const y=h+.751,seat=d-.45
  const trim=modern?'#7b7973':study?slate:metal,finish=modern?'#f1dcc2':study?'#edd3a4':maple
  k.contact(u,h,centre,w,l)
  k.box(u,y-.041,d,w,.071,.525,study?'#c49b70':'#99613e')
  k.oak.box(u,y-.008,-d,w,.016,.524,finish,0,1.06)
  k.box(u,h+.538,d+.189,w-.107,.258,.031,trim)
  for(const side of [-1,1]){
    const x=u+side*(w*.5-.071)
    k.box(x,h+.364,d,.047,.691,.074,trim)
    k.box(x,h+.029,d,.061,.054,.491,trim)
    const leg=u+side*.19
    k.box(leg,h+.442,seat-.222,.032,.884,.034,metal)
    k.box(leg,h+.214,seat+.159,.032,.427,.034,metal)
  }
  const upholstery=modern?'#363e44':study?'#688783':maple
  k.box(u,h+.423,seat,.454,.054,.401,modern?upholstery:finish)
  k.box(u,h+.794,seat-.239,.478,.197,.047,upholstery)
  k.box(u,h+.64,seat-.232,.453,.061,.032,upholstery)
  k.contact(u,h,seat,.46,.39)
  if(study&&modern){
    // Pale partitions and walnut strips capped with frosted glass.
    const v=u-w*.5+.019
    k.box(v,h+.379,d,.036,.746,.537,'#dedfdc')
    k.box(u,h+.431,d+.249,w,.852,.043,'#e7e9e4')
    k.box(u,y+.06,d+.248,w,.068,.054,'#604b43')
    k.box(u,y+.133,d+.247,w-.02,.074,.014,'#c4d8dc')
    k.box(u,y+.173,d+.247,w,.014,.027,'#a7aeb0')
    k.box(v,y+.086,d,.035,.172,.536,'#c4d8dc')
    k.box(v,y+.172,d,.04,.017,.538,'#a5adae')
  }else if(study){
    k.box(u,y+.082,d+.251,w-.035,.163,.033,'#84a199')
    k.box(u-.559,y+.084,d+.009,.033,.168,.469,'#74948d')
    // Keep the light and outlet at the far edge, away from the sitting pose.
    k.box(u+.437,y+.158,d+.182,.025,.317,.035,trim)
    k.box(u+.253,y+.305,d+.182,.405,.032,.062,trim)
    k.light(u+.25,y+.284,d+.182,.367,.011,.046,'#fff5d6')
    k.glowPatch(u+.22,y+.003,d,.669,.462,'#ffeda7')
    k.box(u-.354,y+.087,d+.225,.15,.074,.022,ivory)
    for(const side of [-1,1])k.box(u-.354+side*.027,y+.088,d+.209,.01,.032,.013,ash)
  }
  textbook(k,u-.321,y+.001,d-.014,seed,((seed%5)-2)*.096)
  if(seed%3===0)textbook(k,u-.332,y+.053,d-.012,seed+4,-.124)
  const note=u+.054
  k.box(note,y+.009,d-.032,.349,.018,.244,ivory)
  k.solid.flat(note,y+.019,-d+.032,.006,.243,'#b49d7e')
  for(const side of [-1,1])for(let i=0;i<5;i++){
    k.solid.flat(note+side*.087,y+.02,-d-.036+i*.031,.128-((seed+i)%3)*.013,.004,'#858692')
  }
  k.box(note+.211,y+.009,d-.033,.013,.015,.162,seed%2?jade:ink,.245)
}

function bookcase(k:RoomKit,h:number,level:number){
  const {u,d,w,l,h:height}=studyFurniture[studyDesks.length+1]
  const face=d-l/2,half=w/2
  k.box(u,h+height/2,d+l/2-.03,w,height,.058,teak)
  for(const side of [-1,0,1])k.box(u+side*(half-.027),h+height/2,d,.052,height,l,maple)
  for(let i=0;i<=6;i++){
    const y=h+.082+i*.326
    k.box(u,y,d,w-.013,.047,l,teak)
    if(i===6)break
    for(const side of [-1,1]){
      const x=u+side*half/2,a=.087*((i+level+side)%8),b=((i*3+level+side)%8)/8
      const z=face+.052
      k.books.quad(loc(x-.6,y+.02,z),loc(x+.6,y+.02,z),loc(x+.6,y+.306,z),loc(x-.6,y+.306,z),
        '#ffffff',[a,b+.002,a+.225,b+.122])
    }
  }
  k.contact(u,h,d,w,l)
  k.box(u,h+2.402,11.783,2.643,.408,.072,teak)
  k.print(u,h+2.402,11.74,2.558,.356,'自习室 · 共享书架',pale,slate)
}

export function furnishStudy(k:RoomKit,no:Hall,level:number,h:number){
  for(const [i,{u,d}] of studyDesks.entries()){
    const seed=i+level*5+no
    if(no===4)smartDesk(k,u,d,seed,h)
    else desk(k,i,h,seed,no===1)
  }
  classroom(k,no,level,h)
  if(no===4)smartCabinet(k,h)
  else bookcase(k,h,level)
  // Cork pinboards are mounted on the solid half of each entrance wall.
  for(const side of [-1,1]){
    if(no===4&&side>0)continue
    const u=side*5.811
    k.box(u,h+1.769,3.912,2.298,1.176,.054,teak)
    k.box(u,h+1.769,3.944,2.207,1.094,.021,'#b89067')
    k.print(u,h+2.116,3.968,1.677,.253,side<0?'课程公告':'自习室 · 请保持安静',pale,ink,PI)
    for(let j=0;j<5;j++){
      const x=u+(j-2)*.387
      k.box(x,h+1.639,3.961,.296,.492,.009,j===level?'#f4d095':ivory)
      k.box(x,h+1.838,3.974,.042,.025,.018,j===level?'#9d352a':jade)
      for(let i=0;i<5;i++)k.box(x,h+1.768-i*.066,3.969,.19+.021*((j+i)%3),i===0?.03:.011,.005,i?metal:ink)
    }
  }
}

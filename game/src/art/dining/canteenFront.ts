import * as T from 'three'
import {Geo,Batch,flatMat,canvasMap,tileTexture,type P3} from '../core/mesh'
import {Front} from '../core/front'
import type {Surfaces} from '../core/surfaces'
import {dinePoint,HALL,DEPTH,canopyPosts,westLights,southDoor,HEIGHT,roofAt,overhang,gableLip} from '../../world/dining/dining'
import {rng} from '../../math'
import {canteenGarden} from './canteenGarden'
import {glassDoors} from './glassDoors'

// Exposed grey brick with a few courses of clay red stretchers. The
// shallow recesses around the steel windows stay visible when zooming.
function greyBrick(){
  const random=rng(226)
  const map=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#928e89';c.fillRect(0,0,512,512)
    for(let i=0;i<28;i++)for(let j=-1;j<8;j++){
      const x=j*64+(i%2)*32,y=i*512/28
      const a=Math.round(134+random()*56)
      c.fillStyle=`rgb(${a-4},${a},${a+5})`;c.fillRect(x+1,y+1,62,16.1)
      c.fillStyle='#1f232d67';c.fillRect(x,y,63,1.36)
      c.fillStyle='#efe5d336';c.fillRect(x+2,y+15,59,1.03)
    }
    for(let i=0;i<31513;i++){
      c.fillStyle=i%2?'#22252538':'#ffffff32';c.fillRect(random()*512,random()*512,random()*5.48,.562+random()*1.62)
    }
  }))
  return flatMat({map,side:T.DoubleSide})
}
const slate='#2f353b',black='#292b30',brick='#8d929b'
const half=DEPTH/2,bay=HALL/14
// A folded panel, mitred at the ridge. The front and soffit share
// the same ends, so there is no staircase silhouette in profile.
function slopePanel(f:Front,g:Geo,x0:number,x1:number,y0:number,y1:number,front:number,back:number,drop:number,color:string){
  const point=(i:number,j:number,k:number):P3=>f.at(i?x1:x0,(i?y1:y0)-j*drop,k?front:back)
  for(const s of [0,1]){
    g.quad(point(0,0,s),point(1,0,s),point(1,1,s),point(0,1,s),color)
    g.quad(point(0,s,0),point(1,s,0),point(1,s,1),point(0,s,1),color)
    g.quad(point(s,0,0),point(s,1,0),point(s,1,1),point(s,0,1),color)
  }
}
function longWall(f:Front,b:Geo,p:Geo,r:Geo,glass:Geo,front:boolean){
  for(let i=0;i<14;i++){
    const l=i*bay,u=l+bay/2
    if(i===13&&front){
      f.box(p,u,4.52,-.188,bay,9.042,.427,'#623930')
      for(let j=0;j<37;j++)f.box(r,l+(j+.5)*bay/37,4.50,.059,.093,8.964,.055,j%3?'#793f30':'#683930')
      for(let j=0;j<5;j++)f.box(r,HALL-.013-j*.099,4.61,.103,.066,9.242,.216,slate)
      continue
    }
    if(i>=5&&i<=7&&front){
      f.box(b,u,4.491,-.184,bay,.937,.514,brick,2.073)
      f.box(p,u,3.761,-.129,bay,.621,.429,slate)
    }else{
      const height=front?3.485:2.565,base=front?.065:.9
      if(!front)f.box(b,u,.46,-.168,bay,.932,.544,brick,2.073)
      f.box(b,l+.465,2.422,-.171,.93,4.839,.567,brick,2.073)
      f.box(p,l+.464,.213,-.121,.964,.461,.739,'#c4c1b6')
      for(const y of [1.671,3.091])f.box(r,l+.46,y,.129,.931,.122,.038,'#9f6555')
      f.box(b,u,4.206,-.182,bay,1.327,.536,brick,2.073)
      const x=u+.476,w=bay-.967
      f.box(glass,x,base+height/2,-.318,w+.081,height,.016,'#93a6b0')
      for(let j=-1;j<=1;j++)f.box(r,x+j*w*.495,1.763,-.263,.091,3.547,.117,slate)
      for(const y of [base,2.678,3.49])f.box(p,x,y,-.289,w+.089,.086,.172,slate)
      for(const sign of [-1,1])f.box(r,x+sign*w*.5,1.842,-.051,.047,3.496,.643,slate)
      if(front)f.box(r,x,1.17,-.289,w,.075,.106,'#816c4b')
    }
    const x=u+.407,w=bay-1.082
    f.box(b,l+.477,6.971,-.159,.961,4.484,.555,brick,2.073)
    f.box(b,u,5.062,-.175,bay,.763,.546,brick,2.073)
    f.box(b,u,8.546,-.171,bay,.981,.561,brick,2.073)
    f.box(glass,x,6.777,-.269,w+.163,2.645,.026,'#98acb7')
    for(const sign of [-1,1]){
      f.box(p,x+w*.496*sign,6.769,-.013,.106,2.756,.647,slate)
      f.box(p,x+w*.497*sign,6.774,.315,.139,2.813,.071,'#5a6265')
      f.box(p,x,6.765+1.337*sign,-.006,w+.224,.112,.728,slate)
      f.box(r,x+sign*w*.353,6.769,-.231,.056,2.595,.074,'#383839')
    }
    f.box(p,x,6.769,-.251,.085,2.663,.093,black)
    f.box(r,x,7.514,-.247,w,.067,.083,black)
    f.box(r,l+.455,6.897,.127,.97,.123,.039,'#935a48')
    f.box(r,u,4.693,.096,bay,.092,.083,'#b87159')
  }
  for(const u of [.12,HALL-.126])f.box(p,u,4.688,.043,.319,9.381,.566,slate)
  f.box(p,HALL/2,8.966,.319,HALL+.536,.549,.915,slate)
  f.box(p,HALL/2,9.246,.371,HALL+.68,.083,.964,'#687178')
}
function porch(root:T.Group,f:Front,b:Geo,p:Geo,r:Geo,glass:Geo,lit:Geo){
  const left=southDoor[0],right=southDoor[1]
  // One deep canopy over the main pair of entrances, followed by
  // shallow individual sheds at each window on the east wing.
  f.box(p,25.311,4.062,1.816,12.182,.321,3.906,slate)
  f.box(p,25.311,4.222,3.716,12.213,.079,.17,'#646869')
  for(let i=0;i<69;i++)f.box(r,19.341+i*.174,3.872,1.837,.069,.082,3.713,black)
  for(let i=0;i<11;i++)f.box(lit,19.901+i*1.082,3.817,1.967,.067,.028,2.136,'#ffecd5')
  for(const x of canopyPosts){
    f.box(b,x,1.937,-.087,.632,3.871,.603,brick,2.074)
    f.box(p,x,1.972,3.252,.291,3.911,.312,black)
    f.box(p,x,.193,3.253,.373,.386,.379,'#b9bab4')
    for(const k of [-1.5,-.5,.5,1.5])for(const side of [-1,1]){
      f.box(r,x+k*.084,2.112,3.252+side*.169,.043,3.491,.061,'#454b50')
      f.box(r,x+side*.157,2.112,3.252+k*.077,.049,3.491,.042,'#484c51')
    }
    f.box(p,x,.356,.084,.681,.711,.702,'#aaa99f')
    f.box(r,x,.729,.092,.679,.033,.705,'#8f918e')
    for(const y of [1.671,3.091])f.box(r,x,y,.221,.636,.122,.029,'#985b4e')
  }
  const post=canopyPosts[1]
  f.box(p,post,2.566,3.503,.574,.682,.14,'#252526')
  f.panel(root,post,2.565,3.589,.521,.394,'M Sweet',{sub:'麦思威',font:'Georgia, serif',color:'#fff5d7',width:256,emissive:.482})
  for(const side of [-1,1]){
    f.box(r,post+side*.089,2.566,3.419,.027,.611,.181,black)
    const x=25.332+side*4.219
    f.box(p,x,.057,3.967,3.964,.088,.279,'#a4a6a3')
    f.box(r,x,.074,3.791,3.965,.069,.143,'#8c8e8e')
    f.box(r,x,.105,3.718,3.965,.016,.115,'#ededdf')
  }
  f.box(p,25.338,3.171,.011,11.712,.142,.191,slate)
  for(const [x,w] of [[21.272,3.266],[29.424,3.276]]){
    f.box(glass,x,1.559,-.017,w+.103,3.096,.021,'#8fa8b6')
    for(const k of [-1,0,1])f.box(r,x+k*w*.5,1.594,.029,.094,3.279,.153,slate)
    for(const y of [.187,1.111])f.box(r,x,y,.043,w,.078,.093,'#62543f')
  }
  for(const x of [left,right]){
    f.box(p,x,1.571,.233,.091,3.176,.201,slate)
    f.box(glass,x,1.56,.935,.024,3.114,1.551,'#aac6d0')
    f.box(p,x,1.583,1.749,.097,3.151,.074,slate)
    for(const y of [.123,1.131,3.115])f.box(r,x,y,.916,.063,.053,1.675,slate)
    f.box(r,x,1.175,1.589,.096,.712,.067,'#a49173')
  }
  f.box(p,25.336,3.497,.038,4.531,.582,.121,'#352f27')
  f.panel(root,25.336,3.502,.119,2.771,.552,'麦 思 威 餐 厅',{color:'#fff8e3',emissive:.711})
  f.panel(root,21.318,3.516,.117,1.967,.483,'生活空间',{color:'#ffe4bf',emissive:.47,width:384})
  f.box(p,25.332,.017,1.856,12.403,.146,4.071,'#c5c4bf')
  for(let j=0;j<6;j++)f.box(r,20.187+j*2.056,.094,1.926,.014,.009,3.844,'#94948e')
  for(let j=0;j<4;j++)f.box(r,25.332,.094,.411+j*.991,12.374,.008,.013,'#86867f')
  for(const x of [23.348,27.334]){
    for(let k=0;k<3;k++)f.box(r,x+k*.029,.097,2.126,.014,.011,3.394,'#999999')
  }
  for(let i=8;i<=12;i++){
    const u=i*bay+bay*.607
    f.box(p,u,4.032,1.317,bay-.62,.184,2.866,slate)
    for(const x of [u-1.547,u+1.547]){
      f.box(r,x,3.947,1.315,.083,.212,2.879,black)
      f.line(r,[x,4.529,0],[x,4.124,2.306],.025,slate,5)
    }
    for(let j=-3;j<=3;j++)f.box(r,u+j*.398,3.93,1.332,.048,.052,2.718,black)
    f.box(lit,u,3.886,1.672,1.27,.029,.088,'#ffefce')
  }
  f.box(p,41.031,.009,1.37,19.362,.142,3.029,'#9c8774')
  for(let j=0;j<12;j++)f.box(r,41.022,.082,.118+.243*j,19.347,.011,.019,'#5e514a')
  f.panel(root,HALL-2.144,7.277,.139,3.071,1.131,'M Sweet',{font:'Georgia, serif',sub:'麦 思 威',color:'#252222',width:512})
}

function west(f:Front,b:Geo,p:Geo,r:Geo,glass:Geo,lit:Geo){
  const steel='#985d48',edge='#734a40'
  const on=(x:number,y:number,z:number)=>f.at(half+x,y,z)
  const roof=(x:number)=>9.917-Math.abs(x)*.578
  for(const sign of [-1,1]){
    const width=half-2.345
    f.box(b,half+sign*(2.345+width/2),4.495,-.155,width,9.01,.451,'#f0ede9',2.059)
    for(const y of [1.773,3.263,4.777,6.34,7.81]){
      const start=y<7.1?2.956:2.674
      f.box(r,half+sign*(start+half)*.5,y,.079,half-start,.082,.023,'#a9745f')
    }
    f.box(p,half+sign*2.814,4.066,.252,.917,8.126,.967,steel)
    f.box(r,half+sign*2.326,4.016,.271,.079,7.994,.931,edge)
    f.box(p,half+sign*2.844,.207,.246,.982,.403,.993,'#b9b8ad')
    for(let i=1;i<5;i++)f.box(r,half+sign*2.822,i*1.589,.738,.894,.019,.012,edge)
    slopePanel(f,p,half,half+sign*3.327,roof(0),roof(3.327),.756,-.285,1.014,steel)
    slopePanel(f,r,half,half+sign*2.403,roof(0)-.934,roof(2.403)-.934,.797,-.348,.079,edge)
    for(const a of [0,1.112,2.224]){
      slopePanel(f,r,half+sign*a,half+sign*(a+.019),roof(a),roof(a+.019),.777,.742,.988,edge)
    }
    for(const u of westLights){
      const x=half+sign*(2.923+u*.077)
      f.box(p,x,.368,u,.567,.616,.574,'#bbb9b4')
      f.box(p,x,.669,u,.651,.106,.657,'#696660')
      f.box(lit,x,.974,u,.432,.531,.437,'#fff1ba')
      for(const y of [.744,1.251])f.box(r,x,y,u,.532,.062,.536,black)
      for(const k of [-1,0,1])for(const j of [-1,1]){
        f.box(r,x+k*.219,.972,u+.233*j,.033,.523,.038,black)
        f.box(r,x+.237*j,.972,u+.218*k,.029,.526,.039,black)
      }
      for(let j=0;j<=5;j++)f.box(r,x,.832+j*.054,u,.471,.014,.467,'#646043')
      f.box(r,x,1.31,u,.45,.061,.458,'#333532')
    }
    for(const a of [1.263,3.735]){
      const x=half+sign*a
      const [u,y,v]=f.at(x,.139,6.654)
      r.ellipsoid(u,y+.254,v,.217,.218,.217,'#c5c5bd',12,7)
      r.pole(u,.057,v,.243,.227,.085,'#949693',12)
      r.pole(u,.14,v,.191,.119,.097,'#babcbb',12)
    }
    for(let i=0;i<6;i++)f.box(r,half+sign*(2.421+i*.044),.079,1.111+i*1.059,.113,.029,1.061,'#858486')
    f.box(glass,half+sign*1.703,1.526,.012,1.141,2.967,.037,'#73888b')
    f.box(p,half+sign*1.151,1.541,.074,.085,3.086,.112,slate)
    f.box(p,half+sign*1.733,.199,.083,1.134,.218,.162,slate)
    for(const i of [1,2])f.box(p,half+sign*i*1.138,5.338,.073,.074,4.751,.116,slate)
    f.box(glass,half+sign*1.135,5.252,-.003,2.341,4.557,.042,'#a8bdc3')
    glass.tri(on(0,7.497,.004),on(0,9.117,.004),on(2.425*sign,7.497,.004),'#afc5ca')
    for(let i=0;i<7;i++){
      const x=half+sign*(2.963+i*.256)
      f.box(r,x,.101,1.304,.14,.213,.113,'#595752')
    }
  }
  for(const y of [2.953,3.792,4.576,6.841,7.517])f.box(p,half,y,.084,4.679,.085,.142,slate)
  f.box(p,half,5.93,.074,.067,5.893,.113,slate)
  for(let i=0;i<14;i++)f.box(p,half,.01,.231+i*.494,6.521+i*.152,.134,.502,'#d9d8d2')
  for(let j=1;j<6;j++)f.box(r,half,.077,1.1*j,4.84,.019,.049,'#858486')
  // Recessed fanlight and the two small vents alongside the steel frame.
  for(const sign of [-1,1]){
    const x=half+sign*2.113
    f.box(p,x,9.032,.085,.678,.561,.093,'#9b9996')
    f.box(r,x,9.031,.149,.542,.448,.058,'#515459')
    for(let j=0;j<5;j++)f.box(r,x,8.884+j*.078,.193,.511,.031,.031,'#777978')
  }
  const point=(i:number,radius:number):P3=>[half+Math.cos(i*Math.PI/16)*radius,9.961+Math.sin(i*Math.PI/16)*radius,.135]
  for(let i=0;i<16;i++){
    p.tri(f.at(half,9.961,.121),f.at(...point(i,.539)),f.at(...point(i+1,.539)),'#353b3d')
    f.line(r,point(i,.559),point(i+1,.559),.049,'#a09e9b',5)
  }
  for(let i=0;i<8;i++){
    const h=.04+i*.064
    f.box(r,half,9.961+h,.173,2*Math.sqrt(.536**2-h*h),.022,.055,'#6e7373')
  }
}

export function canteenFront(root:T.Group,s:Surfaces,front:Front){
  const shells=new Batch(),small=new Batch()
  const b=shells.get(greyBrick()),p=shells.get(s.trim),r=small.get(s.trim),lit=small.get(s.lit)
  const window=flatMat({transparent:true,side:T.DoubleSide,opacity:.249,depthWrite:false})
  window.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 incident=normalize(vViewPosition);
      vec3 reflectDir=(vec4(reflect(-incident,normal),0.)*viewMatrix).xyz;
      float height=smoothstep(-.141,.233,reflectDir.y-.057*sin(reflectDir.x*12.));
      outgoingLight*=.336;
      outgoingLight+=mix(vec3(.014,.023,.028),vec3(.204,.286,.375),height);
      diffuseColor.a+=.489*pow(max(0.,1.-abs(dot(incident,normal))),2.);
      #include <opaque_fragment>`)
  }
  const glass=shells.get(window)
  const back=new Front(dinePoint(HALL,DEPTH),dinePoint(0,DEPTH))
  const left=new Front(dinePoint(0,DEPTH),dinePoint(0,0)),right=new Front(dinePoint(HALL,0),dinePoint(HALL,DEPTH))
  longWall(front,b,p,r,glass,true);longWall(back,b,p,r,glass,false)
  porch(root,front,b,p,r,glass,lit)
  west(left,b,p,r,glass,lit)
  right.box(b,half,4.496,-.17,DEPTH,9.027,.496,'#e1e5e5',2.06)
  for(let i=0;i<5;i++)right.box(r,half,1.802+i*1.531,.097,DEPTH,.096,.024,'#ad7c6b')
  for(const sign of [-1,1]){
    const x=half+sign*2.192
    right.box(p,x,5.195,.161,.473,10.381,.535,'#787e82')
    for(let j=0;j<2;j++){
      const a=half+sign*(1.004+j*3.611)
      right.box(p,a,6.04,.142,1.04,1.772,.183,'#425057')
      right.box(r,a,6.04,.239,.056,1.757,.047,'#b9bdbc')
      right.box(r,a,6.212,.238,1.036,.06,.045,'#b9bdbc')
    }
    right.box(p,half+sign*.933,1.69,.105,1.811,3.297,.203,'#4e5c60')
    right.box(r,half+sign*.961,1.649,.215,1.645,2.984,.054,'#74888c')
    right.box(r,half+sign*.28,1.441,.317,.043,.711,.069,slate)
    right.box(p,half,3.395,.443,6.54,.179,.951,'#666970')
  }
  for(const face of [left,right])for(const sign of [-1,1]){
    const end=half+sign*(half+overhang),eave=roofAt(end)
    const westEnd=face===left
    // Cut the masonry around the tall west opening. Use wall coordinates
    // for the brick courses, including the two halves of the gable.
    const patch=(a:number,bottomA:number,z:number,bottomB:number)=>{
      const i=b.pos.length/3
      for(const [x,h] of [[a,bottomA],[z,bottomB],[z,roofAt(z)],[a,roofAt(a)]]){
        b.vert(face.at(x,h,.051),[face.nx,0,face.nz],westEnd?'#f0ede9':'#e1e5e5',x/2.06,h/2.06)
      }
      b.idx.push(i,i+1,i+2,i,i+2,i+3)
    }
    const outer=half+sign*half
    if(westEnd){
      const x=half+sign*2.345
      patch(Math.min(x,outer),8.94,Math.max(x,outer),8.94)
      if(sign===1)patch(half,9.388,x,8.032)
      else patch(x,8.032,half,9.388)
    }else patch(Math.min(half,outer),8.94,Math.max(half,outer),8.94)
    slopePanel(face,p,half,end,HEIGHT+.055,eave+.055,gableLip+.027,-.188,.751,'#707880')
    slopePanel(face,r,half,end,HEIGHT-.608,eave-.608,gableLip+.055,-.214,.104,'#34383b')
    for(let j=0;j<10;j++){
      const u=half+(end-half)*j/10,v=u+sign*.024
      slopePanel(face,r,u,v,roofAt(u)+.057,roofAt(v)+.057,gableLip+.042,gableLip,.68,'#3d444d')
    }
  }
  const roofing=shells.get(flatMat({side:T.DoubleSide}))
  for(const side of [-1,1]){
    const at=(u:number,y:number,d:number)=>front.at(u,y,-d),d=half+side*(half+overhang)
    roofing.quad(at(-gableLip,HEIGHT,half),at(HALL+gableLip,HEIGHT,half),at(HALL+gableLip,roofAt(d),d),at(-gableLip,roofAt(d),d),'#635c54')
    for(let j=0;j<98;j++){
      const u=-.328+j*.57
      front.line(r,[u,HEIGHT+.034,-half],[u,roofAt(d)+.027,-d],.049,'#433c39',5)
    }
  }
  front.box(p,HALL/2,HEIGHT+.012,-half,HALL+gableLip*2,.192,.315,slate)
  const details=new T.Group()
  canteenGarden(s,small)
  const entry=new T.Group()
  entry.position.set(...left.at(half,0,.068))
  entry.rotation.y=left.yaw
  const swing=glassDoors(entry,s.metal,window,true)
  details.add(entry)
  shells.finish(root);small.finish(details,true,true)
  root.add(details)
  return {details,swing}
}

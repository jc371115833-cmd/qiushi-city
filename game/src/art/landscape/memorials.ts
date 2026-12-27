import * as T from 'three'
import {Geo,tint,type P3} from '../core/mesh'
import {cos,sin,TAU,clamp} from '../../math'
import {sites,bronzeBase,bronzeCourt} from '../../world/survey'

// Architectural statuary, part of the static street mesh. Local measurements
// refer to the plinth top. The main monument has a 18.95 m overall envelope.
export function memorials(masonry:Geo,root:T.Group){
  const bronze=new Geo()
  for(const stone of [true,false]){
    const g=stone?masonry:bronze
    const {x,z}=stone?sites.monument:sites.zhu
    const floor=stone?8.94:bronzeBase,scale=stone?5.005:bronzeCourt.height/1.805
    const base=stone?'#cfa18d':'#6b6253',light=stone?'#dbb098':'#968461'
    const dark=stone?'#ab7764':'#393a2e',seam=stone?'#bb8975':'#564938'
    const m=(u:number,h:number,v:number):P3=>[x+u*scale,floor+scale*h,z+v*scale]
    const rod=(a:P3,b:P3,r:number,q:number,c=base,n=10)=>g.rod(m(...a),m(...b),r*scale,q*scale,c,n)
    const oval=(a:P3,u:number,h:number,v:number,c=base)=>g.ellipsoid(...m(...a),scale*u,scale*h,scale*v,c,14,9)
    const face=(a:P3,b:P3,c:P3,d:P3,color:string)=>g.quad(m(...a),m(...b),m(...c),m(...d),color)
    function relief(p:P3[],size:number,c:string){
      for(let j=1;j<p.length;j++)rod(p[j-1],p[j],size,size,c,6)
    }
    for(const side of [-1,1]){
      const u=side*(stone?.118:.102),d=side===1?-.039:.062
      rod([u,.055,d],[u,.5,d*.4],.086,.115,seam)
      rod([u,.46,d*.4],[u*.74,.903,0],.108,.124,base)
      oval([u,.048,d+.068],.094,.066,.158,seam)
      oval([u,.016,d+.072],.096,.021,.165,dark)
      rod([u,.113,d+.089],[u,.382,d*.73+.096],.008,.019,base,6)
    }
    // Hand-authored sections, with deep irregular channels at the lower edge.
    const section=stone?[
      [.223,.302,.211,-.046,-.064,.033],[.246,.311,.218,-.046,-.064,.036],
      [.374,.301,.212,-.041,-.045,.032],[.57,.284,.191,-.029,-.02,.028],
      [.808,.257,.167,-.012,0,.019],[.981,.217,.146,.008,.014,.007],
      [1.038,.216,.143,.012,.016,.006],[1.154,.217,.155,.01,.017,.004],
      [1.306,.253,.167,.002,.016,.003],[1.417,.266,.14,-.012,.018,.008],
      [1.487,.173,.119,-.013,.016,.003],[1.515,.103,.109,-.01,.014,.002]
    ]:[
      [.654,.26,.153,0,-.041,.017],[.68,.27,.161,0,-.041,.018],
      [.812,.245,.146,0,-.016,.01],[1,.206,.135,0,0,.006],
      [1.165,.21,.148,0,.015,.004],[1.35,.247,.151,0,.034,.005],
      [1.437,.23,.136,0,.042,.004],[1.499,.11,.106,0,.065,.001]
    ]
    const sample=(v:number[],a:number):P3=>{
      const [h,w,d,c,f,k]=v
      const b=a+.37*h,flute=.42*sin(6*b-.4)+.66*sin(11*b+.5)+.22*sin(18*b-.74)
      const off=flute*k,uneven=clamp((.55-h)*3.2)
      return [c+(w+off)*sin(a),h+uneven*(.028*cos(a*2.37)+.047*cos(a)),f+(d+off)*cos(a)]
    }
    const n=56
    for(let j=1;j<section.length;j++)for(let i=0;i<n;i++){
      const a=TAU*i/n,b=TAU*(i+1)/n,s=section[j-1],t=section[j]
      const p=sample(s,a),q=sample(s,b),v=sample(t,b),w=sample(t,a)
      g.quad(m(...p),m(...q),m(...v),m(...w),tint(base,(j===1?.78:.95)+.055*sin(11*a)))
      if(j===1)g.tri(m(...q),m(...p),m(0,s[0],0),dark)
    }
    if(stone){
      relief([[.05,.245,.155],[.097,.621,.169],[.108,.9,.149],[.096,1.051,.151]],.012,light)
      relief([[.038,.245,.155],[.085,.621,.168],[.096,.9,.152],[.083,1.051,.153]],.006,dark)
      for(let j=0;j<6;j++){
        const a=j*TAU/6,b=(j+1)*TAU/6
        rod([.216*sin(a),1.061,.014+.145*cos(a)],[.216*sin(b),1.061,.014+.145*cos(b)],.019,.019,seam)
      }
      oval([.056,1.055,.161],.051,.022,.014,light)
      for(const i of [-1,1]){
        const k=i*.163
        relief([[k-.047,.954,.15],[k,.947,.141],[k+.046,.948,.123]],.009,dark)
        relief([[k-.047,.966,.15],[k,.959,.147],[k+.046,.961,.127]],.014,light)
      }
      face([-.151,1.482,.099],[-.003,1.382,.179],[.019,1.269,.192],[-.128,1.389,.153],light)
      face([.01,1.342,.187],[.134,1.474,.121],[.126,1.404,.16],[.013,1.269,.191],light)
      for(let j=0;j<4;j++)oval([.025,1.297-j*.062,.181-.004*j],.012,.012,.01,seam)
    }else{
      face([-.122,1.478,.134],[.105,1.475,.128],[.021,1.073,.179],[-.032,1.159,.19],light)
      face([-.147,1.45,.128],[-.094,1.468,.156],[.036,1.059,.18],[-.131,1.299,.181],dark)
      face([.127,1.442,.153],[.138,1.305,.173],[.023,1.086,.189],[.065,1.432,.193],seam)
      relief([[0,1.452,.19],[.026,1.137,.192],[.006,1.061,.19]],.019,dark)
      // Raised lapel and pocket seams, cast into the front surface.
      const panel=(a:P3,b:P3,c:P3,d:P3,paint:string)=>{
        face(a,b,c,d,paint);face(a,d,c,b,paint)
      }
      panel([-.116,1.482,.162],[.107,1.484,.162],[.017,1.095,.218],[-.016,1.093,.217],light)
      panel([-.018,1.48,.202],[.024,1.473,.202],[.036,1.153,.211],[-.005,1.146,.211],dark)
      for(const i of [-1,1]){
        panel([i*.116,1.485,.163],[i*.202,1.375,.141],[i*.035,1.089,.208],[0,1.124,.224],base)
        relief([[i*.122,1.482,.171],[i*.184,1.375,.16],[i*.109,1.368,.209],[i*.151,1.333,.195],[.005,1.072,.228]],.008,light)
        relief([[i*.071,1.488,.187],[i*.101,1.404,.207],[0,1.176,.216]],.006,seam)
        relief([[i*.193,.991,.127],[i*.216,.847,.108],[i*.235,.707,.119]],.012,light)
        relief([[i*.02,.773,.184],[i*.055,.708,.181],[i*.116,.663,.157],[i*.225,.68,.097]],.011,base)
        relief([[i*.075,.642,.149],[i*.116,.415,.116],[i*.098,.134,.101]],.009,light)
      }
      panel([-.213,1.015,.135],[-.095,1.022,.172],[-.089,.967,.176],[-.213,.956,.14],light)
      relief([[.014,1.064,.214],[.023,.931,.185],[.009,.834,.173]],.009,dark)
      for(let j=0;j<3;j++)oval([.016,1.062-.087*j,.221-.015*j],.017,.018,.014,light)
    }
    // Simple carved silhouette with a high collar. No rig or movable parts.
    rod([0,1.425,.042],[0,1.57,.063],.102,.082,seam)
    rod([0,1.462,.044],[0,1.521,.052],.112,.114,base)
    oval([0,1.645,.074],.115,.151,.127)
    oval([.002,1.598,.116],.099,.086,.089)
    oval([.004,1.65,.194],.021,.034,.026)
    oval([0,1.7,.04],.127,.105,.135,seam)
    for(const i of [-1,1])oval([i*.112,1.633,.075],.021,.043,.021,seam)
    if(stone){
      oval([-.191,1.395,.076],.125,.108,.149)
      rod([-.21,1.39,.064],[-.286,1.441,.374],.119,.103)
      oval([-.283,1.442,.367],.102,.116,.121)
      rod([-.28,1.444,.363],[-.238,1.777,.512],.104,.081)
      rod([-.243,1.736,.497],[-.234,1.782,.518],.088,.093,light)
      rod([-.234,1.777,.517],[-.221,1.862,.529],.058,.048,seam)
      oval([-.216,1.88,.535],.051,.094,.041)
      for(let j=0;j<4;j++){
        const a=-.25+j*.022
        rod([a,1.914,.541],[a+.013,1.99-.013*Math.abs(j-1),.569],.014,.011,base,7)
        oval([a+.013,1.99-.013*Math.abs(j-1),.569],.011,.01,.011)
      }
      rod([-.184,1.853,.539],[-.141,1.931,.556],.023,.016,base,7)
      rod([.197,1.392,.012],[.273,1.111,.028],.103,.081)
      oval([.21,1.369,.008],.099,.085,.109)
      rod([.27,1.123,.026],[.287,.871,.063],.084,.073)
      rod([.287,.906,.057],[.287,.862,.061],.077,.078,light)
      oval([.283,.802,.073],.055,.086,.065,seam)
    }else{
      rod([.2,1.39,.031],[.292,1.118,.061],.101,.079)
      rod([.292,1.115,.06],[.08,1.137,.218],.085,.064)
      oval([.065,1.137,.225],.079,.044,.049)
      rod([-.198,1.399,.03],[-.264,1.049,.052],.098,.079)
      rod([-.264,1.065,.052],[-.306,.918,.174],.08,.054)
      oval([-.301,.865,.194],.049,.077,.05)
      rod([-.318,.876,.208],[-.356,.003,.201],.019,.012,dark)
      // A folded overcoat falls from the forearm beside the plinth.
      for(let i=0;i<5;i++){
        const u=.193+i*.036
        const d=.17+.033*cos(i*2.905)
        rod([u,1.183,d],[u+.026,.847,d-.044],.06,.042,i%2?seam:base)
        rod([u+.026,.863,d-.044],[u+.054,.614+i*.039,d-.09],.041,.043,i%2?base:light)
      }
      relief([[.149,1.165,.213],[.22,1.195,.242],[.317,1.183,.157],[.382,1.081,.127]],.026,light)
      for(let i=0;i<4;i++)relief([[.073,1.15-i*.013,.263],[.026,1.15-i*.014,.252]],.009,light)
      rod([-.358,.886,.211],[-.278,.885,.204],.024,.024,light)
    }
  }
  // Keep the small cast-brass piece separate from the pink stone finish.
  const finish=new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x685940})
  const lamp={value:0}
  finish.onBeforeCompile=sh=>{
    sh.uniforms.uFootLight=lamp
    sh.vertexShader='varying vec3 vMetal;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vMetal=position;')
    sh.fragmentShader='varying vec3 vMetal;uniform float uFootLight;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 p=vMetal-vec3(${sites.zhu.x.toFixed(4)},${bronzeBase.toFixed(4)},${sites.zhu.z.toFixed(4)});
      float grain=sin(dot(p,vec3(181.,79.,222.)))*sin(dot(p,vec3(397.,-216.,162.)));
      float tonePatina=sin(p.x*28.+p.z*42.)*cos(p.y*22.);
      vec3 copper=mix(vec3(.79,.91,.91),vec3(1.15,1.,.89),.5+.36*tonePatina+.14*grain);
      float rim=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
      outgoingLight=outgoingLight*copper*(1.1+.16*grain)+vec3(.074,.078,.065)*rim;
      vec3 lit=normalize(vec3(0.,.06,1.22)-p);
      float foot=max(0.,dot(lit,n));
      float fill=.2+.55*max(0.,n.z)+.21*rim;
      outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.66)*(.108+uFootLight*(foot*1.444+fill*.82));
      #include <opaque_fragment>
    `)
  }
  root.add(bronze.mesh(finish))
  return (night:number)=>{lamp.value=night}
}

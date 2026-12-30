import * as T from 'three'
import {ArmorGeometry,type P3} from './armorGeometry'

const {smoothstep}=T.MathUtils
const carbon=0x131e2c,steel=0x596172,silver=0xcbd7e0,red=0xdb1725,gold=0xffc364,light=0x59eaff

// Millimetres from the garment surface, +Z towards the tapping hand.
function trigger(){
  const die=new ArmorGeometry()
  const at=(r:number,a:number,z:number):P3=>[r*Math.cos(a),r*Math.sin(a),z]
  // Turn a shallow bezel with a recessed lens and three interrupted locks.
  let radius=46,depth=-8
  for(const [r,z,paint,gap] of [
    [46,3,carbon,0],[43,6,steel,0],[41,6,silver,0],[37,10,red,2],
    [32,11,red,2],[31,10,gold,0],[30,8,carbon,0],[25,8,steel,0],
    [24,11,gold,0],[21,11,gold,0],[20,10,carbon,0],[18,10,light,0],
    [17,10,carbon,0],[15,9,silver,0],
  ]){
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30,b=(i+1)*Math.PI/30
      die.quad(at(radius,a,depth),at(radius,b,depth),at(r,b,z),at(r,a,z),i%20<gap?carbon:paint)
    }
    radius=r
    depth=z
  }
  for(let i=0;i<30;i++){
    const a=(2*i+1)*Math.PI/30
    die.quad(at(29,a-.056,8.3),at(29,a+.056,8.3),at(26,a+.077,8.3),at(26,a-.077,8.3),i%5?carbon:light)
    if(i%10===0)die.rod(at(36,a,9),at(36,a,11),2.3,1.8,silver,6)
  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24
    die.quad(at(15,a,9),at(15,b,9),at(11,b,10),at(11,a,10),light)
    die.tri(at(11,a,10),at(11,b,10),[0,0,10.4],light)
  }
  return die
}

function cell(){
  const die=new ArmorGeometry()
  const point=(i:number,r:number,z:number):P3=>[r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3),z]
  for(let i=0;i<6;i++){
    const a=point(i,.82,2),b=point(i+1,.82,2)
    die.quad(point(i,1,-4),point(i+1,1,-4),point(i+1,1,0),point(i,1,0),carbon)
    die.quad(point(i,1,0),point(i+1,1,0),b,a,i===1?gold:steel)
    die.tri(a,b,[0,0,2.6],red)
  }
  return die
}

// Deterministic small fronts spread over the breast before the main suit
// reaches it. Cells unfold in place and are swallowed by the breastplate.
function lattice(){
  const cells=[]
  for(let i=-11;i<=11;i++){
    for(let j=-9;j<=9;j++){
      const x=15*i,y=Math.sqrt(3)*10*(j+.5*(i&1))
      const distance=Math.hypot(x,1.17*y)
      if(Math.hypot(x,y)<46||distance>166)continue
      const seed=((i+11)*.618+(j+9)*.346)%1
      cells.push({x,y,start:.14+(distance-46)*.0008+.021*seed})
    }
  }
  return cells
}
const cells=lattice()

export class ArmorAssembly{
  readonly root=new T.Group()
  private readonly frost={value:0}
  private readonly power={value:0}
  private readonly metal=new T.MeshStandardMaterial({
    vertexColors:true,metalness:.44,roughness:.28,side:T.DoubleSide,
  })
  private readonly bezel=trigger().mesh(this.metal)
  private readonly tiles=new T.InstancedMesh(cell().mesh(this.metal).geometry,this.metal,cells.length)
  private readonly tile=new T.Object3D()
  private readonly pulse=new T.Mesh(new T.PlaneGeometry(188,188),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{power:this.power},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float power;
      varying vec2 p;
      void main(){
        float r=length(p);
        float halo=.42*exp(-6.*r*r)+.53*exp(-57.*r*r);
        gl_FragColor=vec4(.32,.85,1.,halo*power);
        #include <colorspace_fragment>
      }`,
  }))

  constructor(){
    this.root.name='Lingxiao assembly'
    this.root.visible=false
    this.root.scale.setScalar(.001)
    this.setCore(0,1.32,.15)
    this.metal.onBeforeCompile=shader=>{
      shader.uniforms.whiteFinish=this.frost
      shader.uniforms.charge=this.power
      shader.fragmentShader='uniform float whiteFinish,charge;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`
        #include <color_fragment>
        if(vColor.r-vColor.b>.2){
          vec3 ice=vColor.g<.2 ? vec3(.66,.78,.91) : vec3(.37,.53,.69);
          diffuseColor.rgb=mix(diffuseColor.rgb,ice,whiteFinish);
        }`).replace(
        '#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(vColor.b>.99 && vColor.r<.2)
          totalEmissiveRadiance+=vec3(.052,.59,1.1)*(.32+charge*1.62);`)
    }
    this.bezel.castShadow=this.bezel.receiveShadow=false
    this.tiles.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.tiles.frustumCulled=false
    this.pulse.position.z=12
    this.root.add(this.bezel,this.tiles,this.pulse)
  }

  setFinish(white:boolean){
    this.frost.value=white?1:0
  }

  setCore(x:number,y:number,z:number){
    this.root.position.set(x,y,z)
  }

  update(fit:number){
    this.root.visible=fit>0&&fit<1
    const sink=smoothstep(fit,.28,.36)
    this.pulse.visible=this.bezel.visible=this.root.visible&&fit<.36
    this.tiles.visible=fit>.14&&fit<.36
    if(!this.bezel.visible)return
    this.power.value=smoothstep(fit,.125,.145)*(1-.68*smoothstep(fit,.152,.21))*(1-sink)
    this.bezel.rotation.z=.64*smoothstep(fit,.125,.2)
    this.bezel.scale.setScalar(1-sink)
    if(!this.tiles.visible)return
    let count=0
    for(const {x,y,start} of cells){
      const t=fit-start
      const size=smoothstep(t,0,.022)*(1-smoothstep(t,.015,.051))*(1-sink)
      if(size<=0)continue
      const tile=this.tile
      // A tangent to the curved chest keeps neighbouring facets flush.
      tile.position.set(x,y,5-.00225*x*x-.0011*y*y)
      tile.rotation.set(-.0022*y,.0045*x,0)
      tile.scale.set(9.8*size,9.8*size,size)
      tile.updateMatrix()
      this.tiles.setMatrixAt(count++,tile.matrix)
    }
    this.tiles.count=count
    this.tiles.instanceMatrix.needsUpdate=true
  }

  dispose(){
    this.root.removeFromParent()
    this.tiles.dispose()
    this.tiles.geometry.dispose()
    this.bezel.geometry.dispose()
    this.metal.dispose()
    this.pulse.geometry.dispose()
    this.pulse.material.dispose()
  }
}

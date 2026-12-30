// node tools/read-open-students.mjs <OpenCharacters/light>
// The two LOD0 meshes are authored in metres, Y up, in the rig's bind space.
// Read just the GLB data. No image decoding, animation or scene export.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {Matrix4,Vector3} from 'three'

function readGLB(file){
  const bytes=readFileSync(file)
  assert.equal(bytes.toString('ascii',0,4),'glTF')
  assert.equal(bytes.readUInt32LE(4),2)
  assert.equal(bytes.readUInt32LE(8),bytes.length)
  assert.equal(bytes.toString('ascii',16,20),'JSON')
  const end=20+bytes.readUInt32LE(12)
  const json=JSON.parse(bytes.toString('utf8',20,end))
  assert.equal(bytes.toString('ascii',end+4,end+8),'BIN\0')
  const bin=bytes.subarray(end+8,end+8+bytes.readUInt32LE(end))
  function accessor(index,type){
    const a=json.accessors[index],view=json.bufferViews[a.bufferView]
    assert.ok(a.type===type&&a.componentType===5126&&!a.sparse&&view.buffer===0)
    const length=type==='MAT4'?16:3
    const offset=(view.byteOffset??0)+(a.byteOffset??0)
    const stride=view.byteStride??4*length
    assert.ok(offset+stride*(a.count-1)+4*length<=bin.length)
    return {count:a.count,at:(row,col)=>bin.readFloatLE(offset+row*stride+4*col)}
  }
  return {json,accessor}
}

function measure(dir,id){
  const {json,accessor}=readGLB(join(dir,id,id+'_lod0.glb'))
  const [skin]=json.skins
  const inverse=accessor(skin.inverseBindMatrices,'MAT4')
  assert.equal(inverse.count,skin.joints.length)
  const joints=new Map()
  for(const [row,index] of skin.joints.entries()){
    const matrix=new Matrix4().fromArray(Array.from({length:16},(_,col)=>inverse.at(row,col)))
    assert.ok(matrix.determinant()!==0)
    joints.set(json.nodes[index].name,new Vector3().setFromMatrixPosition(matrix.invert()))
  }
  const joint=(name,side)=>joints.get(name+'_'+side)
  const center=name=>joint(name,'l').clone().lerp(joint(name,'r'),.5)
  const length=(a,b)=>['l','r'].reduce((sum,side)=>sum+joint(a,side).distanceTo(joint(b,side)),0)/2
  const eye=center('eye')
  let sole=Infinity,crown=-Infinity,chin=Infinity
  for(const mesh of json.meshes)for(const part of mesh.primitives){
    const p=accessor(part.attributes.POSITION,'VEC3')
    for(let i=0;i<p.count;i++){
      const y=p.at(i,1)
      sole=Math.min(sole,y)
      crown=Math.max(crown,y)
      // Limit the chin sample to the front of the midline below the eyes.
      // This excludes the neck, clothing, loose hair and back of the jaw.
      if(mesh.name==='Body'&&Math.abs(p.at(i,0))<.011&&p.at(i,2)>eye.z-.020&&y>eye.y-.160&&y<eye.y)
        chin=Math.min(chin,y)
    }
  }
  const height=name=>center(name).y-sole
  const result={
    height:crown-sole,chin:chin-sole,eye:eye.y-sole,shoulder:height('upperarm'),
    width:joint('upperarm','l').distanceTo(joint('upperarm','r')),
    hip:height('thigh'),knee:height('calf'),ankle:height('foot'),
    upper:length('upperarm','lowerarm'),lower:length('lowerarm','hand'),
    thigh:length('thigh','calf'),shin:length('calf','foot'),
  }
  for(const [key,value] of Object.entries(result)){
    assert.ok(Number.isFinite(value)&&value>0,id+' '+key)
    result[key]=Number(value.toFixed(5))
  }
  return {id,...result}
}

if(process.argv.length!==3){
  console.error('Usage: node tools/read-open-students.mjs <OpenCharacters/light>')
  process.exitCode=1
}else{
  const students=['lanky','student-dress'].map(id=>measure(process.argv[2],id))
  console.log(JSON.stringify(students,null,2))
}

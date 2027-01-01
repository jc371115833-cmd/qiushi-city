// A private Vite session can replace six appearances, never their code.
// Keep the entire pack outside the checkout. Build and preview never read it.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {isAbsolute,join} from 'node:path'
import {localPath} from './areas.mjs'

const roles=[
  ['deepseek','DeepSeek','鲸鱼女仆','Whale Maid','沧澜','Canglan'],
  ['chatgpt','ChatGPT','白龙娘','White Dragon','青梧','Qingwu'],
  ['claude','Claude','橙发大小姐','Orange-haired Lady','栖霞','Qixia'],
]

function character(role,mini,image){
  const [key,brand,zh,en,nick,nickEn]=role
  const whale=key==='deepseek'
  const label=zh+(mini?whale?'·小比例':'·Q版':'')
  const labelEn=en+(mini?whale?' Petite':' Mini':'')
  return {image,label,labelEn,details:{
    name:brand+' · '+label,en:brand+' · '+labelEn,
    description:nick+'的本机精细造型。'+(whale?'非商用，分享改编时须署名并沿用相同许可。':'仅限非商用，模型再分发范围待确认。'),
    descriptionEn:nickEn+' · '+(whale?'Give credit, use noncommercially and share alike.':'Local noncommercial use. Model redistribution unconfirmed.'),
    author:'AI Girls 3D · ZipZipPipe'+(whale?' · 上善无形':''),
    license:whale?'CC BY-NC-SA 4.0':'本机非商用 / Local noncommercial',
    version:'1.0.0-local',
  }}
}

function checkModel(data){
  assert.equal(data.toString('ascii',0,4),'glTF')
  assert.equal(data.readUInt32LE(4),2)
  assert.equal(data.readUInt32LE(8),data.length)
  const end=20+data.readUInt32LE(12)
  assert.equal(data.toString('ascii',16,20),'JSON')
  const {asset,buffers,images,bufferViews}=JSON.parse(data.toString('utf8',20,end))
  assert.ok(asset?.version==='2.0'&&asset.generator)
  assert.ok(buffers?.length===1&&!('uri' in buffers[0]))
  assert.ok(images?.length===1&&!('uri' in images[0])&&images[0].mimeType==='image/jpeg')
  const view=bufferViews[images[0].bufferView]
  assert.equal(data.toString('ascii',end+4,end+8),'BIN\0')
  assert.equal(end+8+data.readUInt32LE(end),data.length)
  assert.ok(view.buffer===0&&(view.byteOffset??0)+view.byteLength<=buffers[0].byteLength)
  assert.equal(data.readUInt16BE(end+8+(view.byteOffset??0)),0xffd8)
}

const folder='QiushiCity/private-cast'
export function hasLocalCast(base=process.env.LOCALAPPDATA){
  return !!base&&isAbsolute(base)&&existsSync(join(base,folder))
}

// Snapshot at startup so bytes and hashes can never drift apart on a
// mid-session replacement. Restart Vite to offer each new revision.
export function readLocalCast(base=process.env.LOCALAPPDATA){
  if(!hasLocalCast(base))return
  try{
    const root=localPath(base,folder,true)
    return createLocalCast(name=>readFileSync(localPath(root,name)))
  }catch{
    console.warn('本机角色包不完整或格式不符，已回退到公开造型。')
  }
}

export function createLocalCast(read){
  const notice=read('NOTICE.txt').toString('utf8').trim()
  assert.ok(notice)
  const models=new Map(),cards={},resources=new Map()
  function register(id,ext,data,type){
    const sha256=createHash('sha256').update(data).digest('hex')
    const url='__local_cast/'+id+'-'+sha256+ext
    resources.set('/'+url,{data,type})
    return {url,sha256,size:data.length}
  }
  for(const role of roles)for(const mini of [false,true]){
    const id=role[0]+(mini?'-mini':'')
    const asset=id+'.glb',model=read(asset),image=read(id+'.webp')
    checkModel(model)
    assert.equal(image.toString('ascii',0,4),'RIFF')
    assert.equal(image.readUInt32LE(4)+8,image.length)
    assert.equal(image.toString('ascii',8,15),'WEBPVP8')
    models.set(id,{...register(id,'.glb',model,'model/gltf-binary'),asset})
    cards[id]=character(role,mini,'/'+register(id,'.webp',image,'image/webp').url)
  }
  function serve(req,res,next){
    if(!req.url?.startsWith('/__local_cast/'))return next()
    const item=resources.get(req.url),host='127.0.0.1:'+req.socket.localPort
    if(!item||!['GET','HEAD'].includes(req.method)||req.headers.host!==host||
      (req.headers.origin&&req.headers.origin!=='http://'+host)||
      ![undefined,'same-origin','none'].includes(req.headers['sec-fetch-site'])){
      res.writeHead(404);res.end();return
    }
    res.writeHead(200,{'Content-Type':item.type,'Content-Length':item.data.length,
      'Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff'})
    res.end(req.method==='HEAD'?undefined:item.data)
  }
  return {models,cards,notice,serve}
}

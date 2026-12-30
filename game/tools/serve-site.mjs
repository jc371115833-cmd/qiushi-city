import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {createServer} from 'node:http'
import {setTimeout as delay} from 'node:timers/promises'

const mime={json:'application/json',txt:'text/plain;charset=utf-8',html:'text/html;charset=utf-8',css:'text/css',js:'text/javascript',woff2:'font/woff2',ttf:'font/ttf',mp3:'audio/mpeg',webp:'image/webp',
  jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',glb:'model/gltf-binary'}

// Serve only the bytes in the ZIP. Use a subpath to catch absolute asset URLs.
export async function serveSite(data,analytics=false){
  const compressed=new Map()
  let pending
  function holdModels(match){
    assert.ok(!pending)
    pending={...Promise.withResolvers(),match}
    return ()=>{pending?.resolve();pending=undefined}
  }
  const collected=[]
  async function waitForEvents(match,count,start=0){
    const deadline=Date.now()+10000
    while(collected.slice(start).filter(match).length<count&&Date.now()<deadline){
      await delay(25)
    }
    const events=collected.slice(start).filter(match)
    assert.ok(events.length>=count,`Expected ${count} matching reports, received ${events.length}`)
    return events
  }
  const server=createServer(async(req,res)=>{
    if(analytics&&req.method==='POST'&&req.url==='/_qiushi'&&req.headers.origin===origin){
      let body=''
      for await(const chunk of req)body+=chunk
      collected.push(JSON.parse(body))
      res.writeHead(204);res.end();return
    }
    const path=req.url.split('?')[0]
    let key=path.startsWith('/game/')?path.slice(6):''
    if(path.endsWith('/')&&path.startsWith('/game/'))key+='index.html'
    if(!Object.hasOwn(data,key)){res.writeHead(404);res.end();return}
    if(pending&&pending.match(key))await pending.promise
    const f=data[key],type=mime[key.split('.').pop()]||'application/octet-stream'
    // Mirror the Docker origin's gzip types and minimum size. Integrity is
    // checked against decoded bytes, just as it is on the deployed site.
    const gzip=f.length>=1024&&/\.(html|css|js|json|txt|glb)$/.test(key)&&
      /\bgzip\b/.test(req.headers['accept-encoding']??'')
    if(gzip&&!compressed.has(key))compressed.set(key,gzipSync(f,{level:1}))
    const payload=gzip?compressed.get(key):f
    if(gzip)res.setHeader('Content-Encoding','gzip')
    res.writeHead(200,{'Content-Type':type,'Content-Length':payload.length,'Vary':'Accept-Encoding'});res.end(payload)
  })
  await new Promise((resolve,reject)=>{
    server.once('error',reject)
    server.listen(0,'127.0.0.1',()=>resolve())
  })
  const origin='http://127.0.0.1:'+server.address().port

  function close(){
    pending?.resolve()
    server.close()
    server.closeAllConnections()
  }
  return {hosted:origin+'/game/',origin,collected,waitForEvents,holdModels,close}
}

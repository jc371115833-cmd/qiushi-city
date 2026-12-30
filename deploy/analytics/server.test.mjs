import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createServer,request} from 'node:http'
import {once} from 'node:events'
import {admin,collector} from './server.mjs'
import {activity} from './activity.mjs'

const labels={jobs:{morning:'早八'},places:['正大门']}
const origin='https://game.invalid'
const adminHost='127.0.0.1:18745'
const report='/campus/data?days=1'
const headers={origin,'content-type':'application/json','user-agent':'Mozilla/5.0 (iPhone) Mobile'}

// Bind ephemeral loopback ports. Neither Docker nor a real Umami account is required.
async function listen(t,server){
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();server.closeAllConnections()})
  return 'http://127.0.0.1:'+server.address().port
}

test('collector accepts fixed events only, honours privacy and never serves reports',async t=>{
  const db=activity(':memory:',labels)
  t.after(()=>db.close())
  const received=[]
  const upstream=createServer(async(req,res)=>{
    let body=''
    for await(const chunk of req)body+=chunk
    received.push({path:req.url,headers:req.headers,body:JSON.parse(body)})
    res.end('{}')
    upstream.emit('sent')
  })
  const api=await listen(t,upstream)
  const siteId=randomUUID()
  const url=await listen(t,collector({db,labels,api,origin,siteId}))
  const view={event:'view',visitor:randomUUID(),page:randomUUID()}
  async function post(data,custom={}){
    const r=await fetch(url+'/collect',{method:'POST',headers:{...headers,...custom},body:JSON.stringify(data)})
    return r.status
  }
  assert.equal(await (await fetch(url+'/ready')).text(),'ok')
  for(const path of ['/collect','/campus',report,'/api/websites'])assert.equal((await fetch(url+path)).status,404)
  assert.equal(await post(view,{origin:'https://other.invalid'}),403)
  assert.equal(await post(view,{'content-type':'text/plain'}),403)
  assert.equal(await post({...view,notes:'unexpected'}),400)
  assert.equal(await post({...view,notes:'字'.repeat(260)}),413)
  for(const opt of [{dnt:'1'},{'sec-gpc':'1'},{'user-agent':'HeadlessChrome'}]){
    assert.equal(await post(view,opt),204)
  }
  const stats=()=>db.stats(1,Math.floor(Date.now()/1000))
  assert.equal(stats().pv,0)
  assert.equal(received.length,0)
  const sent=once(upstream,'sent',{signal:AbortSignal.timeout(4000)})
  assert.equal(await post(view,{'x-forwarded-for':'192.0.2.1',cookie:'test=1',authorization:'Bearer test',referer:origin+'/page'}),204)
  await sent
  assert.equal(await post(view),204)
  assert.equal(stats().pv,1)
  assert.equal(stats().devices[0].device,'手机')
  assert.equal(received.length,1)
  const event=received[0]
  assert.equal(event.path,'/api/send')
  assert.deepEqual(event.body,{type:'event',payload:{website:siteId,hostname:'game.invalid',url:'/',title:'GTA：求是之城',id:view.visitor}})
  for(const field of ['cookie','authorization','referer','x-forwarded-for'])assert.ok(!(field in event.headers))
})

test('Umami receives the registered area route, never navigation parameters',async t=>{
  const multi={areas:{zhoushan:{path:'/zhoushan/',name:'舟山',jobs:{},places:['南门']}}}
  const db=activity(':memory:',multi)
  t.after(()=>db.close())
  const upstream=createServer(async(req,res)=>{
    let body=''
    for await(const chunk of req)body+=chunk
    upstream.emit('sent',JSON.parse(body).payload)
    res.end('{}')
  })
  const api=await listen(t,upstream)
  const url=await listen(t,collector({db,labels:multi,api,origin,siteId:randomUUID()}))
  const sent=once(upstream,'sent',{signal:AbortSignal.timeout(4000)})
  const data={area:'zhoushan',event:'place',visitor:randomUUID(),page:randomUUID(),play:randomUUID(),place:0}
  const post=body=>fetch(url+'/collect',{method:'POST',headers,body:JSON.stringify(body)})
  assert.equal((await post({...data,area:'zhoushan/?start=kayak'})).status,400)
  assert.equal((await post(data)).status,204)
  const [payload]=await sent
  assert.equal(payload.url,'/zhoushan/')
  assert.deepEqual(payload.data,{place:'南门'})
  const workshop={area:'zhoushan',visitor:data.visitor,page:data.page,event:'workshop_success'}
  assert.equal((await post({...workshop,name:'nickname'})).status,400)
  assert.equal((await post({...workshop,event:'workshop_unknown'})).status,400)
  const next=once(upstream,'sent',{signal:AbortSignal.timeout(4000)})
  assert.equal((await post(workshop)).status,204)
  const [action]=await next
  assert.equal(action.name,'workshop_success')
  assert.equal(action.data,undefined)
})

test('admin checks host, origin, role, password state and fresh authorization on each report',async t=>{
  const owner={username:'owner',isAdmin:true,passwordChangeRequired:false}
  let account=owner,checks=0
  const api=await listen(t,createServer((req,res)=>{
    if(req.url==='/api/auth/verify'&&req.method==='POST'){
      checks++
      if(req.headers.authorization!=='Bearer sample')res.writeHead(401)
      res.end(JSON.stringify(account))
    }else res.end('Umami UI')
  }))
  const db=activity(':memory:',labels)
  t.after(()=>db.close())
  const url=await listen(t,admin({db,api,adminHost,html:'Login'}))
  const get=(path,extra={})=>new Promise((resolve,reject)=>{
    const q=request(url+path,{headers:{host:adminHost,authorization:'Bearer sample',...extra}},res=>{
      let body=''
      res.on('data',chunk=>body+=chunk)
      res.on('end',()=>resolve({status:res.statusCode,body,cache:res.headers['cache-control']}))
    })
    q.on('error',reject)
    q.end()
  })
  assert.equal((await get('/')).body,'Umami UI')
  assert.equal((await get('/campus')).body,'Login')
  assert.equal((await get(report,{host:'other.invalid'})).status,403)
  assert.equal((await get(report,{origin})).status,403)
  assert.equal((await get(report,{authorization:''})).status,401)
  assert.equal((await get('/campus/data?days=999')).status,404)
  assert.equal(checks,0)
  assert.equal((await get(report,{authorization:'Bearer expired'})).status,401)
  const row=await get(report)
  assert.equal(row.status,200)
  assert.equal(row.cache,'no-store')
  assert.equal(JSON.parse(row.body).players,0)
  for(const changed of [{isAdmin:false},{isAdmin:'false'},{username:'other'},{passwordChangeRequired:true}]){
    account={...owner,...changed}
    const denied=await get(report)
    assert.equal(denied.status,403)
    assert.equal(denied.body,'')
  }
  assert.equal(checks,6)
})

test('short bursts queue behind at most 40 Umami requests without blocking local recording',async t=>{
  const db=activity(':memory:',labels)
  t.after(()=>db.close())
  const pending=[]
  let waiting=0,peak=0,received=0
  const upstream=createServer((req,res)=>{
    req.resume()
    received++;peak=Math.max(peak,++waiting)
    const finish=()=>{waiting--;res.end('{}')}
    if(received<=40)pending.push(finish)
    else finish()
    if(received===40)upstream.emit('full')
    if(received===45)upstream.emit('drained')
  })
  const api=await listen(t,upstream)
  const url=await listen(t,collector({db,labels,api,origin,siteId:randomUUID()}))
  const full=once(upstream,'full',{signal:AbortSignal.timeout(4000)})
  await Promise.all(Array.from({length:45},async()=>{
    const body=JSON.stringify({event:'view',visitor:randomUUID(),page:randomUUID()})
    assert.equal((await fetch(url+'/collect',{method:'POST',headers,body})).status,204)
  }))
  await full
  assert.equal(db.stats(1,Math.floor(Date.now()/1000)).pv,45)
  const drained=once(upstream,'drained',{signal:AbortSignal.timeout(4000)})
  pending.forEach(finish=>finish())
  await drained
  assert.equal(peak,40)
})

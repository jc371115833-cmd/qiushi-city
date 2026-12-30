import {createServer,request} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {activity,valid,areaLabels} from './activity.mjs'

const now=()=>Math.floor(Date.now()/1000)
const maxBytes=768
function finish(res,status,body){
  res.writeHead(status,{'Cache-Control':'no-store'})
  res.end(body)
}
function device(ua){
  if(/iPad|Tablet|Android(?!.*Mobile)/i.test(ua))return '平板'
  return /Mobile|Android|iPhone/i.test(ua)?'手机':'电脑'
}

function sender(api,hostname,siteId,labels){
  const pending=[]
  let inFlight=0,dropped=0
  // Never make a player's response wait for Umami. Local totals are
  // authoritative even during a sustained upstream outage.
  return function forward(body,ua){
    if(inFlight<40)void send(body,ua)
    else if(pending.length<400)pending.push({body,ua})
    else if(++dropped===1||dropped%100===0)console.warn('Umami queue full, skipped events:',dropped)
  }
  async function send(body,ua){
    const {visitor,event,job,place,seconds}=body
    const area=areaLabels(labels,body.area)
    const payload={website:siteId,hostname,url:area.path,title:'GTA：求是之城',id:visitor}
    if(event!=='view')payload.name=event
    if(job)payload.data={job}
    if(event==='place')payload.data={place:area.places[place]}
    if(event==='exit')payload.data={seconds}
    inFlight++
    try{
      // Do not forward the player's IP, cookies, referrer or login headers.
      const r=await fetch(api+'/api/send',{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
        headers:{'content-type':'application/json','user-agent':ua},body:JSON.stringify({type:'event',payload})})
      await r.arrayBuffer()
      if(!r.ok)console.warn('Umami rejected an event',r.status)
    }catch{console.warn('Umami unavailable')}
    finally{
      inFlight--
      const next=pending.shift()
      if(next)void send(next.body,next.ua)
    }
  }
}

// The public-facing listener has no proxy or report routes.
export function collector({db,labels,origin,siteId,api}){
  const site=new URL(origin)
  if(origin!==site.origin||!['http:','https:'].includes(site.protocol))throw Error('Invalid GAME_ORIGIN')
  const forward=sender(api,site.hostname,siteId,labels)
  return createServer({requestTimeout:8000},async(req,res)=>{
    const h=req.headers
    if(req.url==='/ready'&&req.method==='GET')return finish(res,200,'ok')
    if(req.url!=='/collect'||req.method!=='POST')return finish(res,404)
    if(h.origin!==origin||!/^application\/json(?:;|$)/i.test(h['content-type']??''))return finish(res,403)
    const ua=(h['user-agent']??'').slice(0,512)
    if(h.dnt==='1'||h['sec-gpc']==='1'||/bot\b|spider|crawler|preview/i.test(ua)||
      (site.protocol==='https:'&&/headless/i.test(ua)))return finish(res,204)
    if(Number(h['content-length'])>maxBytes)return finish(res,413)
    let body
    try{
      const chunks=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>maxBytes)return finish(res,413)
        chunks.push(chunk)
      }
      body=JSON.parse(Buffer.concat(chunks).toString())
      if(!valid(body,labels))return finish(res,400)
    }catch{return finish(res,400)}
    try{
      if((body.event.startsWith('workshop_')||db.record(body,device(ua),now()))&&!['beat','pause'].includes(body.event))void forward(body,ua)
      finish(res,204)
    }catch{finish(res,503)}
  })
}

// Forward the Umami UI through the SSH-only listener. Verify the report's
// owner independently for each request, even when a token was valid earlier.
export function admin({db,html,adminHost,api}){
  const upstream=new URL(api)
  return createServer(async(req,res)=>{
    const {host,origin,authorization}=req.headers
    if(!adminHost||host!==adminHost||(origin&&origin!=='http://'+adminHost))return finish(res,403)
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    if(req.url==='/campus'&&req.method==='GET'){
      res.setHeader('Content-Type','text/html; charset=utf-8')
      res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
      return finish(res,200,html)
    }
    if(req.url.startsWith('/campus/')){
      const match=/^\/campus\/data\?days=(1|7|30)$/.exec(req.url)
      if(!match||req.method!=='GET')return finish(res,404)
      if(!authorization?.startsWith('Bearer '))return finish(res,401)
      try{
        const r=await fetch(api+'/api/auth/verify',{method:'POST',redirect:'error',headers:{authorization},signal:AbortSignal.timeout(5000)})
        if(!r.ok){
          await r.body?.cancel()
          return finish(res,r.status>=500?503:401)
        }
        const user=await r.json()
        if(user.isAdmin!==true||user.username!=='owner'||user.passwordChangeRequired!==false)return finish(res,403)
        res.setHeader('Content-Type','application/json; charset=utf-8')
        return finish(res,200,JSON.stringify(db.stats(Number(match[1]),now())))
      }catch{return finish(res,503)}
    }
    if(!req.url.startsWith('/')||req.url.startsWith('//'))return finish(res,400)
    const p=request({hostname:upstream.hostname,port:upstream.port,path:req.url,method:req.method,headers:req.headers},r=>{
      res.writeHead(r.statusCode,r.headers)
      r.on('error',()=>res.destroy())
      r.pipe(res)
    })
    p.setTimeout(30000,()=>p.destroy())
    p.on('error',()=>res.headersSent?res.destroy():finish(res,502))
    res.on('close',()=>p.destroy())
    req.pipe(p)
  })
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {GAME_ORIGIN,ADMIN_HOST,SITE_ID}=process.env
  if(!ADMIN_HOST||!SITE_ID)throw Error('Missing admin host or website id')
  const labels=JSON.parse(readFileSync(new URL('labels.json',import.meta.url),'utf8'))
  const html=readFileSync(new URL('dashboard.html',import.meta.url))
  const db=activity('/data/stats.sqlite',labels)
  const api='http://umami:3000'
  collector({db,labels,origin:GAME_ORIGIN,siteId:SITE_ID,api}).listen(8081)
  admin({db,html,adminHost:ADMIN_HOST,api}).listen(8082)
}

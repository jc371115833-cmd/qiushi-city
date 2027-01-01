import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test,{type TestContext} from 'node:test'
import {definitions} from '../gameplay/workshop/rules'
import {guestStudents} from '../ui/portraitMenu'
import {parseBundles,usable,validBundle} from '../gameplay/workshop/bundles'
import {workshop} from '../gameplay/workshop/index'
import {controls,summary} from '../ui/workshop/cards'
import {browse,shell,subpage} from '../ui/workshop/view'
import {discard,download,downloadURL,scope,verified,type Bundle} from '../platform/workshop/storage'

const file=(url:string)=>({url,size:42,sha256:'a'.repeat(64)})
const sample=definitions.find(m=>m.id==='lingxiao')!
const entry='assets/module-lingxiao-0ABC-1xy.js'
const model={...file('assets/suit-12345678.mp3'),asset:'suit.mp3'}
const bundle={entry,files:[file(entry),model]}

test('工坊角色的模块名与选角卡一一对应，学姐和 Q 版可分别安装',()=>{
  const outfits=definitions.filter(card=>card.source==='characters')
  assert.deepEqual(outfits.map(card=>card.id).sort(),guestStudents.map(card=>card.module).sort())
  for(const item of guestStudents.filter(item=>item.theme)){
    const card=outfits.find(m=>m.id===item.module)!
    assert.equal(card.category,'character')
    assert.equal(card.resource,item.module+'.glb')
    assert.deepEqual(card.capabilities,['appearance'])
    assert.deepEqual(card.dependencies,[])
    assert.deepEqual(card.conflicts,[])
    assert.equal(card.author,'求是之城')
    assert.equal(card.license,'MIT')
    assert.ok(card.name.includes(item.theme)&&card.name.includes(item.name))
    assert.ok(card.en.includes(item.theme)&&card.en.includes(item.en))
    assert.equal(card.name.includes('Q版'),item.group==='mini')
    assert.equal(card.en.includes('Mini'),item.group==='mini')
  }
})

test('workshop: damaged local records and other modules cannot replace a valid install',()=>{
  assert.ok(validBundle(bundle,sample))
  for(const broken of [null,{},[null],[model],[file(entry),null],[file(entry),model,model],
    [file(entry),{...model,size:0}],[file(entry),{...model,url:'../other.mp3'}],
    [file(entry),{...model,asset:'hazumi.glb'}]]){
    assert.equal(validBundle({entry,files:broken} as Bundle,sample),false)
  }
  assert.ok(validBundle(bundle,sample))
})

test('workshop: missing or invalid embedded catalogues leave the base game available',()=>{
  const data=Object.fromEntries(definitions.map(m=>[m.id,{
    entry:'expansions/'+m.source+'/index.ts',
    files:[{...file('expansions/'+m.id+'/'+m.resource),asset:m.resource}]
  }]))
  assert.deepEqual(parseBundles(JSON.stringify(data)),data)
  for(const raw of ['','null','[]','{','{"lingxiao":{"files":{}}}',JSON.stringify({...data,lingxiao:{entry,files:[null]}})]){
    assert.deepEqual(parseBundles(raw),{})
  }
})

test('workshop: a failed artwork update can keep its old data but cannot execute old code',()=>{
  const changed={...model,url:'assets/suit-22222222.mp3',sha256:'b'.repeat(64)}
  assert.ok(usable(bundle,{entry,files:[file(entry),changed]}))
  assert.equal(usable(bundle,{entry,files:[{...file(entry),sha256:'c'.repeat(64)},changed]}),false)
  assert.equal(usable(bundle,{entry,files:[file(entry),file('assets/hud-22222222.css'),changed]}),false)
})

test('本机角色可保留上一版缓存，切回普通启动时不自动使用私有造型',()=>{
  const m=definitions.find(m=>m.id==='deepseek')!
  const entry='expansions/characters/index.ts'
  const skin=(url:string,sha256='a'.repeat(64))=>({entry,files:[{...file(url),asset:m.resource,sha256}]})
  const local=(sha:string)=>skin('__local_cast/'+m.id+'-'+sha+'.glb',sha)
  const first=local('a'.repeat(64)),next=local('b'.repeat(64))
  const base=skin('expansions/'+m.id+'/'+m.resource)
  assert.ok(validBundle(first,m)&&validBundle(next,m))
  assert.ok(usable(first,next))
  assert.equal(usable(first,base),false)
  assert.equal(usable(base,first),false)
  for(const altered of ['other','../deepseek','deepseek-mini']){
    assert.equal(validBundle(skin(first.files[0].url.replace(m.id,altered)),m),false)
  }
  assert.equal(validBundle(skin(next.files[0].url),m),false)
})

test('镜像只接收正式包数据，本机造型、源码和脚本始终走同源',()=>{
  const cdn='https://mirror.example/game/'
  const skin={...file('assets/deepseek-12345678.glb'),asset:'deepseek.glb'}
  const local={...skin,url:'__local_cast/deepseek-'+skin.sha256+'.glb'}
  const dev={...skin,url:'expansions/deepseek/deepseek.glb'}
  for(const item of [local,dev,file(entry)]){
    assert.equal(downloadURL(item,cdn),new URL(item.url,scope).href)
  }
  assert.notEqual(downloadURL(local,cdn),downloadURL(dev,cdn))
  assert.equal(downloadURL(skin,cdn),cdn+skin.url)
  assert.equal(downloadURL(model,cdn),cdn+model.url)
})

test('同一模块的本机和公开资源分别缓存，移除任一份不影响另一份',async t=>{
  const pack=(body:string,local:boolean)=>{
    const sha256=createHash('sha256').update(body).digest('hex')
    const url=local?'__local_cast/deepseek-'+sha256+'.glb':'expansions/deepseek/deepseek.glb'
    return {url,sha256,size:body.length,asset:'deepseek.glb'}
  }
  const local=pack('personal',true),base=pack('standard',false)
  t.mock.method(globalThis,'fetch',async(url:string)=>new Response(url===downloadURL(local)?'personal':'standard'))
  const {signal}=new AbortController()
  await download(local,signal,()=>{})
  assert.equal(await verified(base),undefined)
  await download(base,signal,()=>{})
  assert.equal(await (await verified(local))?.text(),'personal')
  assert.equal(await (await verified(base))?.text(),'standard')
  await discard(local)
  assert.equal(await verified(local),undefined)
  assert.equal(await (await verified(base))?.text(),'standard')
  await discard(base)
})

// Each browser backend is opened lazily and shared within a page.
async function storageSession(t:TestContext,globals:Record<string,unknown>){
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{
      if(previous)Object.defineProperty(globalThis,key,previous)
      else Reflect.deleteProperty(globalThis,key)
    })
  }
  const url=new URL('../platform/workshop/storage.ts',import.meta.url)
  url.searchParams.set('test',t.name)
  return import(url.href) as Promise<typeof import('../platform/workshop/storage')>
}

test('缓存暂时打不开不当作文件丢失，下一次校验重新打开原缓存',async t=>{
  const body='existing model'
  const spec={...model,size:body.length,sha256:createHash('sha256').update(body).digest('hex')}
  let opens=0
  const storage=await storageSession(t,{caches:{open:async()=>{
    if(++opens===1)throw new DOMException('busy','InvalidStateError')
    return {match:async()=>new Response(body)}
  }}})
  await assert.rejects(storage.verified(spec),{name:'InvalidStateError'})
  assert.equal(await (await storage.verified(spec))?.text(),body)
  assert.equal(opens,2)
})

test('等待缓存打开或读取超时后，下一次操作仍可校验原文件',async t=>{
  const body='cached model'
  const spec={...model,size:body.length,sha256:createHash('sha256').update(body).digest('hex')}
  let opens=0,reads=0
  const stuck=new Promise<never>(()=>{})
  const storage=await storageSession(t,{caches:{open:async()=>++opens===1?stuck:{
    match:async()=>++reads===1?stuck:new Response(body),
  }}})
  t.mock.timers.enable({apis:['setTimeout']})
  for(let i=0;i<2;i++){
    const timeout=assert.rejects(storage.verified(spec,true),{name:'TimeoutError'})
    await new Promise<void>(resolve=>setImmediate(resolve))
    t.mock.timers.tick(4100)
    await timeout
  }
  assert.equal(await (await storage.verified(spec,true))?.text(),body)
  assert.equal(opens,2)
  assert.equal(reads,2)
})

test('已打开的数据库事务中断不能静默读写另一份安装记录',async t=>{
  const tx={error:new DOMException('busy','AbortError'),onabort:()=>{},objectStore:()=>({get(){},put(){}})}
  const indexedDB={open(){
    const req={onsuccess:()=>{},result:{transaction(){queueMicrotask(()=>tx.onabort());return tx}}}
    queueMicrotask(()=>req.onsuccess())
    return req
  }}
  let writes=0
  const storage=await storageSession(t,{indexedDB,localStorage:{getItem:()=>'{}',setItem:()=>{writes++}}})
  await assert.rejects(storage.writeRecord('modules:web',{master:false}),{name:'AbortError'})
  await assert.rejects(storage.readRecord('modules:web'),{name:'AbortError'})
  assert.equal(writes,0)
})

test('首次打开数据库短暂中止只重试一次，读到旧安装清单后不写入',async t=>{
  let calls=0
  const saved={master:false,items:{deepseek:{enabled:true}}}
  const store={transaction(){
    const tx={oncomplete:()=>{},objectStore:()=>({get:()=>({result:saved})})}
    queueMicrotask(()=>tx.oncomplete())
    return tx
  }}
  const indexedDB={open(){
    if(++calls===1)throw new DOMException('busy','AbortError')
    const req={result:store,onsuccess:()=>{}}
    queueMicrotask(()=>req.onsuccess())
    return req
  }}
  const storage=await storageSession(t,{indexedDB})
  assert.deepEqual(await storage.readRecord('modules'),saved)
  assert.equal(calls,2)
})

test('存储持续中止或超时均可手动重读，迟到的连接不会接管新请求',async t=>{
  let calls=0,closed=0
  const late={onsuccess:()=>{},result:{close(){closed++}}}
  const indexedDB={open(){
    if(++calls<=2)throw new DOMException('busy','AbortError')
    if(calls===3)return late
    throw new DOMException('blocked','SecurityError')
  }}
  const storage=await storageSession(t,{indexedDB,localStorage:{getItem:()=>'{"master":false}'}})
  await assert.rejects(storage.readRecord('modules:web'),{name:'AbortError'})
  assert.equal(calls,2)
  t.mock.timers.enable({apis:['setTimeout']})
  const timeout=assert.rejects(storage.readRecord('modules:web'),{name:'TimeoutError'})
  t.mock.timers.tick(4100)
  await timeout
  assert.deepEqual(await storage.readRecord('modules:web'),{master:false})
  late.onsuccess()
  assert.equal(closed,1)
  assert.equal(calls,4)
})

test('明确禁用缓存和数据库时仍可在本页安装并卸载',async t=>{
  const blocked=()=>{throw new DOMException('blocked','SecurityError')}
  const storage=await storageSession(t,{
    caches:{open:blocked},indexedDB:{open:blocked},localStorage:{getItem:blocked,setItem:blocked},
  })
  const body='temporary'
  const spec={...model,size:body.length,sha256:createHash('sha256').update(body).digest('hex')}
  t.mock.method(globalThis,'fetch',async()=>new Response(body))
  await assert.rejects(storage.verified(spec,true),{name:'SecurityError'})
  await storage.writeRecord('modules:web',{master:false})
  assert.deepEqual(await storage.readRecord('modules:web'),{master:false})
  await storage.download(spec,new AbortController().signal,()=>{})
  assert.equal(await (await storage.verified(spec))?.text(),body)
  await storage.discard(spec)
  assert.equal(await storage.verified(spec),undefined)
})

async function workshopSession(t:TestContext,defer=false){
  // Real production-style paths, in-memory files and a fresh queue per case.
  const spec=(url:string)=>({url,size:url.length,sha256:createHash('sha256').update(url).digest('hex')})
  const manifest=Object.fromEntries(definitions.map(m=>{
    const entry='assets/module-'+m.source+'-abcd1234.js'
    const asset={...spec('assets/'+m.id+'-abcd1234.'+m.resource.split('.').pop()),asset:m.resource}
    return [m.id,{entry,files:[spec(entry),asset]}]
  }))
  const records=new Map<string,string>()
  type Task=()=>Promise<void>
  const locks={request:(_key:string,arg:Task|{signal:AbortSignal},run?:Task)=>typeof arg==='function'?arg():run!()}
  const globals={
    window:new EventTarget(),location:new URL(scope),navigator:{locks},
    document:{getElementById:()=>({textContent:JSON.stringify(manifest)})},
    localStorage:{getItem:(k:string)=>records.get(k)??null,setItem:(k:string,v:string)=>records.set(k,v)}
  }
  const previous=Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)] as const)
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true})
  const network=t.mock.method(globalThis,'fetch',async(url:string)=>new Response(url.slice(scope.length)))
  const url=new URL('../gameplay/workshop/index.ts',import.meta.url)
  url.searchParams.set('session',t.name)
  let client:typeof workshop|undefined
  t.after(async()=>{
    try{
      await client?.setMaster(false)
      await client?.uninstall('deepseek')
      await client?.uninstall('claude')
    }finally{
      for(const [key,saved] of previous){
        if(saved)Object.defineProperty(globalThis,key,saved)
        else Reflect.deleteProperty(globalThis,key)
      }
    }
  })
  client=(await import(url.href) as typeof import('../gameplay/workshop/index')).workshop
  assert.ok(client.available)
  if(!defer)await client.refresh()
  const card=(id='deepseek')=>client!.list().find(c=>c.id===id)!
  const reload=()=>window.dispatchEvent(Object.assign(new Event('storage'),{key:'qiushi-modules:'+scope+':revision'}))
  return {client,card,network,locks,manifest,reload,records}
}

test('工坊首次读取持续失败时不开放写入，手动重试沿用旧记录',async t=>{
  const {client,locks,records,network}=await workshopSession(t,true)
  const key='qiushi.workshop.1:'+scope+'modules'
  const saved=JSON.stringify({master:false,items:{},revision:'early'})
  records.set(key,saved)
  t.mock.method(locks,'request',async()=>{throw new DOMException('busy','AbortError')},{times:2})
  const first=client.refresh()
  assert.equal(first,client.refresh())
  await first
  assert.equal(client.restoreFailed,true)
  assert.equal(client.restoring,false)
  await assert.rejects(client.setMaster(true),/storage/)
  assert.equal(records.size,1)
  const retry=client.refresh()
  assert.equal(client.restoring,true)
  await retry
  assert.equal(client.restoreFailed,false)
  assert.equal(client.master,false)
  assert.equal(records.get(key),saved)
  assert.equal(records.size,1)
  assert.equal(network.mock.callCount(),0)
})

test('同一地址启动正式包不校验、删除或改写开发版的本机安装记录',async t=>{
  const {client,card,network,reload,records}=await workshopSession(t)
  const key='qiushi.workshop.1:'+scope+'modules'
  const local={entry:'expansions/characters/index.ts',
    files:[{...file('__local_cast/deepseek-'+'a'.repeat(64)+'.glb'),asset:'deepseek.glb'}]}
  const legacy=JSON.stringify({items:{deepseek:{enabled:true,settings:{},bundle:local}},master:true,revision:'old'})
  records.set(key,legacy)
  records.set(key+':source',legacy)
  reload()
  await client.setMaster(false)
  assert.equal(card().installed,false)
  assert.equal(card().status,'idle')
  assert.equal(network.mock.callCount(),0)
  assert.equal(records.get(key),legacy)
  assert.equal(records.get(key+':source'),legacy)
  const web=JSON.parse(records.get(key+':web')!)
  assert.equal(web.master,false)
  assert.equal(web.items.deepseek?.bundle,undefined)
})

test('总开关保存失败时通知调用方，保留原设置并允许立即重试',async t=>{
  const {client,locks}=await workshopSession(t)
  t.mock.method(locks,'request',async()=>{throw Error('busy')},{times:1})
  await assert.rejects(client.setMaster(false),/busy/)
  assert.equal(client.master,true)
  await client.setMaster(false)
  assert.equal(client.master,false)
})

test('跨页锁拒绝一次后允许重试安装，不留下占用队列的任务',async t=>{
  const {client,card,locks,network}=await workshopSession(t)
  t.mock.method(locks,'request',async()=>{throw new DOMException('denied','SecurityError')},{times:1})
  await client.install('deepseek')
  assert.equal(card().status,'error')
  assert.equal(network.mock.callCount(),0)
  await client.install('deepseek')
  assert.ok(card().active)
  assert.equal(card().status,'idle')
})

test('缓存暂时不可读保留安装记录，重新启用复用文件，确认丢失才移除',async t=>{
  const {client,card,network,manifest,reload}=await workshopSession(t)
  await client.install('deepseek')
  await client.setMaster(false)
  const downloads=network.mock.callCount()
  t.mock.method(Blob.prototype,'arrayBuffer',async()=>{throw new DOMException('busy','InvalidStateError')},{times:1})
  reload()
  await client.setMaster(true)
  assert.ok(card().installed&&card().enabled&&!card().active)
  assert.equal(card().status,'error')
  await client.enable('deepseek',true)
  assert.ok(card().active)
  await discard(manifest.deepseek.files[1])
  reload()
  await client.setMaster(true)
  assert.equal(card().installed,false)
  assert.equal(card().active,false)
  assert.equal(network.mock.callCount(),downloads)
})

test('单个角色校验后缓存丢失，不影响其他角色激活，重试只补丢失的模型',async t=>{
  const {client,card,network,manifest}=await workshopSession(t)
  for(const id of ['deepseek','claude'])await client.install(id)
  await client.setMaster(false)
  const downloads=network.mock.callCount()
  const model=manifest.deepseek.files[1]
  await discard(model)
  await client.setMaster(true)
  assert.ok(card().installed&&!card().active)
  assert.equal(card().status,'error')
  assert.equal(card().remaining,model.size)
  assert.ok(card('claude').active)
  assert.equal(network.mock.callCount(),downloads)
  await client.install('deepseek')
  assert.ok(card().active&&card('claude').active)
  assert.equal(network.mock.callCount(),downloads+1)
  await client.setMaster(false)
  await discard(manifest.deepseek.files[0])
  await client.setMaster(true)
  for(const id of ['deepseek','claude']){
    assert.equal(card(id).active,false)
    assert.equal(card(id).status,'error')
  }
  assert.equal(network.mock.callCount(),downloads+1)
  await client.install('deepseek')
  assert.ok(card().active&&card('claude').active)
  assert.equal(card('claude').error,'')
  assert.equal(network.mock.callCount(),downloads+2)
})

test('重新打开总开关前校验已启用的安装项，只在主动重试时下载损坏的文件',async t=>{
  const {client,card,network,manifest}=await workshopSession(t)
  await client.install('deepseek')
  await client.install('claude')
  await client.setMaster(false)
  const asset=manifest.deepseek.files[1]
  const damaged='x'.repeat(asset.size)
  const corrupt={...asset,sha256:createHash('sha256').update(damaged).digest('hex')}
  t.mock.method(globalThis,'fetch',async()=>new Response(damaged),{times:1})
  await download(corrupt,new AbortController().signal,()=>{})
  const downloads=network.mock.callCount()
  await client.setMaster(true)
  assert.ok(card().installed&&card().enabled&&!card().active)
  assert.equal(card().status,'error')
  assert.equal(card().remaining,asset.size)
  assert.ok(card('claude').active)
  assert.equal(network.mock.callCount(),downloads)
  await client.install('deepseek')
  assert.ok(card().active&&card('claude').active)
  assert.equal(network.mock.callCount(),downloads+1)
})

test('下载后生成资源地址失败不误报成功，重试复用已校验文件',async t=>{
  const {client,card,network}=await workshopSession(t)
  t.mock.method(URL,'createObjectURL',()=>{throw new Error('busy')},{times:1})
  await client.install('deepseek')
  assert.ok(card().installed&&!card().active)
  assert.equal(card().status,'error')
  const downloads=network.mock.callCount()
  await client.install('deepseek')
  assert.ok(card().active)
  assert.equal(card().status,'idle')
  assert.equal(network.mock.callCount(),downloads)
})

function language(t:TestContext,lang='zh'){
  const previous=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{documentElement:{lang}},configurable:true})
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'document',previous)
    else Reflect.deleteProperty(globalThis,'document')
  })
}

test('必须更新才可启用时只锁定启用开关，更新、禁用和兼容的旧版不受影响',t=>{
  language(t)
  const card=workshop.list().find(c=>c.id==='deepseek')!
  const pending={...card,installed:true,update:true,requiresUpdate:true}
  assert.match(summary(pending),/需先更新/)
  assert.match(controls(pending,true),/data-action="enable"[^>]* disabled/)
  assert.doesNotMatch(controls(pending,true),/data-action="update"[^>]* disabled/)
  assert.doesNotMatch(controls({...pending,enabled:true},true),/data-action="disable"[^>]* disabled/)
  assert.doesNotMatch(controls({...pending,requiresUpdate:false},true),/data-action="enable"[^>]* disabled/)
})

test('启用的造型可以试穿，选角发起的工坊只返回预览，未安装提示不误伤主动选择',t=>{
  language(t)
  const cards=workshop.list()
  for(const id of ['hazumi','deepseek','claude-mini']){
    const base=cards.find(c=>c.id===id)!
    const active={...base,installed:true,enabled:true,active:true}
    const prompt={kind:'prompt' as const,id,selection:true}
    assert.match(summary(active),/已启用/)
    assert.match(controls(active,true),/data-action="try"/)
    assert.match(subpage({kind:'detail',id},[active],new Map()),/data-action="try"/)
    assert.doesNotMatch(controls({...active,active:false},true),/data-action="try"/)
    const ready=subpage(prompt,[active],new Map())
    assert.match(ready,/data-action="dismiss"[^>]*>返回试穿/)
    assert.doesNotMatch(ready,/data-action="try"/)
    assert.doesNotMatch(subpage(prompt,[base],new Map()),/data-action="suppress"/)
    const downloading=subpage(prompt,[{...base,status:'downloading'}],new Map([[id,false]]))
    assert.match(downloading,/手动启用/)
    assert.match(downloading,/data-action="cancel"/)
    assert.match(downloading,/后台下载/)
  }
  assert.match(subpage({kind:'prompt',id:'lingxiao',selection:false},cards,new Map()),/data-action="suppress"/)
})

test('下载只列进行中、待处理和本次完成的扩展，空间管理可清空卸载后保留的设置',t=>{
  language(t)
  const [suit,a,b,c,d]=['lingxiao','hazumi','deepseek','chatgpt','claude'].map(id=>workshop.list().find(c=>c.id===id)!)
  const cards=[{...suit,settings:{...suit.settings,hotkey:'F7'}},{...a,status:'queued' as const},
    {...b,installed:true,update:true,storedBytes:22528,bytes:123456},{...c,error:'下载失败'},{...d,installed:true}]
  const queue=browse(cards,'downloads','','',new Map(cards.map(card=>[card.id,false])))
  assert.doesNotMatch(queue,/data-module="lingxiao"/)
  assert.match(queue,/下载中.*需要处理.*本次已完成/s)
  assert.equal(queue.match(/data-module=/g)?.length,4)
  const storage=subpage({kind:'storage'},cards,new Map())
  assert.match(storage,/22\.0 KB/)
  assert.match(storage,/data-action="clear" data-id="lingxiao"/)
  assert.doesNotMatch(storage,/data-action="uninstall" data-id="lingxiao"/)
  assert.match(storage,/data-action="uninstall" data-id="claude"/)
  assert.doesNotMatch(storage,/data-action="clear" data-id="claude"/)
  assert.doesNotMatch(subpage({kind:'storage'},workshop.list(),new Map()),/data-action="clear"/)
})

test('三个主要入口与管理分开，搜索支持小比例别名、品牌和合集',t=>{
  language(t,'en')
  const cards=workshop.list()
  const primary=shell(cards).split('</nav>')[0]
  assert.match(primary,/Discover.*Installed.*Downloads/s)
  assert.doesNotMatch(primary,/data-tab="(settings|storage)"/)
  const results=(q:string)=>browse(cards,'featured','character',q,new Map())
  assert.match(results('DEEPSEEK 小比例'),/data-module="deepseek-mini"/)
  assert.doesNotMatch(results('DEEPSEEK 小比例'),/data-module="deepseek"/)
  assert.match(results('合集'),/data-action="bundle"/)
  assert.match(results('missing outfit'),/data-action="clear-filter"/)
})

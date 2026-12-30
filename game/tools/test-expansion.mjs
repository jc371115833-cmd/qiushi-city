// Rehearse adding an extra area without modifying the checkout or its artifacts.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {cp,lstat,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {unzipSync} from 'three/examples/jsm/libs/fflate.module.js'
import {gameDir,readAreas} from './areas.mjs'
import {readRelease} from './release-files.mjs'
import {chooseArea,startBrowser} from './live.mjs'
import {serveSite} from './serve-site.mjs'
import {verifySite} from './site.mjs'

const {values}=parseArgs({options:{browser:{type:'boolean'},keep:{type:'boolean'}}})
const initial=readAreas()
const id=initial.areas.some(a=>a.id==='zijingang')?'test-expansion':'zijingang'
assert.ok(!initial.areas.some(a=>a.id===id))
const marker='QIUSHI_FIXTURE_ONLY'
const temp=await mkdtemp(join(gameDir,'.build-expansion-'))
const root=join(temp,'game')
const release=join(temp,'release')
const draft='areas/'+id
const write=(name,content)=>writeFile(join(root,name),content)
const json=async path=>JSON.parse(await readFile(path,'utf8'))

async function run(...args){
  const child=spawn(process.execPath,args,{cwd:root,stdio:['ignore','pipe','pipe'],env:{
    ...process.env,VITE_ANALYTICS:'0',QIUSHI_PREVIEW_AREA:''
  }})
  let log=''
  for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-5000)})
  const [code]=await once(child,'close')
  assert.equal(code,0,args.join(' ')+'\n'+log)
}

async function preview(){
  // Use the same CLI as npm run dev, on a new loopback port.
  const child=spawn(process.execPath,['tools/dev.mjs','--area',id,'--port','0'],{
    cwd:root,stdio:['pipe','pipe','pipe'],env:{...process.env,NO_COLOR:'1'}
  })
  const closed=once(child,'close')
  let log=''
  const ready=Promise.withResolvers()
  const timer=setTimeout(()=>ready.reject(Error('预览超时 '+log)),30000)
  for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{
    log+=chunk
    const url=log.match(/http:\/\/127\.0\.0\.1:\d+\//)
    if(url)ready.resolve(url[0])
  })
  try{
    const origin=await Promise.race([ready.promise,closed.then(()=>{throw Error('预览异常退出 '+log)})])
    const page=await fetch(origin+id+'/')
    assert.equal(page.status,200)
    const draftPage=await page.text()
    assert.ok(draftPage.includes('data-area="'+id+'"'))
    assert.ok(draftPage.includes('id="qiushi-modules" data-root="../"'),'预览入口应从上一级读取工坊资源')
    const home=await fetch(origin)
    assert.equal(home.status,200)
    const homePage=await home.text()
    assert.ok(!homePage.includes('data-destination="'+id+'"'),'预览不能出现在主页旅行菜单')
    assert.ok(homePage.includes('id="qiushi-modules" data-root="./"'),'主页应从当前目录读取工坊资源')
    assert.equal((await fetch(origin+'areas/'+id+'/src/main.ts')).status,200)
    assert.equal((await fetch(origin+'areas/'+id+'/index.html')).status,404)
  }finally{
    clearTimeout(timer)
    child.kill()
    await closed
  }
}

async function build(listed){
  await run('--import','tsx','tools/build.mjs')
  await run('tools/pack.mjs')
  await run('--import','tsx','tools/analytics-labels.ts')
  const labels=await json(join(temp,'deploy/analytics/labels.json'))
  assert.equal(!!labels.areas[id],listed)
  if(listed){
    assert.equal(labels.areas[id].jobs.walk,'试走')
    assert.deepEqual(labels.areas[id].places,['南门','湖边码头'])
  }
  const {bundle,page}=await readRelease(release)
  assert.ok(!page.includes(marker))
  const files=unzipSync(bundle)
  const catalog=readAreas({root})
  verifySite(files,catalog,root)
  assert.equal(!!files[id+'/index.html'],listed)
  assert.equal(Buffer.from(files['YUQUAN.txt']).includes(marker),listed)
  assert.equal(Object.keys(files).some(f=>f.startsWith('assets/fixture-')),listed)
  assert.equal(Object.values(files).some(f=>Buffer.from(f).includes(marker)),listed)
  assert.equal(Buffer.from(files['index.html']).includes('data-destination="'+id+'"'),listed)
  return {files,page,bundle}
}

async function checkMenu(files,reducedMotion){
  const server=await serveSite(files)
  let browser
  try{
    browser=await startBrowser()
    const page=await browser.newPage({hasTouch:true,viewport:{width:844,height:390},reducedMotion})
    page.setDefaultTimeout(90000)
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    if(initial.home==='yuquan'){
      await page.goto(server.hosted+'#campuses')
      const tile=page.locator('.q-open [data-campus="'+id+'"]')
      await tile.waitFor()
      assert.equal(await tile.evaluate(el=>el.href),server.hosted+id+'/index.html')
      assert.equal(await page.locator('.q-future [data-campus="'+id+'"]').count(),0)
    }
    await page.goto(server.hosted)
    await page.locator('[data-switch-area]').tap()
    await page.locator('[data-area-picker] button').tap()
    assert.equal(await page.locator('[data-area-picker][open]').count(),0)
    if(reducedMotion==='reduce'){
      // Register one destination in the catalogue and verify its actual landing.
      await page.locator('[data-act=start]').tap()
      await page.keyboard.press('y')
      const stops=page.locator('[data-world-area="'+id+'"] [data-world-anchor]')
      await stops.first().waitFor()
      assert.deepEqual(await stops.evaluateAll(nodes=>nodes.map(n=>n.dataset.worldAnchor)),['gate','quay'])
      await stops.nth(1).tap()
      await page.locator('[data-world-depart]').tap()
    }else await chooseArea(page,id,true)
    await page.locator('output').filter({hasText:marker}).waitFor()
    if(reducedMotion==='reduce'){
      assert.equal(await page.locator('output').getAttribute('data-arrival'),'quay')
      assert.equal(await page.locator('output').getAttribute('data-stop'),'1')
      assert.equal(new URL(page.url()).search,'')
    }
    await page.locator('[data-switch-area]').tap()
    await page.evaluate(()=>window.dispatchEvent(new CustomEvent('campus-load-error',{detail:'恢复测试'})))
    await page.locator('[data-boot].error [data-boot-retry]').tap()
    await page.locator('output').filter({hasText:marker}).waitFor()
    assert.equal(await page.locator('dialog[open]').count(),0)
    await chooseArea(page,'zhoushan',true)
    await page.locator('#start[open]').waitFor()
    await chooseArea(page,initial.home,true)
    await page.locator('[data-switch-area]').waitFor()
    assert.equal(await page.locator('html').getAttribute('data-area'),initial.home)
    assert.deepEqual(errors,[])
    console.log('三地切换、取消与触控返回通过',reducedMotion)
  }finally{
    server.close()
    await browser?.close()
  }
}

try{
  // Only copy published source inputs. Node resolves dependencies in the
  // ancestor project, including the matching third-party license.
  const inputs=['package.json','package-lock.json','areas.json','NOTICE.txt','vite.config.ts',
    'tsconfig.json','platform','assets','engine','gameplay','ui','expansions','tools','tests',...initial.areas.map(a=>a.dir)]
  for(const file of inputs)await cp(join(gameDir,file),join(root,file),{recursive:true,filter:async src=>{
    assert.ok(!(await lstat(src)).isSymbolicLink(),'测试输入不能是符号链接 '+src)
    return !src.endsWith('__pycache__')
  }})
  await cp(join(gameDir,'../LICENSE'),join(temp,'LICENSE'))
  await mkdir(join(temp,'deploy/analytics'),{recursive:true})
  for(const dir of ['src','tools','assets','tests'])await mkdir(join(root,draft,dir),{recursive:true})
  const registry=await json(join(root,'areas.json'))
  await write(draft+'/README.md','# 临时区域\n')
  await write(draft+'/NOTICE.txt',marker+'\n')
  await write(draft+'/index.html',[
    '<!doctype html><html lang="zh"><head><meta charset="utf-8"><title>接入演练</title></head>',
    '<body><div data-boot><p data-boot-status>载入中</p><button hidden data-boot-retry>重新载入</button>',
    '<!-- area-links --></div><button hidden data-switch-area></button>',
    '<img src="./assets/fixture.svg" alt=""><output></output>',
    '<script type="module" src="./src/main.ts"></script></body></html>'
  ].join('\n'))
  await write(draft+'/assets/fixture.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><desc>'+marker+' '.repeat(2400)+'</desc></svg>')
  await write(draft+'/src/main.ts',[
    "import {bindSwitcher} from '../../../platform/switcher'",
    "import {consumeArrival} from '../../../gameplay/travel'",
    "import {landingIndex} from '../../../gameplay/campuses'",
    "const anchor=consumeArrival('"+id+"')??''",
    "document.querySelector('output')!.dataset.arrival=anchor",
    "document.querySelector('output')!.dataset.stop=String(landingIndex('"+id+"',anchor))",
    "bindSwitcher(document.querySelector('[data-switch-area]'))",
    "document.querySelector('output')!.value='"+marker+"'",
    "document.querySelector<HTMLElement>('[data-boot]')!.hidden=true",
    "window.dispatchEvent(new Event('campus-ready'))"
  ].join('\n'))
  await write(draft+'/tests/load.test.js',"import test from 'node:test'\ntest('draft',()=>{})\n")
  await write(draft+'/tools/labels.ts',"export const jobs=[{id:'walk',title:'试走'}],places=['南门','湖边码头']\n")
  await preview()
  await run('tools/test-areas.mjs','--area',id)
  await write(draft+'/src/draft.ts','const invalid:string=42')
  await run('tools/check-types.mjs')
  const first=await build(false)
  if(values.keep)await writeFile(join(temp,'baseline.zip'),first.bundle)
  await rm(join(root,draft,'src/draft.ts'))
  console.log('未登记区域可预览与单测，草稿未进入成品或统计字典')
  const extra={id,name:'临时校区',city:'杭州',dispatch:false,vehicles:['bike'],
    anchors:[{id:'gate',name:'南门',index:0},{id:'quay',name:'湖边码头',index:1}]}
  await write('areas.json',JSON.stringify({...registry,published:[...registry.published,extra]}))
  await run('tools/check-types.mjs')
  const added=await build(true)
  assert.ok(added.page.equals(first.page),'注册新区域改变了单文件版')
  if(values.keep)await writeFile(join(temp,'expanded.zip'),added.bundle)
  if(values.browser){
    for(const motion of ['no-preference','reduce'])await checkMenu(added.files,motion)
  }
  console.log('只登记一项后，网页包、菜单、静态资源、署名和词典同步更新，单文件版不变')
  await write('areas.json',JSON.stringify(registry))
  const last=await build(false)
  assert.ok(last.page.equals(first.page),'移除后未恢复原单文件版')
  if(!last.bundle.equals(first.bundle)){
    const names=new Set([...Object.keys(first.files),...Object.keys(last.files)])
    const changed=[...names].filter(name=>!last.files[name]||!first.files[name]||
      !Buffer.from(first.files[name]).equals(last.files[name]))
    assert.fail('移除后未恢复原网页包。差异文件 '+(changed.join(', ')||'ZIP 元数据'))
  }
  console.log('移除登记后，两个成品均与登记前逐字节相同')
}finally{
  assert.equal(dirname(temp),resolve(gameDir))
  if(values.keep)console.log('仅供检查的临时副本',temp)
  else await rm(temp,{recursive:true,force:true,maxRetries:5})
}

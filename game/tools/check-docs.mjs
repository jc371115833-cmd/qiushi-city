import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkLinks,prose} from './doc-links.mjs'
import {JOBS,JOB_TARGET,rideOrder} from '../src/content.ts'
import {CATS,PHOTOS,PLACES,SEALS} from '../src/world/places.ts'
import {portalNames} from '../src/world/streets/perimeter.ts'
import {views} from './views/index.mjs'
import {suites,selectSuites} from './browser-suites.mjs'

const read=file=>readFileSync(file,'utf8')
const sceneryFlags=new Set(['--pair','--terrain','--people','--list','--all','bench'])

// Validate example commands without executing shell text from a contributor.
function checkExamples(file,raw,scripts,checkPath){
  for(const [,cmd] of raw.matchAll(/\bnpm(?:\.cmd)? +run +([\w:.-]+)/g)){
    assert.ok(Object.hasOwn(scripts,cmd),file+' 未定义的 npm 脚本 '+cmd)
  }
  for(const [,script] of raw.matchAll(/\b((?:game\/)?(?:tools|tests)\/[\w./-]+\.(?:mjs|ts|py))\b/g)){
    checkPath(file,script,script.startsWith('game/')?'.':'game')
  }
  for(const [,name] of raw.matchAll(/`([\w.-]+\.test\.ts)`/g))checkPath(file,name,'game/tests')
  for(const [,args] of raw.matchAll(/\bnpm(?:\.cmd)? +run +test:browser +-- +([\w .-]+)/g)){
    if(args.trim()!=='--list')selectSuites(args.trim().split(/ +/))
  }
  for(const [,tool,args] of raw.matchAll(/\bnode +(?:game\/)?tools\/(scenery|arrivals)\.mjs +([\w .-]+)/g)){
    for(const arg of args.trim().split(/ +/)){
      if(tool==='scenery'){
        assert.ok(sceneryFlags.has(arg)||views.has(arg),file+' 未注册的机位或参数 '+arg)
      }else{
        const id=/^(shot)?(0|[1-9]\d*)$/.exec(arg)
        assert.ok(arg==='all'||arg==='album'||(id&&+id[2]<(id[1]?PHOTOS:PLACES).length),file+' 无效的地点或机位 '+arg)
      }
    }
  }
}

export function checkDocs(docs,assets,pkg,checkPath){
  const readme=read('README.md')
  assert.equal(readme.split(/\r?\n/)[0],'# GTA：求是之城')
  assert.ok(readme.includes('v'+pkg.version)&&read('docs/images/badges/version.svg').includes('>v'+pkg.version+'<'),'同步更新 README 和版本徽章')
  assert.ok(read('game/index.html').includes('<title>GTA：求是之城</title>'))

  assert.ok(readme.includes(`完成 ${JOB_TARGET} 项不同的常规委托`),'请核对毕业巡游解锁条件')
  for(const [items,label] of [
    [PLACES,'个地点'],[portalNames,'处校门'],[rideOrder,'种载具'],[JOBS,'项委托'],
    [CATS,'只校园猫'],[SEALS,'枚纪念章'],[PHOTOS,'个取景点']
  ]){
    const expected=items.length+' '+label
    assert.ok(new RegExp('(?<![0-9])'+expected).test(readme),'请核对 README 中的 '+expected)
  }

  const pages=new Map()
  for(const file of docs){
    const raw=read(file)
    checkExamples(file,raw,pkg.scripts,checkPath)
    // AI clients also read plain repo paths and @-imports outside links.
    for(const [,ref] of raw.matchAll(/(?:^|[\s`])((?:docs\/[\w./-]+|AGENTS|CONTRIBUTING|README)\.md)\b/gm)){
      checkPath(file,ref,'.')
    }
    if(file==='CLAUDE.md')for(const [,ref] of raw.matchAll(/^@(\S+\.md)\b/gm))checkPath(file,ref)
    pages.set(file,prose(raw))
  }
  for(const [,ref] of read('game/NOTICE.txt').matchAll(/\/blob\/main\/(docs\/\S+\.md)/g))checkPath('game/NOTICE.txt',ref,'.')

  const testing=pages.get('docs/reference/test-suites.md')
  assert.ok(testing,'缺少浏览器测试组目录')
  const listed=new Set([...testing.matchAll(/^\|[^|\n]+\|\s*`([^`\n]+)`\s*\|/gm)].flatMap(([,names])=>names.split(/\s+/)))
  assert.deepEqual(listed,new Set(suites.keys()),'同步更新测试指南的浏览器组')
  return checkLinks(pages,assets,checkPath)
}

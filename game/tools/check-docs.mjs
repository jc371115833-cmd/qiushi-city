import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {posix as path} from 'node:path'
import {JOBS,JOB_TARGET,rideOrder} from '../src/content.ts'
import {CATS,PHOTOS,PLACES,SEALS} from '../src/world/places.ts'
import {portalNames} from '../src/world/streets/perimeter.ts'
import {views} from './views/index.mjs'
import {suites,selectSuites} from './browser-suites.mjs'

const read=file=>readFileSync(file,'utf8')

// Validate example commands without executing shell text from a contributor.
function checkExamples(file,raw,checkPath){
  for(const [,script] of raw.matchAll(/\b((?:game\/)?(?:tools|tests)\/[\w./-]+\.(?:mjs|ts|py))\b/g)){
    checkPath(file,script,script.startsWith('game/')?'.':'game')
  }
  for(const [,args] of raw.matchAll(/\bnpm(?:\.cmd)? run test:browser -- ([\w -]+)/g)){
    if(args.trim()!=='--list')selectSuites(args.trim().split(/ +/))
  }
  for(const [,args] of raw.matchAll(/\bnode tools\/scenery\.mjs ([\w -]+)/g)){
    for(const name of args.trim().split(/ +/)){
      if(!name.startsWith('--'))assert.ok(views.has(name),file+' 未注册的机位 '+name)
    }
  }
}

export function checkDocs(docs,pkg,checkPath){
  const readme=read('README.md')
  assert.equal(readme.split(/\r?\n/)[0],'# GTA：求是之城')
  assert.ok(readme.includes('v'+pkg.version)&&read('docs/images/version.svg').includes('>v'+pkg.version+'<'),'同步更新 README 和版本徽章')
  assert.ok(read('game/index.html').includes('<title>GTA：求是之城</title>'))

  assert.ok(readme.includes(`完成 ${JOB_TARGET} 项不同的常规委托`),'请核对毕业巡游解锁条件')
  for(const [items,label] of [
    [PLACES,'个地点'],[portalNames,'处校门'],[rideOrder,'种载具'],[JOBS,'项委托'],
    [CATS,'只校园猫'],[SEALS,'枚纪念章'],[PHOTOS,'个取景点']
  ]){
    const expected=items.length+' '+label
    assert.ok(new RegExp('(?<![0-9])'+expected).test(readme),'请核对 README 中的 '+expected)
  }

  let links=0
  for(const file of docs){
    const raw=read(file)
    for(const [,cmd] of raw.matchAll(/\bnpm(?:\.cmd)? run ([\w:-]+)/g)){
      assert.ok(Object.hasOwn(pkg.scripts,cmd),file+' 未定义的 npm 脚本 '+cmd)
    }
    checkExamples(file,raw,checkPath)
    const content=raw.replace(/```[\s\S]*?```/g,'')
    for(const [,url] of content.matchAll(/(?:\]\(|<img\s+src=")([^)"\s]+)/g)){
      if(/^(?:<?https?:|mailto:)/.test(url))continue
      const [local,heading]=decodeURIComponent(url).split('#')
      if(local)checkPath(file,local)
      if(heading){
        const target=local?read(path.join(path.dirname(file),local)):content
        const slugs=[...target.matchAll(/^#{1,6} (.+)$/gm)].map(([,title])=>
          title.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu,'').replaceAll(' ','-'))
        assert.ok(slugs.includes(heading),file+' → '+url)
      }
      links++
    }
  }

  const testing=read('docs/testing.md')
  const listed=new Set([...testing.matchAll(/^\| [^|]+ \| `([a-z ]+)` \| /gm)].flatMap(([,names])=>names.split(' ')))
  assert.deepEqual(listed,new Set(suites.keys()),'同步更新测试指南的浏览器组')
  return links
}

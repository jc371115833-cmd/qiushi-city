import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {checkLinks,prose} from './doc-links.mjs'
import {suites,selectSuites} from './browser-suites.mjs'

const read=file=>readFileSync(file,'utf8')
// Validate example commands without executing shell text from a contributor.
function checkExamples(file,raw,scripts,checkPath,catalog){
  for(const [,cmd] of raw.matchAll(/\bnpm(?:\.cmd)? +run +([\w:.-]+)/g)){
    assert.ok(Object.hasOwn(scripts,cmd),file+' 未定义的 npm 脚本 '+cmd)
  }
  for(const [,script] of raw.matchAll(/(?<![/\w.(])((?:game\/)?(?:areas\/[\w-]+\/)?(?:tools|tests)\/[\w./-]+\.(?:mjs|[jt]s|py))\b/g)){
    checkPath(file,script,script.startsWith('game/')?'.':'game')
  }
  for(const [,name] of raw.matchAll(/`([\w.-]+\.test\.[jt]s)`/g)){
    const targets=['game/tests',...catalog.areas.map(a=>'game/'+a.dir+'/tests')].filter(dir=>existsSync(dir+'/'+name))
    assert.equal(targets.length,1,file+' 请使用准确的测试路径 '+name)
    checkPath(file,name,targets[0])
  }
  for(const [,args] of raw.matchAll(/\bnpm(?:\.cmd)? +run +test:browser +-- +([\w :.-]+)/g)){
    if(args.trim()!=='--list')selectSuites(args.trim().split(/ +/))
  }
}

export function checkDocs(docs,assets,pkg,checkPath,catalog){
  const readme=read('README.md')
  assert.equal(readme.split(/\r?\n/)[0],'# GTA：求是之城')
  assert.ok(readme.includes('v'+pkg.version)&&read('docs/images/badges/version.svg').includes('>v'+pkg.version+'<'),'同步更新 README 和版本徽章')
  const pages=new Map()
  for(const file of docs){
    const raw=read(file)
    checkExamples(file,raw,pkg.scripts,checkPath,catalog)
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
  assert.deepEqual(new Set(selectSuites([...listed])),new Set(suites.keys()),'同步更新测试指南的浏览器组')
  return checkLinks(pages,assets,checkPath)
}

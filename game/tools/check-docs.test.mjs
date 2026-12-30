import test from 'node:test'
import assert from 'node:assert/strict'
import {posix as path} from 'node:path'
import {checkLinks,prose} from './doc-links.mjs'
import {checkDestinations,checkExamples} from './check-docs.mjs'

const badge='docs/images/badges/v(1).svg'
const home='[![版本](docs/images/badges/v(1).svg)](docs/README.md)'
function check(link,extra={},readme=home){
  const pages=new Map(Object.entries({
    'README.md':readme,
    'docs/README.md':'[地图](map/)\n'+link,
    'docs/map/README.md':prose([
      '# 校核', '~~~md', '## 样例', '[链接](missing.md)', '~~~',
      '## API 与地图', '## API 与地图', '`[链接](missing.md)`'
    ].join('\r\n')),
    ...extra
  }))
  return checkLinks(pages,[badge],(file,ref)=>{
    const target=path.join(path.dirname(file),ref).replace(/\/$/,'')
    assert.ok(pages.has(target)||pages.has(target+'/README.md')||target===badge,'无此路径 '+target)
    return target
  })
}

test('nested images, directory indexes, encoded fragments and repeated headings',()=>{
  const link='[一](map/README.md?plain=1#api-与地图) [二](map/#api-%E4%B8%8E地图-1)'
  assert.equal(check(link),5)
  assert.throws(()=>check('[标题](map/#API-与地图)'),/找不到锚点/)
  assert.throws(()=>check('[标题](map/#样例)'),/找不到锚点/)
  assert.throws(()=>check('',{},home.replace('badges','Badges')),/无此路径/)
  assert.throws(()=>check('',{},home.replace('README','readme')),/无此路径/)
})

test('a disconnected cycle or a link in a code sample cannot hide an orphan',()=>{
  assert.throws(()=>check('',{'docs/a.md':'[B](b.md)','docs/b.md':'[A](a.md)'}),/无法到达/)
  assert.throws(()=>check('',{},'[文档](docs/README.md) `![示意]('+badge+')`'),/无法到达/)
  assert.throws(()=>check('',{'.cursor/rules/test.mdc':'[约定](../../missing.md)'}),/无此路径/)
})

test('a map chapter must also be reachable from the map index',()=>{
  const chapter={'docs/map/campus.md':'[回到目录](../README.md)'}
  const link='[地图分册](map/campus.md)'
  assert.throws(()=>check(link,chapter),/docs\/map\/README.md 无法到达/)
  assert.equal(check(link,{...chapter,'docs/map/README.md':'[分册](campus.md)'}),6)
})

test('published travel rows follow the local anchor names and order, including short campus labels',()=>{
  const areas=[
    {id:'a',name:'甲校区',anchors:[{name:'正门'},{name:'图书馆'}]},
    {id:'b',name:'乙国际校区',shortName:'乙',anchors:[{name:'东门'},{name:'图书馆'}]},
  ]
  const guide='| [甲路线](#甲) | 走路 | 正门、图书馆 |\n| [乙国际校区](#乙) | 参观 | 东门、图书馆 |'
  checkDestinations(guide,areas)
  assert.throws(()=>checkDestinations(guide.replace('东门、图书馆','东门'),areas),/b 旅行落点/)
  assert.throws(()=>checkDestinations(guide.replace('正门、图书馆','图书馆、正门'),areas),/a 旅行落点/)
})

test('a link on the home page alone cannot replace the campus handoff in the docs index',()=>{
  const file='game/areas/a/README.md'
  const pages=new Map([
    ['README.md','[文档](docs/README.md) [甲](game/areas/a/)'],
    ['docs/README.md','[地图](map/)'],['docs/map/README.md','# 地图'],[file,'# 甲'],
  ])
  const run=()=>checkLinks(pages,[],(p,url)=>path.join(path.dirname(p),url).replace(/\/$/,''),[file])
  assert.throws(run,/缺少校区交接链接/)
  pages.set('docs/README.md','[地图](map/) [甲](../game/areas/a/)')
  assert.equal(run(),4)
})

test('handoff commands validate campus IDs and nested module test paths',()=>{
  const scripts={dev:'',check:'','test:area':''},catalog={areas:[{id:'yiwu'}]}
  const paths=[]
  const verify=raw=>checkExamples('docs/README.md',raw,scripts,(_,file,base)=>paths.push([base,file]),catalog)
  verify('npm run dev -- --area yiwu --open')
  verify('node --import tsx --test expansions/example/tests/extension.test.ts')
  assert.deepEqual(paths,[['game','expansions/example/tests/extension.test.ts']])
  for(const cmd of ['dev -- --area','check -- --area','test:area --']){
    assert.throws(()=>verify('npm.cmd run '+cmd+' ywiu'),/未登记的校区 ywiu/)
  }
  checkExamples('docs/how-to/add-area.md','npm run test:area -- new-area',scripts,null,catalog)
})

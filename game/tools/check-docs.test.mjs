import test from 'node:test'
import assert from 'node:assert/strict'
import {posix as path} from 'node:path'
import {checkLinks,prose} from './doc-links.mjs'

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

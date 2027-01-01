import {build} from 'vite'
import {readAreas} from './areas.mjs'
import {readSite,verifyPublicCast,verifyPublicText,verifySite} from './site.mjs'
import {releaseDir,single,web,writeRelease} from './release-files.mjs'
import {zipSync,unzipSync} from 'three/examples/jsm/libs/fflate.module.js'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
const tag='<!-- yuquan-after-class / self-contained -->'
// Build independently with all imported binary assets inlined as data: URLs.
// There must be no code splitting or external resources for a file: navigation.
const built=await build({mode:'portable',logLevel:'error',build:{
  write:false,manifest:false,assetsInlineLimit:()=>true,cssCodeSplit:false,modulePreload:false,
  rollupOptions:{output:{inlineDynamicImports:true}}
}})
const parts=built.output
assert.equal(parts.length,3,JSON.stringify(parts.map(p=>p.fileName)))
const js=parts.find(f=>f.type==='chunk')
const css=parts.find(f=>f.fileName.endsWith('.css'))
const html=parts.find(f=>f.fileName==='index.html')
assert.ok(js&&css&&html&&js.isEntry&&!js.imports.length&&!js.dynamicImports.length)
assert.ok(html.source.includes(js.fileName)&&html.source.includes(css.fileName))
const page=html.source
  .replace('<head>','<head>\n  '+tag)
  .replace(/<script\b[^>]*src=[^>]*><\/script>/,()=>'<script type="module">\n'+js.code.replace(/<\/script/gi,'<\\/script')+'\n</script>')
  .replace(/<link\s+rel="stylesheet"[^>]*>/,()=>'<style>'+css.source.replace(/<\/style/gi,'<\\/style')+'</style>')
assert.ok(!page.includes('="./assets/')&&!page.includes('url(./assets/'))
assert.ok(page.includes('data:audio/mpeg;base64,')||page.includes('data:audio/mp3;base64,'))
assert.ok(page.includes('data:image/webp;base64,'))
assert.ok(!page.includes('data-destination="'),'离线版本不能提供在线区域入口')
verifyPublicText(page,single)
const catalog=readAreas()
const files=await readSite('dist')
verifySite(files,catalog)
verifyPublicCast(files)
// Filesystem enumeration differs between Windows and Linux. Fix both entry
// order and ZIP local time so identical site contents produce the same ZIP.
const names=Object.keys(files).sort()
const entries=Object.fromEntries(names.map(name=>[name,new Uint8Array(files[name])]))
const bundle=zipSync(entries,{level:8,mtime:new Date(2000,0,1)})
const verify=unzipSync(bundle)
assert.deepEqual(Object.keys(verify),names)
for(const name of names)assert.deepEqual(entries[name],verify[name])
await writeRelease(releaseDir,page,bundle)
console.log('输出目录',releaseDir)
console.log('单文件 '+single+'   '+(Buffer.byteLength(page)/1048576).toFixed(2)+' MiB')
console.log('网页版 '+web+'   '+(bundle.byteLength/1048576).toFixed(2)+' MiB   '+Object.keys(files).length+' files')

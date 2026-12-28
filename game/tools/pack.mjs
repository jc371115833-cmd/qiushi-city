import {build} from 'vite'
import {readFile} from 'node:fs/promises'
import {releaseDir,single,web,writeRelease} from './release-files.mjs'
import path from 'node:path'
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
const files={}
const manifest=JSON.parse(await readFile('dist/.vite/manifest.json','utf8'))
const entries=['index.html','zhoushan/index.html']
const assets=new Set([...entries,'YUQUAN.txt','yuquan-osm-odbl.json','zhoushan-osm-odbl.json'])
for(const e of Object.values(manifest)){
  assets.add(e.file)
  for(const file of [...e.assets||[],...e.css||[]])assets.add(file)
}
for(const n of assets){
  assert.match(n,/^((zhoushan\/)?index\.html|YUQUAN\.txt|(yuquan|zhoushan)-osm-odbl\.json|assets\/[\w.-]+\.(webp|mp3|js|css|woff2|ttf|jpg|png|glb|svg))$/)
  files[n]=new Uint8Array(await readFile(path.join('dist',n)))
}
for(const entry of entries){
  assert.ok(manifest[entry]?.isEntry,entry)
  assert.ok(new TextDecoder().decode(files[entry]).includes(manifest[entry].file),entry)
}
for(const asset of assets){
  if(!/\.(?:css|js)$/.test(asset))continue
  // Zhoushan also uses unhashed model and texture names as lookup keys.
  const refs=new TextDecoder().decode(files[asset]).match(/(?:[\w-]+\.(?:webp|mp3|woff2|ttf)|[\w-]+-[\w-]{8}\.(?:jpg|png|glb|svg))\b/g)||[]
  for(const n of refs)assert.ok(assets.has('assets/'+n),n+' missing from release')
}
// ZIP stores a local date for every entry. A fixed date keeps identical builds identical.
const bundle=zipSync(files,{level:8,mtime:new Date(2000,0,1)})
const verify=unzipSync(bundle)
for(const n of Object.keys(files))assert.deepEqual(files[n],verify[n])
await writeRelease(releaseDir,page,bundle)
console.log('输出目录',releaseDir)
console.log('单文件 '+single+'   '+(Buffer.byteLength(page)/1048576).toFixed(2)+' MiB')
console.log('网页版 '+web+'   '+(bundle.byteLength/1048576).toFixed(2)+' MiB   '+Object.keys(files).length+' files')

import {build} from 'vite'
import {readFile,writeFile,stat} from 'node:fs/promises'
import path from 'node:path'
import {zipSync,unzipSync} from 'three/examples/jsm/libs/fflate.module.js'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
const single='../求是之城-双击游玩.html'
const web='../求是之城-网页包.zip'
const tag='<!-- yuquan-after-class / self-contained -->'
async function exists(f){try{return (await stat(f)).isFile()}catch(err){if(err.code==='ENOENT')return false;throw err}}
if(await exists(single)){
  if(!(await readFile(single,'utf8')).includes(tag))throw new Error('同名文件不是本项目生成的离线版，请检查 '+single)
}
if(await exists(web)){
  const zip=unzipSync(await readFile(web),{filter:f=>f.name==='YUQUAN.txt'})
  if(!zip['YUQUAN.txt'])throw new Error('同名压缩包不是本项目生成的网页版，请检查 '+web)
}
// Build independently with all imported binary assets inlined as data: URLs.
// There must be no code splitting or external resources for a file: navigation.
const built=await build({logLevel:'error',build:{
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
const notices=await Promise.all(['node_modules/three/LICENSE','src/fonts/brush-lic.txt','src/fonts/race-lic.txt'].map(f=>readFile(f,'utf8')))
await writeFile('dist/YUQUAN.txt',[
  '求是之城 · 玉泉放学后    /    YUQUAN · AFTER CLASS',
  '原创、非官方的校园游戏。地图经过游玩调整，请勿用作现实导航。网页版入口为 index.html，同目录的 assets 需一并保留。双击游玩请使用独立的单文件 HTML。',
  '本游戏无账号系统。成就、任务纪录、装扮与设置通过浏览器本地存储保存。',
  'Map data © OpenStreetMap contributors https://www.openstreetmap.org/copyright',
  'Adapted geographic database included in yuquan-osm-odbl.json under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/',
  'Mapzen Terrain Tiles https://github.com/tilezen/joerd/blob/master/docs/attribution.md • SRTM terrain data courtesy of the U.S. Geological Survey.',
  'Selected material textures © Poly Haven, CC0 https://polyhaven.com/license',
  'Three.js (MIT) • Ma Shan Zheng, Barlow Condensed (SIL OFL 1.1)',...notices
].join('\r\n\r\n'))
const levels=JSON.parse(await readFile('src/data/levels.json','utf8'))
const geo=JSON.parse(await readFile('src/data/yuquan.json','utf8'))
await writeFile('dist/yuquan-osm-odbl.json',JSON.stringify({source:'https://www.openstreetmap.org/copyright',licence:'https://opendatacommons.org/licenses/odbl/1-0/',...geo,levels}))
const files={}
const manifest=JSON.parse(await readFile('dist/.vite/manifest.json','utf8'))
assert.ok(manifest['index.html'].isEntry)
const assets=new Set(['index.html','YUQUAN.txt','yuquan-osm-odbl.json'])
for(const e of Object.values(manifest)){
  assets.add(e.file)
  for(const file of [...e.assets||[],...e.css||[]])assets.add(file)
}
for(const n of assets){
  assert.match(n,/^(index\.html|YUQUAN\.txt|yuquan-osm-odbl\.json|assets\/[\w.-]+\.(webp|mp3|js|css|woff2|ttf))$/)
  files[n]=new Uint8Array(await readFile(path.join('dist',n)))
}
const entrySource=await readFile('dist/index.html','utf8')
assert.ok(entrySource.includes(manifest['index.html'].file))
for(const asset of [manifest['index.html'].file,...manifest['index.html'].css||[]]){
  const refs=(await readFile(path.join('dist',asset),'utf8')).match(/[\w-]+\.(?:webp|mp3|woff2|ttf)\b/g)||[]
  for(const n of refs)assert.ok(assets.has('assets/'+n),n+' missing from release')
}
const bundle=zipSync(files,{level:8})
const verify=unzipSync(bundle)
for(const n of Object.keys(files))assert.deepEqual(files[n],verify[n])
await writeFile(single,page)
await writeFile(web,bundle)
console.log('单文件 '+single+'   '+(Buffer.byteLength(page)/1048576).toFixed(2)+' MiB')
console.log('网页版 '+web+'   '+(bundle.byteLength/1048576).toFixed(2)+' MiB   '+Object.keys(files).length+' files')

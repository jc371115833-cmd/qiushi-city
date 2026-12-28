import {licenceText,mapDatabase} from '../src/distribution.ts'
import {build} from 'vite'
import {lstatSync} from 'node:fs'
import {copyFile,readFile,readdir,unlink,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const {version}=JSON.parse(await readFile('package.json','utf8'))
// Check before Vite empties its output, including Windows junctions.
const dir='dist/assets'
for(const path of ['dist',dir,'dist/zhoushan']){
  const entry=lstatSync(path,{throwIfNoEntry:false})
  assert.ok(!entry||entry.isDirectory(),'构建目录不可指向文件或符号链接 '+path)
}
const {output}=await build()
const current=new Set(output.map(item=>item.fileName))
assert.ok(current.has('index.html')&&current.has('zhoushan/index.html')&&current.has('.vite/manifest.json'))

// Some Windows shared folders keep old hashes after Vite empties dist.
// Only remove obsolete generated assets. Never follow a directory symlink.
for(const path of ['dist',dir])assert.ok(lstatSync(path).isDirectory(),path)
for(const entry of await readdir(dir,{withFileTypes:true})){
  if(!entry.isFile()||current.has('assets/'+entry.name))continue
  if(/^[\w-]+-[\w-]{8}\.(?:js|css|ttf|woff2|webp|mp3|jpg|png|glb|svg)$/.test(entry.name))await unlink(dir+'/'+entry.name)
}

// The web build is distributable on its own, even without the offline ZIP.
const notices=await Promise.all(['NOTICE.txt','../LICENSE','node_modules/three/LICENSE','src/fonts/brush-lic.txt','src/fonts/race-lic.txt'].map(f=>readFile(f,'utf8')))
await writeFile('dist/YUQUAN.txt',licenceText(version,notices))
const levels=JSON.parse(await readFile('src/data/levels.json','utf8'))
const geo=JSON.parse(await readFile('src/data/yuquan.json','utf8'))
await writeFile('dist/yuquan-osm-odbl.json',mapDatabase(geo,levels))
await copyFile('zhoushan/src/osm.json','dist/zhoushan-osm-odbl.json')

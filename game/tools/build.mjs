import {build} from 'vite'
import {lstat,readFile,readdir,unlink,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const {version}=JSON.parse(await readFile('package.json','utf8'))
const {output}=await build()
const current=new Set(output.map(item=>item.fileName))
assert.ok(current.has('index.html')&&current.has('.vite/manifest.json'))

// Some Windows shared folders keep old hashes after Vite empties dist.
// Only remove obsolete generated assets. Never follow a directory symlink.
const dir='dist/assets'
for(const path of ['dist',dir])assert.ok((await lstat(path)).isDirectory(),path)
for(const entry of await readdir(dir,{withFileTypes:true})){
  if(!entry.isFile()||current.has('assets/'+entry.name))continue
  if(/^[\w-]+-[\w-]{8}\.(?:js|css|ttf|woff2|webp|mp3)$/.test(entry.name))await unlink(dir+'/'+entry.name)
}

// The web build is distributable on its own, even without the offline ZIP.
const notices=await Promise.all(['node_modules/three/LICENSE','src/fonts/brush-lic.txt','src/fonts/race-lic.txt'].map(f=>readFile(f,'utf8')))
await writeFile('dist/YUQUAN.txt',[
  'GTA：求是之城    /    YUQUAN · AFTER CLASS    /    '+version,
  '原创、非官方的校园游戏。地图经过游玩调整，请勿用作现实导航。网页版入口为 index.html，同目录的 assets 需一并保留。双击游玩请使用独立的单文件 HTML。',
  '本游戏无账号系统。成就、任务纪录、装扮与设置通过浏览器本地存储保存。',
  'Map data © OpenStreetMap contributors https://www.openstreetmap.org/copyright',
  'Adapted geographic database included in yuquan-osm-odbl.json under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/',
  'Mapzen Terrain Tiles https://github.com/tilezen/joerd/blob/master/docs/attribution.md • SRTM terrain data courtesy of the U.S. Geological Survey.',
  'Selected material textures © Poly Haven, CC0 https://polyhaven.com/license',
  '《放学路上》《最后一圈》《散场前再来一首》和校园环境声由 Sound 为本游戏生成。',
  'Three.js (MIT) • Ma Shan Zheng, Barlow Condensed (SIL OFL 1.1)',...notices
].join('\r\n\r\n'))
const levels=JSON.parse(await readFile('src/data/levels.json','utf8'))
const geo=JSON.parse(await readFile('src/data/yuquan.json','utf8'))
await writeFile('dist/yuquan-osm-odbl.json',JSON.stringify({source:'https://www.openstreetmap.org/copyright',licence:'https://opendatacommons.org/licenses/odbl/1-0/',...geo,levels}))

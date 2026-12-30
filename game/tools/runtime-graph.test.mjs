import assert from 'node:assert/strict'
import test from 'node:test'
import {references,checkBoundary,checkConnections} from './runtime-graph.mjs'

test('校园全局快捷键要走公共路由，组件焦点和工具不受限制',()=>{
  const file='game/areas/example/src/main.ts'
  for(const scope of ['window.','document.','globalThis.','']){
    assert.throws(()=>references(file,scope+"addEventListener('keydown',act)"),/bindPlayKeys/)
  }
  assert.deepEqual(references(file,"panel.addEventListener('keydown',act)"),[])
  assert.deepEqual(references(file,"bindScopedKeys(playing,act)"),[])
})

test('runtime classes, dynamic imports, types, globs, styles and optional imports stay visible',()=>{
  const refs=references('map.ts',[
    "import '../models/style.css'",
    "import type {Car} from './vehicle'",
    "type Pause=import('./pause').Pause",
    "const files=import.meta.glob('../assets/*.png')",
    "const model=()=>import('./lazy')",
    "export {type World} from './world'",
    "const u=new URL('./gate.svg',import.meta.url)"
  ].join('\n'))
  assert.deepEqual(refs.map(r=>r.ref),['../models/style.css','./vehicle','./pause','../assets/*.png','./lazy','./world','./gate.svg'])
  assert.deepEqual(refs.map(r=>r.type),[false,true,true,false,false,true,false])
  assert.ok(refs[3].glob)
  assert.throws(()=>references('map.js','import(name)'),/字面量/)
  assert.throws(()=>references('map.js',"import './a'; import './a'"),/重复/)
  assert.equal(references('style.css',"p{background:url('../assets/hi.jpg')}")[0].ref,'../assets/hi.jpg')
})

test('no platform-to-area, sibling, test fixture or tool dependencies at runtime',()=>{
  const a='game/areas/east/src/main.js',b='game/areas/west/src/main.ts',platform='game/platform/viewport.ts'
  checkBoundary(a,'game/areas/east/assets/x.png')
  checkBoundary(a,platform)
  checkBoundary(platform,'game/platform/storage.ts')
  for(const [file,ref] of [[a,b],[platform,a],[a,'game/areas/east/tests/demo.ts'],[a,'game/tools/x.mjs']]){
    assert.throws(()=>checkBoundary(file,ref),/禁止/)
  }
})

test('a type cycle is harmless, unused types and unused assets are still detected',()=>{
  const graph=new Map([
    ['entry',[{dest:'scene'}]],['scene',[{dest:'entry',type:true},{dest:'hill.webp'}]],['hill.webp',[]]
  ])
  const check=()=>checkConnections(graph,['entry'])
  assert.equal(check(),3)
  graph.get('scene')[0].type=false
  assert.throws(check,/循环依赖/)
  graph.get('scene')[0].type=true
  graph.set('spare.svg',[])
  assert.throws(check,/未从入口/)
  graph.delete('spare.svg')
  graph.set('a',[{dest:'b',type:true}])
  graph.set('b',[{dest:'a',type:true}])
  assert.throws(check,/未从入口/)
  graph.delete('hill.webp')
  assert.throws(check,/找不到运行文件/)
})

test('area entries assemble the shared layers without leaking area data upstream',()=>{
  const area='game/areas/east/src/main.js'
  const layers=['game/assets/catalog.js','game/platform/viewport.ts','game/engine/controls.ts',
    'game/gameplay/profile.ts','game/ui/world.ts']
  for(const [i,file] of layers.entries()){
    checkBoundary(area,file)
    assert.throws(()=>checkBoundary(file,area),/禁止/)
    for(const [j,destination] of layers.entries()){
      if(i>=j)checkBoundary(file,destination)
      else assert.throws(()=>checkBoundary(file,destination),/禁止/)
    }
  }
})

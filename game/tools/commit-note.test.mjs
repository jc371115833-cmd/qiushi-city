import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {draft,validateNote} from './commit-note.mjs'

const files=['game/src/places.ts','game/tests/map.test.ts']
const note=[
  'fix(map): 调整示例地标的传送方向','',
  '## 目的','调整传送后的视角，避免遮挡街口。','',
  '## 改动','- `game/src/places.ts` 修正朝向，使镜头避开树冠。',
  '- `game/tests/map.test.ts` 验证落脚点没有障碍。','',
  '## 验证','运行示例回归，完成两种朝向的断言。','',
  '## 风险与回退','视角变化可能影响拍照，必要时撤回角度调整。','',
  'AI-Assisted: Codex',''
].join('\n')
const errors=(msg,expected=files)=>validateNote(msg,expected).join('\n')
test('complete notes work on Windows and Unix and can document human contributions',()=>{
  assert.equal(errors(note),'')
  assert.equal(errors(note.replaceAll('\n','\r\n').replace('Codex','none')),'')
})
test('a draft lists the real staged files, including non-ASCII names, but cannot be committed as is',()=>{
  const paths=[...files,'game/地图校核.md']
  const text=draft(paths)
  for(const p of paths)assert.ok(text.includes(p))
  assert.match(errors(text,paths),/占位/)
  const notes=validateNote(text,paths)
  assert.equal(notes.length,new Set(notes).size)
  assert.match(errors(note,paths),/地图校核/)
})
test('missing sections, an invalid title or missing attribution are rejected',()=>{
  for(const key of ['目的','改动','验证','风险与回退']){
    assert.ok(errors(note.replace('## '+key,'ignored')).includes(key))
  }
  assert.match(errors(note.replace('fix(map):','wip')),/第一行/)
  assert.match(errors(note.replace('AI-Assisted: Codex','')),/AI-Assisted/)
  assert.match(errors(note.replace('AI-Assisted: Codex','AI-Assisted: TODO')),/AI-Assisted/)
})
test('an unrelated mention in validation, a bare path or a parent folder cannot hide a missing file',()=>{
  assert.match(errors(note.replace('game/src/places.ts','game/src/').replace('示例回归','`game/src/places.ts`')),/places\.ts/)
  assert.match(errors(note.replace('修正朝向，使镜头避开树冠。','')),/不能只列文件名/)
  assert.match(errors(note,[...files,'game/src/old.ts']),/old\.ts/)
  assert.match(errors(note,[]),/没有可说明/)
})
test('a large import permits an explicit directory, never a similarly prefixed sibling',()=>{
  const paths=Array.from({length:8},(_,i)=>'game/src/'+i+'.ts')
  const msg=note.replace('game/src/places.ts','game/src/')
  assert.equal(errors(msg,paths),'')
  assert.match(errors(msg,[...paths,'game/src2/extra.ts']),/extra\.ts/)
})

test('the example in the AI guide names real files and passes the same checks as a commit',()=>{
  const root=new URL('../../',import.meta.url)
  const guide=readFileSync(new URL('docs/how-to/develop-with-ai.md',root),'utf8')
  const example=guide.match(/^```text\r?\n([^\n]+: [^\n]+\r?\n\r?\n## 目的[\s\S]*?)^```/m)?.[1]
  assert.ok(example,'缺少完整的提交范例')
  const paths=[...example.matchAll(/`(game\/[^`\n]+)`/g)].map(([,file])=>file)
  for(const path of paths)assert.ok(existsSync(new URL(path,root)),path)
  assert.deepEqual(validateNote(example,paths),[])
})

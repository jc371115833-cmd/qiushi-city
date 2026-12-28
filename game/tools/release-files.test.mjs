import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,readFile,readdir,rm,symlink,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {single,web,readRelease,writeRelease} from './release-files.mjs'

async function fixture(t){
  const root=await mkdtemp(join(tmpdir(),'yuquan-pack-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  return join(root,'release')
}
const zip=Buffer.from([0,1,2,255])

test('both deliverables can be verified and rebuilt without touching legacy files',async t=>{
  const dir=await fixture(t)
  const legacy=join(dir,'..',single)
  await writeFile(legacy,'frozen')
  await writeRelease(dir,'离线网页',zip)
  await writeRelease(dir,'updated',zip)
  const {page,bundle}=await readRelease(dir)
  assert.equal(page.toString(),'updated')
  assert.deepEqual(bundle,zip)
  assert.equal((await readdir(dir)).length,3)
  assert.equal(await readFile(legacy,'utf8'),'frozen')
})

test('no replacement if a previous file was edited or only one target exists',async t=>{
  const dir=await fixture(t)
  await mkdir(dir)
  await writeFile(join(dir,web),'other')
  await assert.rejects(writeRelease(dir,'new',zip),/同名文件/)
  assert.deepEqual(await readdir(dir),[web])
  assert.equal(await readFile(join(dir,web),'utf8'),'other')
  const ready=await fixture(t)
  await writeRelease(ready,'original',zip)
  await writeFile(join(ready,web),'modified')
  await assert.rejects(readRelease(ready),/清单不一致/)
  await assert.rejects(writeRelease(ready,'new',zip),/清单不一致/)
  assert.equal(await readFile(join(ready,single),'utf8'),'original')
})

test('a directory link cannot redirect a build',async t=>{
  const dir=await fixture(t)
  const other=join(dir,'..','elsewhere')
  await mkdir(other)
  await symlink(other,dir,process.platform==='win32'?'junction':'dir')
  await assert.rejects(writeRelease(dir,'new',zip),/符号链接/)
  assert.deepEqual(await readdir(other),[])
})

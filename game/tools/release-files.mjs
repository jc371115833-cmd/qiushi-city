import {createHash,randomUUID} from 'node:crypto'
import {lstat,mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

export const releaseDir=fileURLToPath(new URL('../../release/',import.meta.url)).replace(/[\\/]$/,'')
export const single='求是之城-双击游玩.html'
export const web='求是之城-网页包.zip'
const sums='SHA256SUMS.txt'

async function entry(file){
  try{return await lstat(file)}
  catch(error){if(error.code!=='ENOENT')throw error}
}

function manifest(page,bundle){
  return [[single,page],[web,bundle]].map(([name,data])=>
    createHash('sha256').update(data).digest('hex')+'  '+name+'\n').join('')
}

export async function readRelease(dir){
  assert.ok((await lstat(dir)).isDirectory(),'打包目录不可指向符号链接')
  const [page,bundle,hashes]=await Promise.all([single,web,sums].map(async name=>{
    const path=join(dir,name)
    assert.ok((await lstat(path)).isFile(),'打包目标必须是普通文件 '+name)
    return readFile(path)
  }))
  assert.equal(hashes.toString('utf8'),manifest(page,bundle),'部署文件与校验清单不一致')
  return {page,bundle}
}

// Never truncate a good build while Vite is compiling. Preflight the whole
// set before replacing anything. Publish the checksums last so a partial
// replacement can always be detected by the next build or test.
export async function writeRelease(dir,page,bundle){
  const folder=await entry(dir)
  if(folder)assert.ok(folder.isDirectory(),'打包目录不可指向文件或符号链接')
  else await mkdir(dir)
  const output=[[single,page],[web,bundle],[sums,manifest(page,bundle)]]
  const prior=await Promise.all(output.map(([name])=>entry(join(dir,name))))
  if(prior.some(Boolean)){
    assert.ok(prior.every(Boolean),'打包目录已有同名文件，先将原文件移至备份目录')
    await readRelease(dir)
  }
  const token=randomUUID()
  for(const [name,data] of output){
    const staging=join(dir,'.'+token+'.tmp')
    try{
      await writeFile(staging,data,{flag:'wx'})
      await rename(staging,join(dir,name))
    }finally{
      await rm(staging,{force:true})
    }
  }
  await readRelease(dir)
}

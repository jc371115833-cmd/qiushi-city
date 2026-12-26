// Repository-local contribution helper. No npm install, network or auto-commit.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,realpathSync,writeFileSync} from 'node:fs'
import {resolve,relative,basename} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../',import.meta.url))
const invoke=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024})
const splitPaths=value=>value.split('\0').filter(Boolean)
const sections=['目的','改动','验证','风险与回退']
const types='feat|fix|perf|refactor|test|docs|chore|build|ci|style|revert'
const subject=new RegExp('^('+types+')(\\([\\w./-]+\\))?!?: \\S.{2,}$','u')
const empty=/待填写|待补充|请填写|请替换|TODO|\bTBD\b|<[^>]*待[^>]*>|^[.\s…_-]+$/iu
const code=/`([^`\r\n]+)`/g
const meaningful=s=>s.replace(code,'').replace(/[\s\p{P}]/gu,'').length>=4&&!empty.test(s)
export function draft(paths){
  return [
    'fix(scope): 待填写本次可观察的变化','',
    '## 目的','待填写问题、触发条件及对玩家或开发者的影响。','',
    '## 改动',...paths.map(p=>'- `'+p+'` 待填写具体修改、原因与关联影响。'),'',
    '## 验证','待填写实际执行的命令、测试结果、未测项与原因。','',
    '## 风险与回退','待填写兼容性、已知风险和撤销方案。','',
    'AI-Assisted: 待填写实际工具名，纯人工填 none',''
  ].join('\n')
}

// Check the actual paths in the index/commit rather than a list supplied
// by a contributor. A rename covers both names. Keep large imports readable.
export function validateNote(msg,paths){
  const problems=[]
  const lines=msg.replace(/\r\n?/g,'\n').trim().split('\n')
  if(!subject.test(lines[0])||lines[0].length>90||empty.test(lines[0]))
    problems.push('第一行按 fix(map): 修复八舍坡顶落脚点 的形式写，限 90 字符')
  if(lines[1]?.trim()!=='')problems.push('标题和正文之间留一个空行')
  const trailers=lines.filter(line=>line.startsWith('AI-Assisted:'))
  const last=lines.at(-1)||''
  if(trailers.length!==1||!/^AI-Assisted: \S.*$/u.test(last)||empty.test(last))
    problems.push('末行注明 AI-Assisted: 工具名，纯人工填 none')
  const body=new Map()
  let current=''
  for(const line of lines.slice(2,-1)){
    const title=/^## (.+?)\s*$/.exec(line)
    if(title){
      current=title[1]
      if(body.has(current))problems.push('重复小节 '+current)
      body.set(current,[])
    }else if(current)body.get(current).push(line)
  }
  for(const name of sections){
    const text=(body.get(name)||[]).join('\n').trim()
    if(!meaningful(text))problems.push('补全「'+name+'」，删除占位符并写出具体内容')
  }
  const covered=new Set()
  for(const line of body.get('改动')||[]){
    if(!line.trim())continue
    const refs=Array.from(line.matchAll(code),m=>m[1])
    if(!refs.length)continue
    if(!meaningful(line)){problems.push('请说明改了什么，不能只列文件名');continue}
    for(const ref of refs){
      if(paths.includes(ref)){covered.add(ref);continue}
      if(!ref.endsWith('/')||ref.startsWith('/')||ref.includes('..'))continue
      const matches=paths.filter(p=>p.startsWith(ref))
      if(matches.length>=8||paths.length>=50)for(const p of matches)covered.add(p)
    }
  }
  const missing=paths.filter(p=>!covered.has(p))
  if(missing.length)problems.push('「改动」缺少路径或说明（文件名用反引号）\n'+missing.map(p=>'  '+p).join('\n'))
  if(!paths.length)problems.push('没有可说明的文件变更')
  return [...new Set(problems)]
}

function check(msg,paths,context){
  const errors=validateNote(msg,paths)
  if(errors.length)throw Error(context+' 未通过\n'+errors.map(v=>'• '+v).join('\n'))
  console.log(context+' 说明完整，覆盖 '+paths.length+' 个变更路径')
}
function checkHistory(base,tip){
  if(![base,tip].every(v=>/^[a-f0-9]{40}$/i.test(v)))throw Error('range 需要两个完整的 Git 提交编号')
  const selection=/^0+$/.test(base)?tip:base+'..'+tip
  const ids=invoke('rev-list','--no-merges','--reverse',selection).trim().split('\n').filter(Boolean)
  for(const id of ids){
    const files=splitPaths(invoke('diff-tree','--root','--no-commit-id','--no-renames','--name-only','-r','-z',id))
    check(invoke('show','--no-patch','--format=%B',id),files,id.slice(0,8))
  }
}
function main([cmd,file,tip]){
  if(realpathSync(invoke('rev-parse','--show-toplevel').trim())!==realpathSync(root))
    throw Error('Git 根目录与游戏项目目录不同，请确认所在仓库')
  if(cmd==='range')return checkHistory(file,tip)
  if(!['draft','path','check','hook'].includes(cmd))throw Error('用法：commit-note.mjs draft | path | check [文件] | range 基线SHA 末次SHA')
  if(cmd==='hook'&&existsSync(resolve(root,invoke('rev-parse','--git-path','MERGE_HEAD').trim())))return
  const files=splitPaths(invoke('diff','--cached','--name-only','--no-renames','-z'))
  if(!files.length)throw Error('请先按路径暂存本次变更')
  if(files.some(p=>/[`\r\n]/.test(p)))throw Error('文件名含换行或反引号，请先改名')
  const raw=invoke('diff','--cached','--raw','--no-abbrev','--no-renames','-z')
  const stamp=createHash('sha256').update(raw).digest('hex').slice(0,16)
  const where=resolve(root,invoke('rev-parse','--git-path','qiushi-'+stamp+'.md').trim())
  const local=relative(process.cwd(),where)
  if(cmd==='path'){console.log(local);return}
  invoke('diff','--cached','--check')
  if(cmd==='draft'){
    invoke('status','--short','--branch')
    if(!existsSync(where))writeFileSync(where,draft(files),{encoding:'utf8',flag:'wx'})
    console.log('当前暂存区对应的说明草稿（保留已编辑内容）\n'+local)
    return
  }
  const path=file?resolve(file):where
  if(cmd==='check'&&file&&/^qiushi-[0-9a-f]{16}\.md$/i.test(basename(path))&&path!==where)
    throw Error('这是旧暂存区的草稿。请执行 draft 并按最新差异更新说明。')
  if(!existsSync(path))throw Error('没有与当前暂存内容匹配的说明。请执行 draft，变更暂存内容后请重新核对。')
  check(readFileSync(path,'utf8'),files,'提交前检查')
}
if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))){
  try{main(process.argv.slice(2))}catch(err){
    console.error(err.stdout||err.message)
    process.exitCode=1
  }
}

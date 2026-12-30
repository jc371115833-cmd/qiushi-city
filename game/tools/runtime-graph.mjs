import assert from 'node:assert/strict'
import {existsSync,globSync,readFileSync} from 'node:fs'
import {posix as path} from 'node:path'
import ts from 'typescript'

const areaOf=file=>/^game\/areas\/([^/]+)\//.exec(file)?.[1]

// Application composition lives in the area entries. Every shared layer
// can use its own code and the lower layers, never a map or its assets.
export const layers=['assets','platform','engine','gameplay','ui']
const rank=file=>layers.indexOf(file.split('/')[1])
export function checkBoundary(file,target){
  // One read-only public catalogue. Never expose a whole area to a shared layer.
  if(file==='game/gameplay/campuses.ts'&&target==='game/areas.json')return
  const expansion=/^game\/expansions\/([\w-]+)\//.exec(file)
  const optional=/^game\/expansions\/([\w-]+)\//.exec(target)
  if(optional){
    if(expansion?.[1]===optional[1]&&!target.includes('/tests/'))return
    const entry={'game/ui/workshop/flight.ts':'lingxiao','game/engine/avatar/hazumi.ts':'hazumi',
      'game/engine/avatar/guests.ts':'characters'}[file]
    if(entry===optional[1]&&/\/index(?:\.ts)?$/.test(target))return
  }
  if(expansion&&rank(target)>=0&&target.startsWith('game/'))return
  const level=rank(target)
  if(level>=0&&target.startsWith('game/')&&(areaOf(file)||level<=rank(file)))return
  const id=areaOf(file)
  assert.ok(id&&areaOf(target)===id&&/^game\/areas\/[^/]+\/(?:src|assets)\//.test(target),
    '禁止跨区域或引入非运行文件 '+file+' → '+target)
}

// Include dynamic and side-effect imports. Type-only imports obey the same
// boundaries, but do not execute code and therefore cannot form a runtime cycle.
export function references(file,code,{tool=false}={}){
  const refs=[]
  const add=(ref,type=false,glob=false)=>{if(ref!==undefined)refs.push({ref,type,glob})}
  if(file.endsWith('.html')){
    for(const [,ref] of code.matchAll(/<(?:img|link|script|source|audio)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/g)){
      if(!ref.startsWith('data:'))add(ref)
    }
    return refs
  }
  if(file.endsWith('.css')){
    for(const [,ref] of code.matchAll(/(?:url\(\s*|@import\s+)["']?([^'"\s)]+)/g)){
      if(!ref.startsWith('data:')&&!ref.startsWith('#'))add(ref)
    }
    return refs
  }
  if(!/\.(?:[jt]s|mjs)$/.test(file))return refs
  const tree=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,true)
  assert.equal(tree.parseDiagnostics.length,0,file+' 语法错误')
  const imported=new Set()
  const literal=expr=>{
    if(tool&&(!expr||!ts.isStringLiteralLike(expr)))return undefined
    assert.ok(expr&&ts.isStringLiteralLike(expr),file+' 动态路径须使用字符串字面量')
    return expr.text
  }
  function visit(node){
    if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier){
      const ref=literal(node.moduleSpecifier)
      if(ts.isImportDeclaration(node)){
        assert.ok(!imported.has(ref),file+' 重复导入 '+ref)
        imported.add(ref)
      }
      const clause=node.importClause
      const named=clause?.namedBindings?.elements??node.exportClause?.elements
      add(ref,!!(node.isTypeOnly||clause?.isTypeOnly||(!clause?.name&&named?.length&&named.every(e=>e.isTypeOnly))))
    }else if(ts.isImportTypeNode(node)&&ts.isLiteralTypeNode(node.argument)){
      add(literal(node.argument.literal),true)
    }else if(ts.isCallExpression(node)){
      if(!tool&&file.startsWith('game/areas/')&&node.arguments[0]?.text==='keydown'&&
        /^(?:(?:document|window|globalThis)\.)?addEventListener$/.test(node.expression.getText(tree))){
        assert.fail(file+' 请通过 bindPlayKeys 路由游戏输入，或通过 bindScopedKeys 限定活动按键')
      }
      if(node.expression.kind===ts.SyntaxKind.ImportKeyword)add(literal(node.arguments[0]))
      if(node.expression.getText(tree)==='import.meta.glob')add(literal(node.arguments[0]),false,true)
    }else if(ts.isNewExpression(node)&&node.expression.getText(tree)==='URL'&&node.arguments?.[1]?.getText(tree)==='import.meta.url'){
      add(literal(node.arguments[0]))
    }
    ts.forEachChild(node,visit)
  }
  visit(tree)
  return refs
}

export function checkGraph(files,entries,dependencies,checkPath){
  const graph=new Map()
  for(const file of files){
    if(/\.md$/i.test(file))continue
    if(!/\.(?:[jt]s|mjs|css|html)$/.test(file)){
      graph.set(file,[])
      continue
    }
    const edges=[]
    for(const {ref,type,glob} of references(file,readFileSync(file,'utf8'))){
      if(!ref.startsWith('.')&&!ref.startsWith('/')){
        assert.ok(!ref.split('/').includes('..')&&!ref.includes('\\')&&
          dependencies.some(pkg=>ref===pkg||ref.startsWith(pkg+'/')),file+' 未批准的依赖 '+ref)
        continue
      }
      const clean=ref.split('?')[0]
      assert.ok(!clean.includes('\\')&&!clean.startsWith('//'),file+' 非法路径 '+clean)
      const dir=path.dirname(file)
      const resolved=clean.startsWith('/')?'game'+clean:path.join(dir,clean)
      checkBoundary(file,path.normalize(resolved))
      const paths=glob?globSync(clean,{cwd:dir}).map(f=>f.replaceAll('\\','/')):[clean]
      assert.ok(paths.length,file+' 没有匹配资源 '+clean)
      for(let refPath of paths){
        if(!path.extname(refPath))refPath+=existsSync(resolved+'.ts')?'.ts':'.js'
        const dest=checkPath(file,refPath)
        checkBoundary(file,dest)
        edges.push({dest,type})
      }
    }
    graph.set(file,edges)
  }
  return checkConnections(graph,entries)
}

// Reachability includes type-only edges. Cycle detection only follows the
// executable graph so that A importing B's type and B calling A is supported.
export function checkConnections(graph,entries){
  const reachable=new Set(entries)
  for(const file of reachable){
    assert.ok(graph.has(file),'找不到运行文件 '+file)
    for(const {dest} of graph.get(file))reachable.add(dest)
  }
  const missing=[...graph.keys()].filter(file=>!reachable.has(file))
  assert.deepEqual(missing,[],'未从入口引用的模块或资源')
  const done=new Set(),stack=[]
  function visit(file){
    if(stack.includes(file))throw Error('运行时循环依赖 '+[...stack.slice(stack.indexOf(file)),file].join(' → '))
    if(done.has(file))return
    stack.push(file)
    for(const {dest,type} of graph.get(file))if(!type)visit(dest)
    stack.pop()
    done.add(file)
  }
  for(const entry of entries)visit(entry)
  return reachable.size
}

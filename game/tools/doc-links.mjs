import assert from 'node:assert/strict'

// Commands in examples are checked separately. A sample commit can contain
// Markdown headings and links that won't exist in the rendered guide.
export function prose(raw){
  let fence
  return raw.split(/\r?\n/).filter(line=>{
    if(fence){
      if(fence.test(line))fence=null
      return false
    }
    const mark=line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1]
    if(!mark)return true
    fence=new RegExp('^ {0,3}'+mark[0]+'{'+mark.length+',}\\s*$')
    return false
  }).join('\n').replace(/<!--[\s\S]*?-->/g,'')
}

function anchors(content){
  const ids=new Set()
  for(const [,title] of content.matchAll(/^ {0,3}#{1,6}[ \t]+(.+)$/gm)){
    const base=title.trim().replace(/\s+#+$/,'').replace(/\[([^\]]*)\]\([^)]+\)/g,'$1')
      .toLowerCase().replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').replaceAll(' ','-')
    let id=base
    for(let i=1;ids.has(id);i++)id=base+'-'+i
    ids.add(id)
  }
  for(const [,id] of content.matchAll(/<a\b[^>]*?\b(?:id|name)=["']([^"']+)["']/gi))ids.add(id)
  return ids
}

function* destinations(content){
  const text=content.replace(/(`+)[^`\n]*?\1/g,'')
  // Start at ]( so both the image and the enclosing link are checked.
  for(const [,angle,url] of text.matchAll(/(?:\]\(|^ {0,3}\[[^\]\n]+\]:)\s*(?:<([^>\n]+)>|((?:[^\s()]|\([^()\s]*\))+))/gm)){
    yield angle??url
  }
  for(const [,url] of text.matchAll(/<(?:a|img)\b[^>]*?\b(?:href|src)\s*=\s*["']([^"']+)["']/gi))yield url
}

export function checkLinks(pages,assets,checkPath,handoffs=[]){
  const ids=new Map(),edges=new Map()
  for(const [file,content] of pages)ids.set(file,anchors(content))
  let links=0
  for(const [file,content] of pages){
    const targets=new Set()
    edges.set(file,targets)
    for(const url of destinations(content)){
      if(/^(?:https?:|mailto:|\/\/)/i.test(url))continue
      const [ref,fragment]=url.split('#',2)
      const local=decodeURIComponent(ref.split('?')[0])
      assert.ok(!local.startsWith('/')&&!local.includes('\\'),file+' 请使用相对路径 '+url)
      let target=local?checkPath(file,local):file
      if(target==='.')target='README.md'
      else if(pages.has(target+'/README.md'))target+='/README.md'
      if(fragment)assert.ok(ids.get(target)?.has(decodeURIComponent(fragment)),file+' 找不到锚点 '+url)
      targets.add(target)
      links++
    }
  }

  const index=edges.get('docs/README.md')
  for(const file of handoffs)assert.ok(index?.has(file),'docs/README.md 缺少校区交接链接 '+file)

  function reachable(folder,required){
    const start=folder+'README.md'
    assert.ok(pages.has(start),'缺少目录页 '+start)
    const seen=new Set([start])
    for(const file of seen){
      for(const next of edges.get(file)??[])if(next.startsWith(folder))seen.add(next)
    }
    assert.deepEqual(required.filter(f=>!seen.has(f)),[],start+' 无法到达以下文件')
  }
  // Platform templates and assistant instructions can have their own entry.
  const publicPages=[...pages.keys()].filter(f=>!f.startsWith('.')&&f!=='CLAUDE.md')
  reachable('',[...publicPages,...assets])
  for(const folder of ['docs/','docs/map/'])reachable(folder,publicPages.filter(f=>f.startsWith(folder)))
  return links
}

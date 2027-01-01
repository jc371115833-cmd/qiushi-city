export interface Exposure {
  area:string
  campus:string
  name:string
  time:string
  blossom?:boolean
  series?:string
  english?:boolean
}

export function photoFilename({campus,name,time,english}:Exposure,postcard:boolean){
  const prefix=english?'Qiushi City':'求是之城'
  const title=`${prefix}-${campus}-${name}-${time.replace(':','')}`
  return title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')+(postcard?(english?'-postcard.jpg':'-明信片.jpg'):'.png')
}

// Sharing is optional even on devices that can share plain links. Probe the
// actual JPEG, without a second canvas read or any request to a remote server.
export function shareableCard(shot:Exposure,preview:string,host:Partial<Pick<Navigator,'share'|'canShare'>>=navigator){
  const prefix='data:image/jpeg;base64,'
  if(!preview.startsWith(prefix))return
  try{
    const send=host.share?.bind(host)
    if(!send||!host.canShare)return
    const data=atob(preview.slice(prefix.length))
    const bytes=new Uint8Array(data.length)
    for(let i=0;i<bytes.length;i++)bytes[i]=data.charCodeAt(i)
    const files=[new File([bytes],photoFilename(shot,true),{type:'image/jpeg'})]
    if(host.canShare({files}))return ()=>send({files})
  }catch{
    // Some embedded browsers advertise the API but reject file probes.
  }
  return undefined
}

// Read the canvas in the same render frame, before WebGL discards its backbuffer.
// Keep one lossless copy in the paper margins. Encode a PNG only if requested.
export function takePicture(source:HTMLCanvasElement,shot:Exposure){
  const {width:w,height:h}=source
  if(!w||!h)throw new Error('画面不可用')
  const scale=Math.max(.68,Math.min(w/920,h/518))
  const pad=Math.round(14*scale),caption=Math.round(78*scale)
  const paper=document.createElement('canvas')
  paper.width=w+2*pad
  paper.height=h+pad+caption
  const c=paper.getContext('2d')!
  c.fillStyle=shot.blossom?'#fff6f6':'#fffcf1'
  c.fillRect(0,0,paper.width,paper.height)
  c.drawImage(source,pad,pad)
  c.translate(pad,pad+h+caption*.52)
  c.fillStyle='#193448'
  const seal=Math.min(27*scale,w*.053),left=Math.min(228*scale,w*.35)
  const stamp=seal*Math.min(2.75,.8*shot.campus.length+.23)
  c.font=`${Math.min(34*scale,w*.057)}px Race,Brush,"STKaiti",serif`
  c.textBaseline='middle'
  c.fillText('GTA：求是之城',scale*5,scale,left-scale*12)
  c.fillStyle=shot.blossom?'#bf4870':'#dc5234'
  c.fillRect(left,-seal*.54,stamp,seal)
  c.textAlign='center'
  c.fillStyle='#fffae9'
  c.font=`${seal*.723}px Brush,"STKaiti",serif`
  c.fillText(shot.campus,left+stamp/2,0,stamp*.94)
  c.textAlign='right'
  c.fillStyle='#1a3642'
  c.font=`800 ${Math.min(18*scale,w*.035)}px "Microsoft YaHei",sans-serif`
  c.fillText(shot.name+'   /   '+shot.time,w-8*scale,-10*scale,w*.47)
  c.fillStyle='#426271'
  c.font=`800 ${Math.min(15*scale,w*.029)}px Race,Arial`
  const series=shot.series??(shot.blossom?'CHERRY BLOSSOM':'AFTER CLASS')
  c.fillText(shot.area.toUpperCase()+'   ·   '+series,w-8*scale,13*scale,w*.47)
  const preview=paper.toDataURL('image/jpeg',.954)
  if(preview==='data:,')throw new Error('无法生成照片')
  function clean(){
    const raw=document.createElement('canvas')
    raw.width=w
    raw.height=h
    raw.getContext('2d')!.drawImage(paper,pad,pad,w,h,0,0,w,h)
    const url=raw.toDataURL('image/png')
    raw.width=0
    if(url==='data:,')throw new Error('无法导出照片')
    return url
  }
  return {
    preview,
    save(postcard:boolean){
      const a=document.createElement('a')
      a.download=photoFilename(shot,postcard)
      a.href=postcard?preview:clean()
      document.body.append(a)
      a.click()
      a.remove()
    },
    dispose(){paper.width=0},
  }
}

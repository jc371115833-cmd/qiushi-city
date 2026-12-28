import {rng,TAU,type Point} from '../../math'

const paper='#f6ebcc',ink='#163d49',pale='#ffeab8',red='#bb4934',teal='#347773'
let original:HTMLCanvasElement|undefined

// One original print serves as the foyer artwork, game pieces and souvenir.
// Looking in from the gate places the older five-storey building on the right.
export function campusPortrait(){
  if(original)return original
  const canvas=document.createElement('canvas')
  canvas.width=1680;canvas.height=760
  const c=canvas.getContext('2d')!,random=rng(19621978)
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  const fill=(color:string,...pts:Point[])=>{
    c.beginPath()
    for(const p of pts)c.lineTo(...p)
    c.closePath();c.fillStyle=color;c.fill()
  }
  const dot=(x:number,y:number,r:number,color:string)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  const line=(a:Point,b:Point,width:number,color:string)=>{
    c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  const text=(x:number,y:number,style:string,label:string,color:string)=>{
    c.fillStyle=color;c.font=style;c.fillText(label,x,y)
  }
  const sky=c.createLinearGradient(0,0,0,488)
  sky.addColorStop(0,'#73bfc0');sky.addColorStop(.8,'#e3e2bc');sky.addColorStop(1,'#f9d595')
  c.fillStyle=sky;c.fillRect(0,0,1680,760)
  dot(840,263,173,'#f6bb4e')
  for(const [x,y,w] of [[274,113,280],[615,275,103],[1095,209,169],[795,317,139],[69,146,169]]){
    c.save();c.translate(x,y);c.scale(w/212,w/523)
    for(const [u,v,r] of [[-66,38,27],[-36,23,38],[16,2,51],[63,34,34]])dot(u,v,r,paper)
    rect(-151,46,321,18,paper)
    c.restore()
  }
  for(let j=0;j<3;j++){
    const path:Point[]=[]
    for(let i=0;i<=46;i++){
      const x=i*38,y=297+j*53+29*Math.cos(i*.567+j*2)+19*random()
      path.push([x,y])
    }
    fill(['#77a69a','#528b85',teal][j],...path,[1680,510],[0,510])
  }
  for(const [x,y] of [[692,244],[731,262],[765,217]]){
    line([x-16,y-9],[x,y],3.6,ink);line([x,y],[x+18,y-6],3.6,ink)
  }
  rect(0,459,1680,301,'#e6bb7b')
  fill('#c68957',[631,459],[1041,459],[1597,760],[117,760])
  fill(paper,[741,459],[934,459],[1268,760],[419,760])
  fill('#77964f',[751,459],[924,459],[1134,706],[554,706])
  fill('#aebb5d',[768,466],[912,466],[979,596],[632,633])
  fill('#5a8c4e',[680,595],[820,674],[987,615],[1134,706],[554,706])
  for(const y of [495,530,585,661,735])rect(0,y,1680,2,'#b97b4a38')
  // Project each façade bay with the same vanishing line. The spandrels,
  // window reveals and thin white structural strips span adjacent bays.
  function building(left:boolean){
    c.save()
    if(!left){c.translate(1680,0);c.scale(-1,1)}
    const floors=left?6:5,n=12
    const p=(u:number,v:number):Point=>{
      const q=u*2.842/(n+u*1.842)
      const bottom=683-q*202
      return [-61+716*q,bottom-(left?512:451)*(1-.61*q)*v/floors]
    }
    const panel=(u:number,v:number,w:number,h:number,color:string)=>
      fill(color,p(u,v),p(u+w,v),p(u+w,v+h),p(u,v+h))
    const [x,b]=p(n,0),[,t]=p(n,floors)
    fill('#a95738',[x-1,b],[x+77,b-8],[x+77,t+13],[x-1,t])
    for(let j=0;j<floors;j++)for(let i=0;i<3;i++)
      rect(x+7+i*24,b-9-(b-t)*(j+.55)/floors,13,13,ink)
    panel(0,0,n,floors,paper)
    for(let j=0;j<floors;j++){
      panel(0,j+.066,n,.322,left?'#cb5b39':'#b6492e')
      for(let i=0;i<n;i++){
        panel(i+.083,j+.438,.871,.516,ink)
        for(let z=0;z<3;z++){
          panel(i+.126+z*.267,j+.463,.235,.358,random()<.29?'#8fb8aa':'#417883')
          panel(i+.126+z*.267,j+.849,.235,.07,'#b0d1c0')
        }
      }
    }
    for(let i=0;i<=n;i++){
      panel(i-.039,0,.122,floors,'#995438')
      panel(i-.08,0,.111,floors,paper)
    }
    panel(-.1,floors-.14,n+.24,.182,ink)
    panel(-.1,floors+.02,n+.24,.095,paper)
    panel(0,0,n,.17,ink)
    panel(2.55,0,2.78,1.04,ink)
    for(let i=0;i<6;i++)panel(2.613+i*.45,.043,.338,.794,'#5a958e')
    panel(2.28,1,3.29,.229,'#e8c08a')
    panel(2.18,1.18,3.47,.171,paper)
    c.restore()
  }
  building(true);building(false)
  function tree(x:number,y:number,height:number,lit:boolean){
    c.save();c.translate(x,y);c.scale(height/200,height/200)
    fill('#183e48',[-6,1],[1,-128],[5,-121],[9,0])
    for(let i=0;i<6;i++){
      const a=i*TAU/6,b=Math.cos(a)*44,t=-122+Math.sin(a)*25
      line([1,-79],[b,t],5,ink)
      dot(b,t-17,42,lit?'#26594f':ink)
    }
    for(let i=0;i<47;i++){
      const a=i*2.411,t=Math.sqrt(i/47),u=Math.cos(a)*59*t,v=-157+Math.sin(a)*36*t
      const light=lit&&v< -152
      dot(u,v,9+random()*17,(light?['#6e9d4a','#a9ae4a','#719439']:['#1d6860','#16534f','#46805a'])[i%3])
    }
    c.restore()
  }
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const offset=89+12*i*i
      tree(840+s*offset,476+i*i*4.63,61+i*i*8,s>0||i%2!==0)
    }
  }
  for(const [x,y,h,b] of [[78,701,393,0],[255,641,284,1],[1445,627,228,0],[1576,702,354,1]])tree(x,y,h,!!b)
  for(const s of [-1,1]){
    c.save()
    if(s===1){c.translate(1680,0);c.scale(-1,1)}
    fill(ink,[0,641],[117,643],[564,751],[568,760],[0,760])
    for(let i=0;i<132;i++){
      const x=random()*545
      dot(x,666+x*.203-(1-x/560)*random()*49,6+random()*23,['#1c4b47','#1e5e49','#49844c'][i%3])
    }
    c.restore()
  }
  c.strokeStyle=ink;c.lineWidth=3.5
  for(const x of [349,430]){
    c.beginPath();c.arc(x,657,34,0,TAU);c.stroke();dot(x,657,4,ink)
    for(let j=0;j<16;j++){
      const a=j*TAU/16
      line([x,657],[x+34*Math.cos(a),657+34*Math.sin(a)],1,ink)
    }
  }
  for(const [a,b] of [[[349,657],[379,615]],[[349,657],[393,657]],[[393,657],[374,604]],
    [[379,615],[417,614]],[[393,657],[417,614]],[[430,657],[412,592]]] as [Point,Point][])line(a,b,5,red)
  line([364,604],[387,604],6,ink);line([412,592],[435,592],5,ink)
  line([838,431],[838,547],3,ink)
  fill(red,[838,432],[860,436],[882,432],[882,456],[859,458],[838,455])
  rect(819,540,39,9,ink);rect(808,549,60,6,pale)
  // The threaded paper plane crosses two tiles and gives players a clear
  // alignment cue in the sky. The title remains readable even at distance.
  c.strokeStyle=paper;c.lineWidth=4
  c.setLineDash([10,8]);c.beginPath();c.moveTo(369,289)
  c.bezierCurveTo(549,248,531,136,466,172)
  c.bezierCurveTo(389,218,708,226,1018,115);c.stroke();c.setLineDash([])
  fill(red,[983,91],[1122,34],[1053,148],[1032,101])
  fill(paper,[983,91],[1122,34],[1032,101])
  fill('#e58044',[1032,101],[1122,34],[1023,122])
  c.textAlign='center'
  text(832,158,'94px Brush,STKaiti,serif','玉泉记忆',ink)
  text(834,194,'bold 18px Arial','Y U Q U A N    /    H A N G Z H O U',ink)
  for(const i of [0,1]){
    const x=i?1406:277
    rect(x-181,39,362,78,ink)
    rect(x-182,35,358,76,paper)
    rect(x-182,35,12,76,red)
    text(x-91,85,'bold 39px Georgia',i?'1962':'1978',red)
    text(x+64,83,'bold 28px "Microsoft YaHei",sans-serif',i?'第十一教学楼':'第十二教学楼',ink)
  }
  const sheet=c.getImageData(0,0,canvas.width,canvas.height),pixels=sheet.data
  for(let i=0;i<pixels.length;i+=4){
    const grain=(random()-.5)*22
    pixels[i]+=grain;pixels[i+1]+=grain;pixels[i+2]+=grain
  }
  c.putImageData(sheet,0,0)
  original=canvas
  return canvas
}

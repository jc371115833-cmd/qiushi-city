import {atEspresso} from '../../world/streets/highStreet'
import {huang} from '../../world/streets/yuguShops'
import {teaWindow} from '../../world/streets/xixi'
import {dist,type V2} from '../../math'
import {counters,parcelShelves,post,store,market} from '../../world/streets/service'

export const flavors=[
  {name:'早八乌龙',tint:'#dea465',effect:'跑步加速',flavor:1,line:'再晚一分钟，去教二就只能坐第一排。'},
  {name:'桂花轻乳',tint:'#c8d892',effect:'轻盈跳跃',flavor:0,line:'少冰，微糖，再少一半重力。'},
  {name:'夕阳柚子',tint:'#fc967b',effect:'五架纸机齐飞',flavor:2,line:'请让纸飞机替我交五份作业。'}
]
export const roasts=[
  {name:'早八双份浓缩',tint:'#6a452b',effect:'无限加速',flavor:3,line:'早八课前七分钟，咖啡先给小电驴喝了一口。'},
  {name:'生椰拿铁',tint:'#d29a63',effect:'空中二段跳',flavor:4,line:'椰子从树上掉下来，你从地上弹回去。跳起后再跳一次。'},
  {name:'云顶冰美式',tint:'#935239',effect:'平地起飞',flavor:5,line:'老和山方向有上升气流，出门就能展开纸翼。'}
]
export const drinks=[...flavors,...roasts]
export const supplies=[
  {name:'小鱼干',icon:'paw',effect:'找校园猫',line:'追踪一只还没摸过的校园猫。'},
  {name:'盖章册',icon:'medal',effect:'找纪念章',line:'标出最近一枚还没收集到的纪念章。'},
  {name:'取景框',icon:'camera',effect:'找摄影机位',line:'找到下一个取景点，记得按下快门。'}
]
export const activityLabels=['古茗 · 点一杯','启园店 · 买补给','菜鸟驿站 · 帮忙取件','玉泉店 · 买补给','古茗北门店 · 点一杯','玉古路店 · 买补给','瑞幸新桥门店 · 点咖啡','瑞幸智泉路店 · 点咖啡','生活空间 · 点咖啡']
export const atCounter=(p:V2)=>{
  if(p.z>54&&p.z<63&&p.x>57&&p.x<67){
    const {u,d}=huang.toLocal(p.x,p.z)
    if(u>75.962&&u<80.547&&d<.736&&d>-3.622)return 5
  }
  if(teaWindow(p))return 4
  if(dist(p,counters[8])<2.818)return 8
  const espresso=atEspresso(p)
  if(espresso>=0)return espresso
  if(p.x>635&&p.x<650&&p.z< -413&&p.z> -424){
    const {u,d}=market.toLocal(p.x,p.z)
    if(d> -3.87&&d<-.797&&((u>23.495&&u<29.111)||(u>16.468&&u<21.87&&d< -1.09)))return 3
  }
  const a=store.toLocal(p.x,p.z)
  if(a.d>=-3.15&&a.d<-.937&&a.u>-.87&&a.u<11.146)return a.u>7.161?0:1
  const b=post.toLocal(p.x,p.z)
  if(b.u>13.25&&b.u<21.93&&b.d< -1.643&&b.d>-4.39)return 2
  return -1
}
export const TEA_TIME=90,PARCEL_TIME=50
export const zoneName=(j:number)=>String.fromCharCode(65+j)+' 区'
export const parcelRacks=parcelShelves.map((u,i)=>({...post.spot(u,-5.76),u,id:i}))
export const desk={...counters[2],label:'取件服务台'}
export class ParcelRun{
  sectors:number[]=[]
  index=0
  remaining=PARCEL_TIME
  faults=0
  cooldown=0
  constructor(random:()=>number){
    // Start near the centre. Each subsequent pickup changes aisles.
    const side=random()>.5?1:0
    for(let i=0;i<3;i++){
      const list=parcelRacks.filter(t=>!this.sectors.includes(t.id)&&
        (t.id<4?0:1)===(i+side)%2&&(i||Math.abs(t.id-3.5)<3))
      this.sectors.push(list[Math.floor(random()*list.length)].id)
    }
  }
  get returning(){return this.index===this.sectors.length}
  get wanted(){return this.sectors[this.index]}
  get name(){return this.returning?'回取件服务台':zoneName(this.wanted)+' 取件'}
  get goal(){
    if(this.returning)return desk
    const a=parcelRacks[this.wanted]
    return {...post.spot(a.u,-4.93),label:this.name}
  }
  step(dt:number,p:V2){
    this.remaining=Math.max(0,this.remaining-dt);this.cooldown=Math.max(0,this.cooldown-dt)
    if(this.remaining===0)return 'timeout'
    const {u,d}=post.toLocal(p.x,p.z)
    if(d>3.14||d<-12.34||u<0||u>40.35)return 'away'
    return ''
  }
  near(p:V2){
    if(this.returning)return dist(p,desk)<2.24?8:-1
    const {u,d}=post.toLocal(p.x,p.z)
    if(d> -3.63||d<-10.68)return -1
    const next=parcelRacks.reduce((a,b)=>Math.abs(a.u-u)<Math.abs(b.u-u)?a:b)
    return Math.abs(next.u-u)<1.945?next.id:-1
  }
  take(p:V2){
    const q=this.near(p)
    if(this.cooldown>0||q<0||this.remaining<=0)return 'wait'
    if(this.returning)return 'finish'
    this.cooldown=.58
    if(q!==this.wanted){this.faults++;this.remaining=Math.max(0,this.remaining-3);return 'wrong'}
    this.index++;return 'picked'
  }
}

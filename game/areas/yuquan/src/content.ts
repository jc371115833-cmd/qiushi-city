import {BICYCLE,BOARD,SCOOTER} from '../../../engine/physics/wheels'
import {keyCode,keyLabel} from '../../../engine/controls'
import {campusCars} from '../../../engine/vehicles/drivetrain.js'
import {lap as runLap,raceStart,northGoal,shootingU,rotation,fieldPoint} from './world/sports/athletics'
import {foreman,freightGoals,yardStart} from './activities/delivery/freight'
import {climbs,type ClimbId} from './activities/sports/cycling'
import {rollGoals,descentStart} from './activities/sports/downhill'
import type {RideKind} from './simulation/vehicleSpecs'
import {PI,type V2} from './math'
export const rides:Record<RideKind,{name:string,flavour:string,top:number,power:number,reverse:number,turn:number,grip:number,mass:number,color:string}>={
  bike:{name:'蓝色单车',flavour:'没有电量焦虑，只有早八焦虑。',...BICYCLE,color:'#35b4e0'},
  scooter:{name:'薄荷小电驴',flavour:'满格出发，穿过求是路的树影。',...SCOOTER,color:'#56dfc3'},
  board:{name:'老和山长板',flavour:'滑起来，按空格或点跳跃。起跳时大幅转向，就能转板一圈。',...BOARD,color:'#ffac57'},
  shuttle:{name:'串门小白车',flavour:'从紫金港借来的，今天不走固定路线。',...campusCars.shuttle,color:'#f7f8ec'},
  coupe:{name:'落日 GT',flavour:'把弯道留给手刹，把直道留给风。',...campusCars.coupe,color:'#ff6836'},
  fork:{name:'玉泉小铲',flavour:'电动叉车。空格起落，叉起纸箱后按 Q 抛出去。',top:7.3,power:6.94,reverse:4.536,turn:2.36,grip:13,mass:2.91,color:'#ffbd4d'},
  patrol:{name:'巡游体验车',flavour:'自带闪灯。开着它也得遵守校规。',...campusCars.patrol,color:'#7aaafc'},
  van:{name:'最后一公里',flavour:'后备箱装着整栋楼的快递。',...campusCars.van,color:'#fbcb65'}
}
export const rideOrder:RideKind[]=['scooter','bike','board','shuttle','coupe','van','patrol','fork']
export function boardHint(touch:boolean,english=globalThis.document?.documentElement?.lang==='en'):[string,string]{
  const jump=english?keyCode('jump'):keyLabel('jump'),boost=keyLabel('sprint'),off=keyLabel('mount')
  return english
    ? ['Longboard',touch?'Up to ride · Side + Jump to spin':`${jump} jump · A/D + ${jump} spin · ${boost} boost · ${off} off`]
    : [rides.board.name,touch?'上推滑行 · 横推摇杆 + 跳跃转板':`${jump}起跳 · A/D + ${jump}转板 · ${boost} 加速 · ${off} 收板`]
}
import {meetupJob} from './activities/study/meetup'
export type JobId=ClimbId|'meetup'|'morning'|'race'|'soup'|'football'|'photo'|'cats'|'escape'|'flight'|'downhill'|'cargo'|'finale'
export type Goal=V2 & {y?:number,label:string,r:number,kind?:'air'|'photo'|'pet'|'drop'|'passenger'|'finish',ref?:number}
export type Job=V2&{
  id:JobId;title:string;type:string;name:string;spot:string;icon:string;color:string;face:number;starts:[number,number,number];ride?:RideKind
  time:number;prize:number;intro:string;task:string;outro:string;goals:Goal[]
}
const mark=(x:number,z:number,label:string,r=8):Goal=>({x,z,r,label})
const cam=(x:number,z:number,label:string,ref:number):Goal=>({x,z,label,r:ref===0?7.2:ref===1?17:21,kind:'photo',ref})
const cat=(x:number,z:number,label:string,ref:number):Goal=>({x,z,label,r:4,kind:'pet',ref})
const drop=(x:number,z:number,label:string):Goal=>({x,z,label,r:7,kind:'drop'})
import {padY} from './world/grades'
const air=(x:number,y:number,z:number,label:string,r=10):Goal=>({x,y:Math.round(y+padY(x,z)),z,label,r,kind:'air'})
const board=(x:number,z:number,label:string):Goal=>({x,z,label,r:8,kind:'passenger'})
export const trackAt=runLap
const lap=Array.from({length:16},(_,i)=>{
  const {x,z}=trackAt((i+1)/16)
  return mark(x,z,i===15?'冲线':'第 '+(i+1)+' 道旗门',10.7)
})
// Portrait atlas slots are stable across repeat appearances and reordered jobs.
export const portraitOrder=[4,8,11,12,6,1,15,21,18,4]
export const JOBS:Job[]=[
  {id:'morning',title:'早八，林荫道见',type:'限时穿梭',name:'阿栗',face:4,x:4.8,z:10.8,spot:'正大门',icon:'bolt',color:'#ffcf4b',time:82,prize:180,
    starts:[.4,17.8,0],ride:'scooter',
    intro:'八点上课，老师在群里说「我快到了」。他从紫金港出发的。趁现在，帮我把毕业展的邀请函送到图书馆！',
    task:'骑电瓶车穿过 6 道黄门。直道按住 Shift 加速，快到弯道时松开油门。',
    outro:'你送到的时候，老师才刚出校门。毕业展第一张通行章归你了。',
    goals:[mark(0,-17,'穿过正大门'),mark(21,-66,'右转上求是北路',10),mark(26,-181,'经过教一'),mark(26,-283,'赶往教三'),mark(26,-366,'穿过智泉路口',11),mark(18,-467,'图书馆前交件',12)]},
  {id:'race',title:'最后一圈不打卡',type:'影子竞速',name:'小伍',face:8,x:179,z:-129,spot:'田径场',icon:'flag',color:'#ff8057',time:65,prize:240,
    starts:[raceStart.x,raceStart.z,raceStart.yaw],ride:'board',
    intro:'体育课最后一圈，手机又没电了。今天不用打卡，跟我跑一次。敢用长板挑战我这辆单车吗？',
    task:'依次穿过跑道上的 16 个旗门，在对手前冲线。直道加速，弯道轻点转向。',
    outro:'我骑得那么用力，连你背包上的挂件都追不上。下回，把你自己的纪录也赢了吧。',
    goals:lap},
  {id:'soup',title:'片儿川保卫战',type:'外卖接力',name:'周师傅',face:11,x:482,z:-234,spot:'二食堂',icon:'bowl',color:'#ffaf56',time:150,prize:280,
    starts:[476,-245,-PI/2],ride:'scooter',
    intro:'图书馆三个人赶论文，一人要面，一人要汤，还有一人说「随便」。随便这碗最难做，别给我洒了。',
    task:'逐站减速到 12 km/h 以下，自动送餐。急转和碰撞会洒汤，剩余汤量必须大于零。',
    outro:'三碗都热，三篇都没写完。周师傅决定以后给你加一个荷包蛋。',
    goals:[drop(445,-271,'一舍门口 · 少葱'),drop(302.98,-308.3,'永谦广场 · 加蛋'),drop(172,-239,'运动场 · 随便'),drop(27,-476,'图书馆 · 保温桶归还')]},
  {id:'football',title:'香蕉球选修课',type:'射门挑战',name:'林队',face:12,x:118,z:-160,spot:'田径场南弯道',icon:'ball',color:'#72f0bf',time:95,prize:230,
    starts:[...fieldPoint(shootingU-1.8,0),PI/2+rotation],
    intro:'球门够大吧？今天让快递箱当门将。进三球，就在你的成绩单上写「力学应用优秀」。',
    task:'靠近足球，转动视角瞄准球门，按 Q 射门。按住再放开可蓄力，避开移动纸箱。按 R 重置球。',
    outro:'门将提出了书面抗议。很合理，毕竟它本来就是纸做的。',
    goals:[mark(northGoal.x,northGoal.z,'瞄准球门 · 第一球'),mark(northGoal.x,northGoal.z,'绕过纸箱 · 第二球'),mark(northGoal.x,northGoal.z,'决胜球')]},
  {id:'photo',title:'相册里少了你',type:'摄影委托',name:'阿照',face:6,x:10,z:-430,spot:'图书馆前',icon:'camera',color:'#92dcff',time:0,prize:300,
    starts:[4,-427,0],ride:'bike',
    intro:'我翻完四年的相册，全是 PPT。给我拍三张真正的玉泉吧，镜头里也可以有你。',
    task:'去取景点，按 P 打开相机，转动视角让建筑进入取景框，按空格拍摄。照片可以保存。',
    outro:'终于可以发条没有作业的朋友圈了。下一次，带着这台相机去拍晚霞吧。',
    goals:[cam(2,-421,'图书馆正面',3),cam(-4,-178,'教一的大屋顶',1),cam(5.8,19.55,'正门校名',0)]},
  {id:'cats',title:'选课系统有猫',type:'寻猫散步',name:'麦芽',face:1,x:354,z:-237,spot:'一舍 · 大 U',icon:'paw',color:'#ffb6bf',time:0,prize:290,
    starts:[360,-233,PI/2],
    intro:'听说「选课」又跑了。别紧张，是我给校园猫起的名。先找到它的两个小伙伴，没准能跟着找回它。',
    task:'找到三只猫，下车走近后按 E 摸摸它们。完成后能随时叫一只猫跟你散步。',
    outro:'选课成功，尾巴一条。现在可以在「装备」里挑一位毛茸茸的同行者了。',
    goals:[cat(363,-221,'一舍里的橘长',1),cat(424,-169,'靓园后面的多多',4),cat(12,-56,'正门草坪的选课',0)]},
  {id:'escape',title:'路锥大作战',type:'校园追逐',name:'阿策',face:15,x:-39,z:-233,spot:'教二路口',icon:'siren',color:'#ff815b',time:106,prize:360,
    starts:[-25,-231,0],ride:'coupe',
    intro:'校卫队借我做避障实验，我把「避」字看漏了。练习场已经布置好，你来测试一下巡逻车的反应吧。',
    task:'撞飞至少 6 个条纹路锥，再甩掉巡逻车。绕过楼角避开小地图上的红色视野，高速贴身错车可以回能。',
    outro:'实验结论，路锥不会主动躲车。你的巡游体验车已经备好，记得还钥匙。',
    goals:[mark(-24,-290,'撞飞 6 个条纹路锥',40),mark(-25,-360,'甩开巡逻车',30)]},
  {id:'flight',title:'老和山来信',type:'滑翔穿环',name:'风筝',face:21,x:18.361,z:-579.646,spot:'老和山脚',icon:'plane',color:'#63efdf',time:75,prize:380,
    starts:[19.572,-590.97,PI],
    intro:'把一张草稿纸对折八次，它就变成了我们的期末大作业。别问怎么验算，飞一趟就知道了。',
    task:'自动起飞后用 A / D 转向，W 俯冲，S 抬头。穿环会补充升力，按 Shift 可短暂爬升。',
    outro:'这封信飞过了整条求是路。纸翼已加入你的装备，随时可以从地面起飞。',
    goals:[air(2,53,-526,'飞过馆顶',14),air(1,46,-433,'对准大草坪',14),air(-6,38,-339,'教四上空',13),
      air(7,32,-240,'飞向教一',13),air(-2,25,-138,'跟随风向',13),air(1,19,-46,'飞向正门',13)]},
  {id:'downhill',title:'老师说最后一页',type:'长板下坡',name:'阿页',face:18,x:15,z:-470,spot:'图书馆 · 求是北路',icon:'book',color:'#ffce65',time:68,prize:330,
    starts:[descentStart.x,descentStart.z,PI],ride:'board',
    intro:'老师说讲完最后一页就下课。风一吹，十七张「最后一页」全往校门口飞了。快帮我接住！',
    task:'长板自动顺坡转弯。按住 A 或 D 换道，松手回中。蓝色讲义按空格跳接，连收三页加速。集齐 8 页过关。',
    outro:'有同学在群里问，哪页是考试重点？老师回了两个字。全是。',
    goals:rollGoals},
  {id:'ascent',title:'上教七，不推车',type:'单车冲坡',name:'阿页',face:18,x:37.19,z:-473.59,spot:'图书馆北侧',icon:'bike',color:'#64efcc',time:48,prize:300,
    starts:climbs.ascent.start,ride:'bike',
    intro:'下坡丢的讲义都找到了，上坡就靠你了。老师说教七离图书馆很近，他发的是俯视图。',
    task:'按住 W 沿路骑，穿过 8 道旗门。亮带上按 Q 响铃冲刺，越靠近白线补得越多。直道按 Shift 加速。',
    outro:'人和讲义都到了。群里又弹出一条消息，今天改在教一。',
    goals:climbs.ascent.flags},
  {id:'switchback',title:'石虎山发卡弯',type:'单车选线',name:'小伍',face:8,x:-191.13,z:-623.25,spot:'西门外 · 石虎山路',icon:'bike',color:'#ff9c65',time:76,prize:410,
    starts:climbs.switchback.start,ride:'bike',
    intro:'田径场骑腻了。西门外有条上山的路，我在十二个弯道和直道留了记号。来试试谁能连响十二声？',
    task:'按住 W 沿路骑，A / D 提前靠向亮带，在白线按 Q 冲刺。依次过完 12 道门，漏门按 R 回到上一道。',
    outro:'刚才那串车铃，把山里的鸟都带跑调了。再跑一趟，试着超过自己的影子吧。',
    goals:climbs.switchback.flags},
  {id:'cargo',title:'师兄说就一箱',type:'叉车码垛',name:'阿策',face:15,...foreman,spot:'液压楼 · 设备通道',icon:'fork',color:'#ffc354',time:145,prize:360,
    starts:[yardStart.x,yardStart.z,yardStart.yaw],ride:'fork',
    intro:'师兄在群里说，帮忙搬一箱东西。走到楼下才看见下一条。一箱泵，一箱缸，还有一箱上学期没批完的实验报告。',
    task:'W 前进，S 倒车，A / D 转向。让货叉伸到蓝色目标下，亮绿灯按空格叉起。送到黄台再按空格码放。摞满三层过关。',
    outro:'师兄发来一条语音。「辛苦了，还有个小件。」你果断把叉车开走了。随时可以在车库叫车。',
    goals:freightGoals},
  meetupJob,
  {id:'finale',title:'把夏天开到永谦',type:'毕业巡游',name:'阿栗',face:4,x:306.32,z:-304.04,spot:'永谦活动中心',icon:'stars',color:'#ffe066',time:210,prize:600,
    starts:[2,17.3,0],ride:'shuttle',
    intro:'签名凑齐了，开场前还差一车人。借来的小白车就在校门口，带大家绕校园最后一圈吧。',
    task:'在站点将车速降至 12 km/h 以下，接上四位同学。赶到永谦，参加今晚的毕业展。',
    outro:'有人赶早八，有人赶末班车。今天，我们赶上了同一张合照。玉泉毕业展正式开场！',
    goals:[board(25,-164,'教一 · 接上阿栗'),board(20.2,-474.83,'图书馆 · 接上阿照'),board(456,-383,'智泉路 · 接上麦芽'),board(304,-240,'运动场 · 接上小伍'),drop(309.23,-301.12,'永谦广场 · 毕业展开始')]}
]
export const jobFor=(id:JobId)=>JOBS.find(j=>j.id===id)!
export const JOB_TARGET=5
export const outfits=['求是蓝','夜行黑','薄荷绿','枫叶红','蓝花楹','杨梅紫','云朵白','毕业限定']
export const idleLines=[
 ['捧书的同学','你问我几点下课？我也在等老师告诉我「最后一页」到底有几页。'],
 ['校跑健将','绕田径场跑半圈，买夜宵刚好能吃回来。要比一圈去找小伍。'],
 ['工科师兄','装备里打开特技场地，找薄荷色圆盘。我把弹簧常数多写了一个零。'],
 ['骑车同学','图书馆回正门，顺坡滑半个校区。反过来骑一次，你就明白为什么大家买电驴了。'],
 ['食堂常客','二食堂今天的隐藏菜单叫「阿姨您看着打」，每份都不一样。'],
 ['图书馆常客','我在图书馆占了一整天的座位。一本书也没占进脑子里。'],
 ['摄影社社员','按 P 拿出相机。夕阳落在老教学楼屋檐上的那几分钟，值得专门等一等。'],
 ['校猫管理员','猫叫选课。你越着急它越不理你，蹲在门口等一会儿就来了。'],
 ['赶课同学','来玉泉才发现，走在香樟下面，比到教室更接近夏天。'],
 ['路过的学长','小白车开到玉泉了？同学，借我去紫金港上个课！'],
 ['滑板社社员','附近没车时用上车键就能取长板。上跳台记得加速！想玩转板？滑起来，往一侧压板起跳。'],
 ['毕业生','以前觉得求是路好长。最后一天，走两个路口就到头了。']
]
export const MESS=['快看那边！','我的奶茶！','救一下早八！','这也能算学分？','论文别飞了！','慢点，师傅！','这是什么选修课？','同学，带我一个！']

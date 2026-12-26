import {dorms} from './dormRoutes'
import {PLACES} from './places'
import {dist,type V2} from './math'

export const groups=['全部','校门','吃喝','服务','教学','宿舍','运动','景观','周边','未到访'] as const
export type Group=typeof groups[number]
export type Kind=Exclude<Group,'全部'|'未到访'>
const locations:Record<Kind,number[]>={
  校门:[0,22,13,14,15,36,43],吃喝:[11,12,19,57,59,60,62,69,103,105,106,108,110],
  服务:[58,61,70,71,72,104,107,109,111],教学:[2,3,4,5,6,9,16,17,137,138,20,21,23,24,49,50,51,52,56,64,65,67,68,77,85,87,88,112],
  宿舍:[10,66,73,75,76,98,99,100,101,102,114,115,...dorms.slice(1).map(v=>v.index)],运动:[7,8,26,37,38,39,40,42,63],
  景观:[96,97,1,113,18,135,136,25,27,28,29,30,31,32,33,34,35,41,44,45,46,47,48,53,54,55],周边:[74,78,79,80,81,82,83,84,86,89,90,91,92,93,94,95]
}
export const gatePlaces=locations.校门
const aliases:Record<number,string>={
  113:'国旗杆 旗台 旗杆 草坪东端 升旗 一九八二届 国旗基座',
  103:'瑞幸咖啡店 瑞幸智泉路店 浙江大学玉泉校区店 求是便利7号底商 智泉路店 拿铁 luckin coffee',104:'求是茶叶店 求是茶叶 求是生活茶叶 茶叶销售',
  105:'面包 蛋糕 烘焙 咖啡 达克布雷',106:'果茶 奶茶',107:'亮点眼镜店 眼镜店',108:'肯德基浙大玉泉店 炸鸡 KFC 疯狂星期四',
  120:'十五舍 15舍 15号宿舍 十五号宿舍 学生15舍 dorm15 15she 14舍15舍',
  114:'八舍台阶 八舍长阶 公主楼',115:'32幢 U字楼 三十二号学生宿舍',
  109:'邮件 传达室 信箱',110:'紫牛社咖啡',111:'电信营业厅 天翼 手机',112:'留学生宿舍 国际教育学院 国际教育大楼 竺可桢大楼 ICZU',
  96:'老和山顶 山顶 小路 休息坪 laoheshan',97:'山顶观景台 观景平台 秦亭山顶 qintingshan',
  0:'正门 东门 东2门 东二门 东大门 校门口 浙大路 zhengmen dongmen',1:'中轴线 草地 lawn 毛像草坪',4:'图图 玉泉分馆 自习室 tushuguan library',
  7:'体育馆 球馆 gym',8:'操场 跑道 运动场 田径 足球 track',9:'永谦剧场 永谦楼 活动中心 yongqian yq',
  10:'大U 大优 1舍 一宿 大you dayou',11:'靓园食堂 亮园 食堂 liangyuan',12:'2食堂 二餐 配餐 自习室',
  13:'新桥 东门 树人路 车行入口 求是路口 xinqiao xqm',14:'西溪路 北大门 beimen',15:'南大门 nanmen 石虎山路',16:'曹楼 曹光彪大楼 曹光彪高科技大楼 主楼 cgb',
  137:'外楼梯 折返梯 192阶 天台 教七楼梯',138:'化学系 教八入口 化学楼 教八门口',17:'老和山脚 七教 7教 教7 影视厅 高塔',56:'化学系 化学楼 教八 8教 教8 八教',18:'后山 草坪 图书馆后 情人坡 qingrenpo',135:'木桥 折桥 情人坡水池 小池塘 情人桥 图书馆后',136:'亭子 情人坡亭 小亭 亭台 石涧',19:'1食堂 一餐 节气菜',
  22:'小桥 东1门 东一门 人行桥 小桥头 xiaoqiao xqm',24:'逸夫馆',25:'竺老 老校长 竺校长 竺可贞 铜像 zhukezhen zkz',
  26:'东区 篮球 篮球场 投篮 课后七球',27:'毛像 毛泽东 毛泽东像 毛主席雕像 毛主席塑像 主席像 毛爷爷 石像 maoxiang maozhuxi maozedong',
  28:'喷泉 水池 环岛 fountain',29:'雕塑 北池',30:'雕塑 南池',31:'费公亭 feigong',32:'求是石',
  33:'西迁路 西迁之路',34:'母子 雕塑',35:'数学 雕塑',36:'西大门 石虎山路 ximen',37:'泳池 游泳馆 游泳场',
  38:'新桥小场 足球',39:'投篮 课后七球',40:'网球场',42:'小足球场 西区运动场',43:'老和山门 后校山门 laoheshan laoheshanmen 求是小路门 求是门 后山 山门 老和山 719级台阶 登山入口 qiushixiaolu',
  44:'山顶 719 登山 纸翼',45:'秦亭山',46:'衍庆寺',47:'BG树 bgshu 雪松',48:'界碑',53:'磕头机',
  57:'4食堂 四餐 食天一隅',58:'浙大医院 校医院 玉泉医院 医务室 门诊 药房 求是鹰眼 反应挑战 长焦 视力表 yingyan xiaoyiyuan yiyuan xyy hospital',
  59:'3食堂 三食堂 三餐 小乐惠',60:'清真餐厅 清真食堂 民族食堂',
  61:'后勤 产业楼',62:'瑞幸咖啡店 瑞幸新桥门店 浙大玉泉新桥门店 拿铁 luckin coffee',63:'乒乓球馆',66:'7舍',67:'教十三 教13 13教 十三教 第十三教学楼',
  68:'教十四 教14 14教 十四教 第十四教学楼',69:'古茗茶饮 古茗奶茶 古茗店 一舍启园店 奶茶 茶饮 guming goodme',
  70:'启园店 便利店 浙大超市 一舍 二舍 启园超市 补给 qiyuan',71:'菜鸟 快递 邮局 收件 包裹 菜鸟站 浙江大学邮递服务站 快递点 取件 cainiao kuaidi yz',
  72:'便利店 浙大超市 竺可桢学院 玉泉超市 补给',73:'2舍',74:'求是村小区 家属区 教工住宅 qiushicun',
  75:'三十一舍 31号宿舍 31号宿舍楼 学生31舍 dorm31',76:'三十舍 30号宿舍 30号宿舍楼 学生30舍 dorm30',77:'生产大楼 电气工程学院',
  78:'古茗北门店 古茗玉泉北门店 古茗西湖玉泉北门店 奶茶 茶饮 庆丰公寓 古荡 美食 guming goodme',79:'一点点 壹点点 奶茶 1点点',80:'日料 小林',81:'便利店 超市 补给',82:'地铁 古荡地铁站 3号线 古荡站C口 gudang ditie',83:'水果 水果摊',84:'绿源 电动自行车 小电驴',85:'管理学院 逸夫管理楼 工商楼',86:'民宿 qingzhiwu 青芝坞村',87:'曹楼西楼 曹西 软件学院',88:'曹楼东楼 曹东',
  89:'浙大超市玉古路店 求是生活 超市校外 便利店 正门对面 玉古路144号 补给 yugu',90:'浙大科海 教材 书店 玉古路145号',91:'复印 打印 玉古路147号',
  92:'桔子酒店玉泉 住店 orange 玉古路149号',93:'可莎蜜儿玉泉店 蛋糕 面包 西点 可莎密儿',94:'中国邮政 浙大玉泉校区邮政所 邮局 邮筒 明信片 玉古路157号',95:'黄鸿年科技大楼 综合楼 玉古路143号'
}
const num=(s:string)=>s.split('').reduce((n,c)=>c==='十'?(n||1)*10:n+'零一二三四五六七八九'.indexOf(c),0)
function variants(name:string){
  const hall=name.match(/^第(.+)教学楼$/)
  if(hall){
    const a=hall[1],b=num(a)
    return `教${a} ${a}教 教${b} ${b}教 ${b}号楼 ${b}号教学楼 ${b}教学楼 jiao${b} ${b}j`
  }
  const dorm=name.match(/^([一二三四五六七八九十]+)舍/)
  if(dorm){
    const a=dorm[1],b=num(a)
    return `${b}舍 ${a}号宿舍 ${b}号宿舍 ${b}号宿舍楼 学生${b}舍 ${b}she dorm${b}`
  }
  return ''
}
const fold=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\s·\-，.、]+/gu,'')
const byId=new Map((Object.keys(locations) as Kind[]).flatMap(g=>locations[g].map(i=>[i,g] as const)))
export const directory=PLACES.map((v,i)=>{
  const kind=byId.get(i) as Kind
  const terms=(variants(v.name)+' '+(aliases[i]||'')).split(' ').filter(Boolean).map(fold)
  return {i,kind,name:fold(v.name),terms,zone:fold(v.zone)}
})
const featured=[27,58,69,71,0,9,4,19,12,43,22,13,14,15,36]
function rank(row:typeof directory[number],q:string){
  if(!q)return 0
  if(row.name===q||PLACES[row.i].name.split(' · ').map(fold).includes(q))return 10
  if(row.terms.includes(q))return 9
  if(row.name.startsWith(q))return 8
  if(row.name.includes(q))return 7
  if(row.terms.some(a=>a.includes(q)))return 6
  if(row.kind===q)return 5
  if(row.zone.includes(q))return 2
  return 0
}
// Distances are straight lines to the accessible arrival, not to the centre of the building.
export function searchPlaces(query:string,group:Group,visited:number[],p:V2){
  const words=query.trim().split(/\s+/).map(fold).filter(Boolean)
  const matches=[]
  for(const row of directory){
    const {i,kind}=row,seen=visited.includes(i)
    const belongs=group===kind||group==='吃喝'&&[78,79,80,83,93].includes(i)||group==='服务'&&[81,82,84,89,90,91,92,94].includes(i)
    if(group==='未到访'?seen:group!=='全部'&&!belongs)continue
    const scores=words.map(w=>rank(row,w))
    if(scores.includes(0))continue
    const boost=featured.indexOf(i)
    matches.push({i,kind,seen,distance:dist(p,PLACES[i]),weight:scores.reduce<number>((n,s)=>s+n,0),
      priority:words.length||group!=='全部'||boost<0?0:featured.length-boost})
  }
  return matches.sort((a,b)=>b.weight-a.weight||b.priority-a.priority||a.distance-b.distance)
}

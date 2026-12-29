import {dorms} from '../world/buildings/dormRoutes'
import {PLACES} from '../world/places'
import {dist,type V2} from '../math'

export const groups=['全部','校门','吃喝','服务','教学','宿舍','运动','景观','周边','未到访'] as const
export type Group=typeof groups[number]
export type Kind=Exclude<Group,'全部'|'未到访'>
const locations:Record<Kind,number[]>={
  校门:[0,22,13,14,15,36,43],吃喝:[11,12,19,57,59,60,62,69,103,105,106,108,110],
  服务:[58,151,61,70,71,72,104,107,109,111],教学:[2,3,4,5,6,9,16,17,137,138,20,21,23,24,139,140,141,142,143,144,145,146,147,49,50,51,52,149,56,64,65,67,68,77,85,87,88,112],
  宿舍:[10,66,73,75,76,98,99,100,101,102,114,115,...dorms.slice(1).map(v=>v.index)],运动:[7,8,26,37,38,39,40,42,63],
  景观:[150,148,96,97,1,113,18,135,136,25,27,28,29,30,31,32,33,34,35,41,44,45,46,47,48,53,54,55],周边:[74,78,79,80,81,82,83,84,86,89,90,91,92,93,94,95]
}
export const gatePlaces=locations.校门
const aliases:Record<number,string>={
  2:'第一教学大楼 教室 教一自习室 信电学院 学术报告厅 数字电路 电子技术 通信原理 电磁场与波',
  3:'第二教学大楼 教室 教二自习室 高等数学 线性代数 概率统计 大学物理 机电运动控制 嵌入式人工智能 电机实验室',
  5:'第三教学大楼 教室 教三自习室 光电学院 八角厅 智慧自习室 光学 光电子学 激光原理 光学设计',
  6:'第四教学大楼 教室 教四自习室 智慧自习室 工程制图 电路原理 信号与系统 自动控制原理',
  23:'教九 九教 教9 9教 第九教学大楼 第9教学楼',64:'教十 十教 教10 10教 第十教学大楼 第10教学楼 纪念钟 小车大作业 遥控 遥控车 遥控赛车 车缝穿梭 求是碑环岛 rc',
  65:'教十八 十八教 教18 18教 第十八教学大楼 第18教学楼 智控所 智能系统与控制研究所 空中机器人 云上玉泉 飞行社 航拍 无人机 drone hangpai wurenji',
  51:'智泉大楼 智泉楼 智泉红楼 老红楼 古樟 智泉D座 智泉内院 zhiquan',
  151:'浙大医院住院部 住院部 住院楼 玉泉分院 探望 接待厅 zhuyuan zhuyuanbu inpatient',
  150:'樱花坡 邵科馆樱花林 樱花大道 赏樱 春樱 智泉路樱花 樱花合影 接花 yinghua yinghualin sakura cherry blossom',
  149:'光仪厂 光仪工厂 光仪厂CAD纺织楼 光仪厂CAD纺织楼（科工楼） 纺织楼 CAD纺织楼 老光仪厂 科工楼充电桩 玉泉科工楼充电桩 电瓶车充电桩 kegong kegonglou',
  52:'土木楼 土木馆 土木科技大楼 智泉路科工楼 科工楼智泉路 科工楼旧图 29号楼 我就在楼下 听声寻人 tumu tumukeji YQ107',
  143:'液压老楼 老液压楼 流体传动和控制工程中心 流体实验室 液压实验楼 叉车 设备通道 码垛 hydraulic',
  144:'建筑物理实验楼 液压新楼 机械电子学系 建物楼',
  145:'储氢楼 储氢实验室 金属氢化物实验室 液压充电桩',
  146:'铸工楼 铸工实验室 外铸工',
  148:'校庆倒计时牌 130年 百卅华诞 130周年校庆 2027 0521 求是启真 创新未来 校庆花坛 xiaoqing 倒数 倒计时钟',
  147:'高分子楼 新高分子楼 高分子大楼 聚合物 polymer',
  142:'数学楼 数学中心 数学科学研究中心 高等数学研究中心楼 数学科学图书馆 永谦数学楼 YSX 数学摆 摆波 露台 math',
  140:'老工控 工控老楼 工控所 工业控制 控制系 遥控车',141:'工控新楼 新工控楼 新工控 工程控制中心 控制科学与工程学院 cse',
  139:'生仪 生仪楼 生仪大楼 生仪学院 生物医学工程与仪器科学学院 周亦卿楼 周亦卿大楼 周一卿 双螺旋 bme zhouyiqing',
  113:'国旗杆 旗台 旗杆 草坪东端 升旗 一九八二届 国旗基座',
  103:'瑞幸咖啡店 瑞幸智泉路店 浙江大学玉泉校区店 求是便利7号底商 智泉路店 拿铁 luckin coffee',104:'求是茶叶店 求是茶叶 求是生活茶叶 茶叶销售',
  105:'面包 蛋糕 烘焙 咖啡 达克布雷',106:'果茶 奶茶',107:'亮点眼镜店 眼镜店',108:'肯德基浙大玉泉店 炸鸡 KFC 疯狂星期四',
  120:'十五舍 15舍 15号宿舍 十五号宿舍 学生15舍 dorm15 15she 14舍15舍',
  114:'八舍台阶 八舍长阶 公主楼',115:'32幢 U字楼 三十二号学生宿舍',
  109:'邮件 传达室 信箱',110:'紫牛社咖啡',111:'电信营业厅 天翼 手机',112:'留学生宿舍 国际教育学院 国际教育大楼 竺可桢大楼 ICZU',
  96:'老和山顶 山顶 小路 休息坪 laoheshan',97:'山顶观景台 观景平台 秦亭山顶 qintingshan',
  0:'正门 东门 东2门 东二门 东大门 校门口 浙大路 zhengmen dongmen',1:'中轴线 草地 lawn 毛像草坪',4:'图图 玉泉分馆 自习室 自修室 200流通借阅大厅 300教师研究生阅览室 301自修 401理工科参考书 501报刊阅览室 漂流借书卡 书库 找书 tushuguan library',
  7:'体育馆 球馆 gym',8:'操场 跑道 运动场 田径 足球 track',9:'永谦剧场 永谦楼 活动中心 永谦学生活动中心 乐队 校园乐队专场 散场前再来一首 节奏 音游 返场 yongqian yq',
  10:'大U 大优 1舍 一宿 大you dayou',11:'靓园食堂 亮园 食堂 liangyuan',12:'2食堂 二餐 西餐 配餐 麦斯威 麦思威 麦斯威餐厅 麦思威餐厅 麦斯威咖啡 麦思威咖啡 生活空间 咖啡西点 杯中玉泉 咖啡拉花 拉花纪念卡 自助餐 明档 自选餐厅 二楼自选餐区 maisiwei maisiweicanting maxwell',
  13:'新桥 东门 树人路 车行入口 求是路口 xinqiao xqm',14:'西溪路 北大门 beimen',15:'南大门 nanmen 石虎山路',16:'曹楼 曹光彪大楼 曹光彪高科技大楼 主楼 cgb',
  137:'外楼梯 折返梯 192阶 天台 教七楼梯',138:'化学系 教八入口 化学楼 教八门口',17:'老和山脚 七教 7教 教7 影视厅 高塔',56:'化学系 化学楼 教八 8教 教8 八教',18:'后山 草坪 图书馆后 情人坡 qingrenpo',135:'木桥 折桥 情人坡水池 小池塘 情人桥 图书馆后',136:'亭子 情人坡亭 小亭 亭台 石涧',19:'1食堂 一餐 节气菜',
  22:'小桥 东1门 东一门 人行桥 小桥头 xiaoqiao xqm',24:'逸夫馆 邵科馆 邵馆 邵逸夫馆 邵逸夫科学馆117 117报告厅 学术报告厅 会场 讲座 剧场 纸飞机 shaokeguan skg shaoyifu Shaw',25:'竺老 老校长 竺校长 竺可贞 铜像 zhukezhen zkz',
  26:'东区 篮球 篮球场 投篮 课后七球',27:'毛像 毛泽东 毛泽东像 毛主席雕像 毛主席塑像 主席像 毛爷爷 石像 maoxiang maozhuxi maozedong',
  28:'喷泉 水池 环岛 许愿 水上飞 fountain',29:'雕塑 北池 团结向上 双泉 坐下看双泉',30:'雕塑 南池 团结向上 双泉 坐下看双泉',31:'费公亭 feigong',32:'求是石',
  33:'西迁路 西迁之路',34:'母子 雕塑',35:'数学 雕塑',36:'西大门 石虎山路 ximen',37:'泳池 游泳馆 游泳场 七舍浪花杯 自由泳 自由游泳 随便游 长池 短池 25米 50米',
  38:'新桥小场 足球',39:'投篮 课后七球',40:'网球场',42:'小足球场 西区运动场',43:'老和山门 后校山门 laoheshan laoheshanmen 求是小路门 求是门 后山 山门 老和山 719级台阶 登山入口 qiushixiaolu',
  44:'山顶 719 登山 纸翼',45:'秦亭山',46:'衍庆寺',47:'BG树 bgshu 雪松',48:'界碑',53:'磕头机',
  57:'4食堂 第四食堂 四餐 食天一隅 二楼食天一隅 自助称重 sishitang shitianyiyu',58:'浙大医院 校医院 玉泉医院 医务室 门诊 药房 求是鹰眼 反应挑战 长焦 视力表 yingyan xiaoyiyuan yiyuan xyy hospital',
  59:'3食堂 三食堂 三餐 怡家馆 轻食沙拉 地方风味 小乐惠 怡膳堂食街 小火锅 玫瑰简餐 刀削面 四面采光厅 怡膳堂二楼 yishantang',60:'清真餐厅 清真食堂 民族食堂 民族风味 minzucanting qingzhenshitang',
  49:'老行政楼 第十一教学大楼 第11教学楼 教十一侧门 玉泉记忆 校史拼图',50:'第十二教学大楼 第12教学楼 航空航天学院 物理学院',
  61:'后勤 产业楼',62:'瑞幸咖啡店 瑞幸新桥门店 浙大玉泉新桥门店 拿铁 luckin coffee',63:'乒乓球馆 兵乓 乒乓室 新桥门乒乓球房 球拍 pingpong table tennis',66:'7舍',67:'教十三 教13 13教 十三教 第十三教学楼 第十三教学大楼 原行政楼 信息与电子工程学院 信电学院',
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

import {getControlScheme,keyLabel} from '../../../../engine/controls'
import {mapDatabase} from '../distribution'
import {version,notice} from '../../../../platform/distribution'
import levels from '../data/levels.json'
import roadbook from '../data/yuquan.json'
import {guideIntro,guideTable,guideControls} from '../../../../ui/guide'
import {flightGuide} from '../../../../ui/roaming/guide'
import {downloadFile,btn} from './ui'
function bindings(){
  const legacy=getControlScheme()==='legacy'
  return [
 ['步行',['W A S D','也可按方向键移动，可在设置里改为转动镜头'],['Shift','按住奔跑'],['空格','跳跃'],[keyLabel('interact'),'交谈、摸猫、接委托或坐下'],[keyLabel('mount')+' / 0','骑上身边的车，附近没车就拿出长板'],[keyLabel('boost'),'步行冲刺 8 秒，停步暂停计时'],[keyLabel('item'),'按住蓄力，松开投纸飞机或踢球'],[legacy?'Z':'V','来一段即兴舞蹈']],
 ['同学互动',[legacy?'Shift+G':'G','面向附近同学打招呼'],[keyLabel('punch'),'近身挥拳'],[keyLabel('kick'),'飞踢，图书馆内改为查看借书卡'],[legacy?'G':'Shift+G','解锁纸翼后原地起飞']],
 ['驾驶',['W / S','加速、刹车和倒车'],['A / D','左右转向'],['Shift','消耗能量冲刺'],['空格','手刹漂移回能，长板则是起跳'],[keyLabel('mount')+' / 0','下车或收起长板'],['Q','鸣笛，连续鸣笛会招来巡逻车'],['R','脱困并回到附近的道路']],
 ['空中',['G','腾空后展开纸翼，再按收起'],['A / D','向两侧转向'],['W / S','俯冲加速或抬头减速'],['Shift','消耗能量爬升'],['R','穿环挑战中从当前风环前重新起飞']],
 ...(import.meta.env.MODE==='portable'?[]:[flightGuide()]),
 ['视角',['鼠标','默认锁定环视，按住 Alt 点按钮。解锁后按住拖动，单击画面恢复锁定'],['&#96;','锁定鼠标连续环视，再按释放。此键在数字 1 左侧'],['滚轮','调节跟随距离'],[keyLabel('perspective'),'在跟随和第一人称间切换。1 跟随、2 第一人称，3 开关远景。驾驶时可看车内仪表'],['X','驾驶时按住回头看'],[keyLabel('pin'),'保存步行位置，Shift+R 返回'],[keyLabel('selfie'),'步行时进入人像，拖动构图，P 拍照，6 或 Esc 返回'],['P','打开玉泉相机，＋ / − 变焦，空格拍摄，Esc 返回'],[legacy?'O':'N','切换背景音乐'],[keyLabel('hideHud'),'显示或隐藏界面']],
 guideControls('取用随身载具，点「本校用车」叫车和挑选同行猫')
] as [string,...[string,string][]][]
}
export function manual(touch:boolean){
  const table=guideTable(bindings())
  return guideIntro('毕业展，差五个签名','完成任意五项不同的委托，接上同学去永谦看烟花。也可以把作业先放一边，骑车逛校园，收集纪念章，或在「装备」里打开「特技场地」，骑车飞跃大草坪。')+`
  <div class="guide">${touch?'':table}<article class="key-card"><h3>触屏操作</h3><p>左侧摇杆移动，右手拖动空白处转动镜头。驾驶时向上推加油，向下拉刹车或倒车，左右倾斜转向。点右上角眼睛换镜头。点地图设置导航，点左上角打开委托或查看导航全程，点暂停后可选「校园生活」查看履历。${import.meta.env.MODE==='portable'?'':'想去其他校区，选「跨校旅行」。'}靠近别人时，点屏幕中的交互按钮。</p><p>滑翔时向下拉摇杆抬头。相机内可以捏合缩放，点圆形快门拍照。手机默认横屏。竖着进入时将手机向左横放，想竖着玩可回标题页选「竖屏玩」。</p></article>
  <article class="key-card"><h3>放学小贴士</h3><p>黄色菱形是委托，金色「求」字是纪念章。把地图放大，找粉色的猫和白色的车。踩上薄荷色弹跳盘后展开纸翼，可以飞过屋顶。</p><p>撞翻路锥、猛撞或连续鸣笛都会引来校卫队。小地图上红色扇形表示你被看见了，黄色表示搜寻，虚线圈是最后的目击点。绕到楼后，或利用直道甩开它们。高速贴身错车能补充冲刺能量。被拦下也会保留全部收藏。</p></article>
  <article class="key-card"><h3>出校门，逛小店</h3><p>打开地图点「查找地点」，在搜索框输入「大U」「教三」或「奶茶」。停在木纹路牌旁按 E 或点「看路牌」，预览四个方向的路线。左右换方向、上下选地点、回车导航。在校门分类里可以找七个出入口。沿地面出入校园要经过校门，大车要走宽门。</p><p>一舍和二舍之间有古茗。新桥门和智泉路各有一家瑞幸。下车进店到柜台点饮料，选一个持续 90 秒的效果，试试平地起飞。</p></article>
  <article class="key-card"><h3>坐进驾驶座</h3><p>上车后，从标准视角按一次 ${keyLabel('perspective')} 或点一次眼睛，换到第一人称。路口前，仪表会显示方向和距离。仪表底部的灯条表示加速余量，刹车时变红。拖动镜头可以看车窗外，松手后视线会回正。</p><p>打开地图搜「秦亭山」，导航到山脚后下车，就能接上步行路线。选「落日 GT」试试夜里的阵雨，留意后视镜里的车和前方的行人。</p></article>
  <article class="key-card"><h3>永谦剧场 · 乐队专场</h3><p>搜「永谦剧场」，到广场按 E 或点「乐队专场」开演。也能从正门进去，穿过池座沿两侧台阶登台，或走门厅两边的楼梯到二楼看全场。按 R 回广场。</p><p>点「合奏」切到更难的「主奏」。音符进圈按 F，菱形入框按 J。触屏点对应的半边，遇到双拍就一起按。按 Esc 暂停，再按一次离开。结束后可保存本场三张照片组成的纪念票。</p></article>
  <article class="key-card"><h3>小车大作业</h3><p>地图搜「教十」，下地按 E 或点「小车大作业」。环岛有两道跳板，车缝赛要穿过停车位。绿门给电容充能。开辅助时按住 W 或上推摇杆自动转向，左右随时接管。</p><p>Shift 加速，Q 甩尾，空格跳跃，C 换视角，R 回到上一门并加时 1.5 秒。Esc 暂停，E 收车。跑完一圈后到「装备 → 小实验」放车。两条赛道分开记时，最快圈会留下蓝色影子。</p></article>
  <article class="key-card"><h3>教一至教四 · 听课自习</h3><p>进门左侧是教室，右侧是自习室。沿走廊找侧翼教室，教三、教四后厅另有大自习室。走近课桌按 E 或点提示入座，再按 E 或移动起身。中央楼梯通往四楼，每层换到另一侧折返。小地图上的「课」「习」「实」代表教室、自习室和实验室。</p></article>
  <article class="key-card"><h3>校园生活</h3><p>点左上角「校园生活」或按 9，再选「故事与日记」。「一封来信」里的两次选择会改变故事的去向，四种结局都能收入校园日记。「校园一日」从摄影课开始，答完小测去永谦选社团，拍摄正门或在校园慢跑 80 米，再回一舍写日记。</p><p>在金色标记旁按 E 或点互动。想换个玩法，打开校园生活选择「切换玩法」。两条故事线分别保留进度。</p></article>
  <article class="key-card"><h3>教一至教四</h3><p>从正门走进教学楼，沿中央楼梯换楼层。顺着两侧走廊找教室，靠近空座按 E 或点互动坐下，移动就能起身。教三、教四的后厅还连着智慧自习室。</p></article>
  <article class="key-card"><h3>图书馆 · 漂流借书卡</h3><p>进馆后沿中央楼梯上二楼，电梯在楼梯左侧。自由探索时按 I（原分校键位 B）或点「电梯选层」，再按 1 至 5 或点选楼层直达。小地图的「上」「下」标记楼梯，「电」标记电梯。</p><p>二楼借还书台领卡，按 L 查进度。计时寻书要走到电梯口按 E 乘梯，下层书库走二楼书库中央的后梯。按 1 至 7 或点书脊核对索书号，拿错加 5 秒。离馆保留书签，回借还书台续读。集齐五张夹页可保存纪念卡。</p></article>
  <article class="key-card"><h3>北门取件</h3><p>在地图里搜索「菜鸟」，到北门内侧进站。走到收件台接单，在 50 秒内找到三件包裹，再回柜台交件。室内小地图的黄色指示目标货架，薄荷绿三角指向门外。拿错会扣时间。</p><p>想找下一枚纪念章、猫或摄影点，可以去启园店、玉泉店或玉古路的浙大超市问路。</p></article>
  <article class="key-card"><h3>教十八 · 云上玉泉</h3><p>搜「航拍」下车起飞。点编号飞往机位，显示「已入镜」再拍。推摇杆就能接管，拖动转向。返航后可以再起飞补拍。集齐六处就能合印，回标题前记得保存照片。</p><p>按 1–6 选景，空格拍照。WASD 移动，E 升高，Q 降低，Shift 加速，F 接管或对准，C 切视角，T 换光线，R 返航。</p></article>
  <article class="key-card"><h3>邵科馆 · 樱花合影</h3><p>地图搜「赏樱」，到树下步行时点「樱花合影」。换成「接花」，等一朵花飘进手心再拍。还可以拍夜樱，或让风吹起一阵落花。离开相机就回到原来的天气。</p><p>键盘按 E 换动作，T 换光线，R 起风，空格拍照。想在花雨里骑车，在设置里选「春樱」。</p></article>
  <article class="key-card"><h3>求是鹰眼</h3><p>在四食堂对面，从校医院的玻璃门走进候诊区，来到药房和挂号窗口之间。按 E 或点交互，在 18 秒内指出 12 次黄色图案的开口方向。</p><p>成功后打开相机，点 ＋ 切换至 200 mm 长焦。从草坪看过去，图书馆的红顶有多高？</p></article>
  <article class="key-card"><h3>课后七球</h3><p>在「足迹」中点课后七球，快速旅行到灯光球场。走进任意一块场地，按 E 或点交互提示开局。按住空格、Q 或「投篮」，指针进入薄荷色区后松开。七球满分 20 分，最后一投值 4 分。</p><p>单局拿到 13 分即可解锁弹簧鞋。在委托外徒步时，跳起后再按一次跳跃就能二段跳。</p></article>
  <article class="key-card"><h3>求是小路 · 719 阶</h3><p>从教七后方的山脚徒步上山，踏上石阶开始计时。按 E 或点「沿阶领跑」，按住前进就能沿小路转弯，也可以随时自由转向。加速提示出现时按跳跃，抓住七次冲刺机会。</p><p>抄近路、骑车、滑翔或快旅会中止计时。首次走完可从毅行岔口迎风起飞，一路飞回校园。</p></article>
  <article class="key-card"><h3>深夜食堂</h3><p>在地图里搜「麦斯威」，快速旅行到二食堂，到一楼西餐柜台帮忙配餐。24 秒内配好 5 份餐即可解锁扩音铃。自由探索时驾驶载具鸣笛，震飞路锥和纸箱，附近的巡逻车也会短暂让行。</p><p>一楼生活空间能点咖啡，选「试试拉花」画一杯玉泉，保存图片后端走。西餐台右侧的楼梯通往二楼自选餐厅。隔壁怡膳堂是三食堂，一楼有小火锅，门外两边的梯子通往二楼的玫瑰简餐、怡家馆和小乐惠。到半层平台记得转身。</p></article>
  ${touch?table:''}
  </div>`
}
const references=[
 ['浙大 E 校园','https://map.zju.edu.cn/index.html'],
 ['教十与生仪楼街景','https://commons.wikimedia.org/wiki/File:Yuquan_campus_28.jpg'],
 ['控制系楼梯塔参照','https://commons.wikimedia.org/wiki/File:Yuquan_campus_69.JPG'],
 ['玉泉校区平面图','https://www.zju.edu.cn/_upload/tpl/03/6a/874/template874/images/Yuquan.pdf'],
 ['校园导览','https://zdzsc.zju.edu.cn/_upload/article/files/63/81/38e17b7c4d929ade42eea02a815e/f185ea8b-8fdd-4273-afa5-125a628461d6.pdf'],
 ['浙大校园设计史','https://www.zju.edu.cn/2022/0408/c66108a2514991/pagem.htm'],
 ['玉泉教学建筑','https://www.zju.edu.cn/2016/1209/c32811a1515597/pagem.htm'],
 ['教学楼照片','https://commons.wikimedia.org/wiki/Category:Teaching_buildings_in_Yuquan_campus'],
 ['体艺部场馆介绍','https://tyys.zju.edu.cn/redir.php?catalog_id=172636'],
 ['体育馆实景','https://edp.zju.edu.cn/news/953'],
 ['田径场实景','https://www.zju.edu.cn/english/2018/0521/c19949a812628/page.htm'],
 ['浙大餐饮指南','https://zulg.zju.edu.cn/guide/food.htm'],
 ['怡膳堂改造与平面图','https://bbs.co188.com/thread-10488132-1-1.html'],
 ['二食堂入口与屋架','https://www.sohu.com/a/282498796_697365'],
 ['二食堂概况','https://www.zju.edu.cn/2018/0308/c33123a1513835/pagem.htm'],
 ['二食堂照片','https://k.sina.cn/article_6616823337_p18a64b62900100fqiu.html'],
 ['永谦剧场改造','https://zulg.zju.edu.cn/info/1021/93617.htm'],
 ['永谦实景','https://jp.trip.com/travel-guide/attraction/hangzhou/zhejiang-university-58281653/'],
 ['接驳车参考','https://zulg.zju.edu.cn/info/1173/6281.htm'],
 ['校园林荫道','https://www.ly.com/travels/1125356.html'],
 ['大 U 参考','https://k.sina.cn/article_7517400647_1c0126e4705902x9wm.html?from=edu'],
 ['正门参考','https://you.ctrip.com/sight/hangzhou14/5137791.html'],
 ['玉泉校区六十年图录','https://kknews.cc/zh-my/travel/xm53erg.html'],
 ['雕塑史料','https://acv.zju.edu.cn/site/bgxw_view.html?id=619'],
 ['夏公亭实景','https://img.pusa123.com/cms/file/20200121/6371521589065087746786728.pdf#page=78'],
 ['鸣春园','https://qiniu.attachment.usho.cn/www/upload/9ababaa0aaa6d518fdce3facbd6688a4.pdf#page=83'],
 ['正门报告树','https://tidenews.com.cn/video_detail.html?id=3027457'],
 ['书院界碑','https://zjrb.zjol.com.cn/html/2012-05/18/content_1516155.htm?div=-1'],
 ['正门正面与侧壁','https://commons.wikimedia.org/wiki/File:西湖_浙江大学玉泉校区东二门.jpg'],
 ['玉泉校庆倒计时现场','https://m.thepaper.cn/newsDetail_forward_33221614'],
 ['建校 130 周年揭牌','https://www.zju.edu.cn/english/2026/0601/c75270a3176910/page.psp'],
 ['大草坪东端升旗现场','https://mse.zju.edu.cn/2022/0509/c50924a2530753/page.htm'],
 ['大草坪与广场台阶','https://commons.wikimedia.org/wiki/Category:The_Lawn,_Yuquan_campus'],
 ['玉泉景观','https://www.sohu.com/a/116444739_269042'],
 ['求是小路','https://hznews.hangzhou.com.cn/wghz/content/2020-06/12/content_7752728.htm'],
 ['校界','https://www.openstreetmap.org/way/28907128'],
 ['玉泉门诊药房','https://zdyy.zju.edu.cn/2026/0920/c37598a3205773/page.htm'],
 ['启园店与古茗','https://zulg.zju.edu.cn/info/1196/6345.htm'],
 ['校园邮递与菜鸟','https://zulg.zju.edu.cn/guide/post.htm'],
 ['求是生活玉泉店','https://zulg.zju.edu.cn/info/1196/6347.htm'],
 ['国际教育大楼','https://commons.wikimedia.org/wiki/File:Yuquan_campus_37.JPG'],
 ['三舍实景','https://commons.wikimedia.org/wiki/File:20250628_Xuesheng_Sushe_San.jpg'],
 ['四舍实景','https://commons.wikimedia.org/wiki/File:20250628_Xuesheng_Sushe_Si.jpg'],
 ['校医院区域影像','https://www.google.com/maps/@30.26981,120.11979,20z/data=!3m1!1e3'],
 ['智泉路街景','https://map.baidu.com/poi/瑞幸咖啡%28浙江大学玉泉校区店%29/@13373004.29,3517134.4899999998,21z#panoid=09025200001504230710572056B&panotype=street&heading=261.63'],
 ['图书馆前景','https://www.zju.edu.cn/2016/1209/c32811a1515607/page.htm']
]
const link=(label:string,url:string)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
export function credits(){
  return `<div class="credits">
    <h2>GTA：求是之城</h2>
    <p>单人试玩版 v${version} · 独立创作的非官方校园游戏，供娱乐。人物、事件和驾驶规则均属虚构。地图按公开资料重建，部分位置、路况和立面经过艺术调整，不适合作为校内导航。</p>
    <h3>地图与实景考据</h3>
    <p>建筑轮廓、道路等地理数据来自 ${link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright')}。经裁剪和投影后的数据按 ${link('ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/')} 提供。不同年份的街景和航拍共同用于校对，商铺、出入口和道路情况可能已有变化。</p>
    <p>山体按 ${link('Mapzen Terrain Tiles','https://github.com/tilezen/joerd/blob/master/docs/attribution.md')} 的约 30 米网格重建。SRTM terrain data courtesy of the U.S. Geological Survey. 按 3 米网格估算校内起伏，为建筑和球场保留水平台地。游戏坡度、台阶和路线高差仅供游玩参考。仅有方位描述的景观在地图中标注为约位。</p>
    <p class="sources">${references.map(([title,url])=>link(title,url)).join(' ')}</p>
    <p>实景照片仅用于观察建筑形制。玩家角色与选角头像沿用 sadlywo 的校园漫游，原始模型来自 tevy.dev 与 MakeHuman（CC0）。场景、图标和贴花由项目绘制。树皮、草坪、天空、石材与路面使用经处理的 ${link('Poly Haven · CC0','https://polyhaven.com/license')} 纹理。</p>
    <h3>声音与技术</h3>
    <p>《放学路上》《最后一圈》、永谦专场《散场前再来一首》和校园环境声均由 Sound 为本项目生成。车辆、脚步、猫叫和道具声使用 Web Audio 实时合成。</p>
    <p>原创程序与文档采用 ${link('MIT 许可','https://github.com/jc371115833-cmd/qiushi-city/blob/main/LICENSE')}。地图、字体等资源的许可与来源单独列出。欢迎到 ${link('GitHub','https://github.com/jc371115833-cmd/qiushi-city')} 反馈地标偏差。</p>
    <p>三维渲染采用 Three.js。标题与题字使用 Ma Shan Zheng，仪表数字使用 Barlow Condensed。字体遵循 SIL Open Font License 1.1，库与字体的许可全文随游戏提供。</p>
    <div class="button-row">${btn('data','导出地图数据','map')}${btn('licence','保存许可全文','download')}</div></div>`
}
export function saveSources(data:boolean){
  if(data)downloadFile(mapDatabase(roadbook,levels),'yuquan-osm-odbl.json','application/json')
  else downloadFile(notice,'YUQUAN.txt','text/plain;charset=utf-8')
}

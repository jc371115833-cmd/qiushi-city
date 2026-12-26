import levels from './data/levels.json'
import roadbook from './data/yuquan.json'
import brush from './fonts/brush-lic.txt?raw'
import race from './fonts/race-lic.txt?raw'
import three from '../node_modules/three/LICENSE?raw'
import {icon} from './icons'
import {downloadFile,btn} from './ui'
const controls=[
 ['步行',['W A S D','向镜头前后左右移动'],['Shift','按住奔跑'],['空格','跳跃'],['E','交谈、摸猫、接委托或坐下'],['F','骑上身边的车，附近没车就拿出长板'],['Q','按住蓄力，松开投纸飞机或踢球'],['V','来一段即兴舞蹈']],
 ['驾驶',['W / S','加速、刹车和倒车'],['A / D','左右转向'],['Shift','消耗能量冲刺'],['空格','手刹漂移回能，长板则是起跳'],['F','下车或收起长板'],['Q','鸣笛，连续鸣笛会招来巡逻车'],['R','脱困并回到附近的道路']],
 ['空中',['G','腾空后展开纸翼，再按收起'],['A / D','向两侧转向'],['W / S','俯冲加速或抬头减速'],['Shift','消耗能量爬升'],['R','穿环挑战中从当前风环前重新起飞']],
 ['视角',['拖动','移动镜头，也可以用方向键转视角'],['滚轮','调节跟随距离'],['C','在标准、远景和第一人称间切换'],['X','按住回头看'],['P','打开玉泉相机，＋ / − 变焦，空格拍摄，Esc 返回'],['N','切换背景音乐'],['T','切换晴空、阵雨、山雾和金秋']],
 ['校园手册',['M','地图、定位、寻路和快速旅行'],['/','在大地图中搜索地标或店名'],['J','委托详情，可直接开始或重试'],['B','随时叫车、换装和挑选同行猫'],['H','查看操作指南'],['Esc','暂停游戏或关闭页面']]
] as [string,...[string,string][]][]
export function manual(touch:boolean){
  const table=controls.map(([name,...lines])=>`<article class="key-card"><h3>${name}</h3>${lines.map(([key,desc])=>`<div><kbd>${key}</kbd><span>${desc}</span></div>`).join('')}</article>`).join('')
  return `<div class="welcome"><i>${icon('plane',36)}</i><div><h2>毕业展，差五个签名</h2><p>完成任意五项不同的委托，接上同学去永谦看烟花。也可以把作业先放一边，骑车逛校园，收集纪念章，或在「装备」里打开「特技场地」，骑车飞跃大草坪。</p></div></div>
  <div class="guide">${touch?'':table}<article class="key-card"><h3>触屏操作</h3><p>左侧摇杆移动，右手拖动空白处转动镜头。驾驶时向上推加油，向下拉刹车或倒车，左右倾斜转向。点地图设置导航，点左上角打开委托，点暂停进入手册。靠近别人时，点屏幕中的交互按钮。</p><p>滑翔时向下拉摇杆抬头。相机内可以捏合缩放，点圆形快门拍照。手机横屏的视野更宽。</p></article>
  <article class="key-card"><h3>放学小贴士</h3><p>黄色菱形是委托，金色「求」字是纪念章。把地图放大，找粉色的猫和白色的车。踩上薄荷色弹跳盘后展开纸翼，可以飞过屋顶。</p><p>撞翻路锥、猛撞或连续鸣笛都会引来校卫队。多绕几栋楼，或利用直道拉开距离。被拦下也会保留全部收藏。</p></article>
  <article class="key-card"><h3>出校门，逛小店</h3><p>打开地图点「查找地点」，在搜索框输入「大U」「教三」或「奶茶」。在校门分类里可以找七个出入口。沿地面出入校园要经过校门，大车要走宽门。</p><p>一舍和二舍之间有古茗。新桥门和智泉路各有一家瑞幸。下车进店到柜台点饮料，选一个持续 90 秒的效果，试试平地起飞。</p></article>
  <article class="key-card"><h3>北门取件</h3><p>在地图里搜索「菜鸟」，到北门内侧进站。走到收件台接单，在 50 秒内找到三件包裹，再回柜台交件。室内小地图的黄色指示目标货架，薄荷绿三角指向门外。拿错会扣时间。</p><p>想找下一枚纪念章、猫或摄影点，可以去启园店、玉泉店或玉古路的浙大超市问路。</p></article>
  <article class="key-card"><h3>求是鹰眼</h3><p>在四食堂对面，从校医院的玻璃门走进候诊区，来到药房和挂号窗口之间。按 E 或点交互，在 18 秒内指出 12 次黄色图案的开口方向。</p><p>成功后打开相机，点 ＋ 切换至 200 mm 长焦。从草坪看过去，图书馆的红顶有多高？</p></article>
  <article class="key-card"><h3>课后七球</h3><p>在「足迹」中点课后七球，快速旅行到灯光球场。走进任意一块场地，按 E 或点交互提示开局。按住 Q 或「投篮」，指针进入薄荷色区后松开。七球满分 20 分，最后一投值 4 分。</p><p>单局拿到 13 分即可解锁弹簧鞋。在委托外徒步时，跳起后再按一次跳跃就能二段跳。</p></article>
  <article class="key-card"><h3>求是小路 · 719 阶</h3><p>从教七后方的山脚徒步上山，踏上石阶开始计时。按 E 或点「沿阶领跑」，按住前进就能沿小路转弯，也可以随时自由转向。加速提示出现时按跳跃，抓住七次冲刺机会。</p><p>抄近路、骑车、滑翔或快旅会中止计时。首次走完可从毅行岔口迎风起飞，一路飞回校园。</p></article>
  <article class="key-card"><h3>深夜食堂</h3><p>在足迹中找到「二食堂」，快速旅行后往前走，到一楼柜台帮忙打饭。24 秒内配好 5 份餐即可解锁扩音铃。自由探索时驾驶载具鸣笛，震飞路锥和纸箱。</p><p>餐台右边的楼梯通往二楼。沿着吊灯往前走，可以自习两小时，看看不同时刻的校园。</p></article>
  ${touch?table:''}
  </div>`
}
const references=[
 ['玉泉校区平面图','https://www.zju.edu.cn/_upload/tpl/03/6a/874/template874/images/Yuquan.pdf'],
 ['校园导览','https://zdzsc.zju.edu.cn/_upload/article/files/63/81/38e17b7c4d929ade42eea02a815e/f185ea8b-8fdd-4273-afa5-125a628461d6.pdf'],
 ['浙大校园设计史','https://www.zju.edu.cn/2022/0408/c66108a2514991/pagem.htm'],
 ['玉泉教学建筑','https://www.zju.edu.cn/2016/1209/c32811a1515597/pagem.htm'],
 ['教学楼照片','https://commons.wikimedia.org/wiki/Category:Teaching_buildings_in_Yuquan_campus'],
 ['体艺部场馆介绍','https://tyys.zju.edu.cn/redir.php?catalog_id=172636'],
 ['体育馆实景','https://edp.zju.edu.cn/news/953'],
 ['田径场实景','https://www.zju.edu.cn/english/2018/0521/c19949a812628/page.htm'],
 ['二食堂概况','https://www.zju.edu.cn/2018/0308/c33123a1513835/pagem.htm'],
 ['二食堂照片','https://k.sina.cn/article_6616823337_p18a64b62900100fqiu.html'],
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
 ['大草坪东端升旗现场','https://mse.zju.edu.cn/2022/0509/c50924a2530753/page.htm'],
 ['大草坪与广场台阶','https://commons.wikimedia.org/wiki/Category:The_Lawn,_Yuquan_campus'],
 ['玉泉景观','https://www.sohu.com/a/116444739_269042'],
 ['校内导览','https://zdzsc.zju.edu.cn/_upload/article/files/63/81/38e17b7c4d929ade42eea02a815e/f185ea8b-8fdd-4273-afa5-125a628461d6.pdf'],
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
    <h2>求是之城 · 玉泉放学后</h2>
    <p>独立创作的非官方校园游戏，供娱乐。人物、事件和驾驶规则均属虚构。地图按公开资料重建，部分位置、路况和立面经过艺术调整，不适合作为校内导航。</p>
    <h3>地图与实景考据</h3>
    <p>建筑轮廓、道路等地理数据来自 ${link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright')}。经裁剪和投影后的数据按 ${link('ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/')} 提供。不同年份的街景和航拍共同用于校对，商铺、出入口和道路情况可能已有变化。</p>
    <p>山体按 ${link('Mapzen Terrain Tiles','https://github.com/tilezen/joerd/blob/master/docs/attribution.md')} 的约 30 米网格重建。SRTM terrain data courtesy of the U.S. Geological Survey. 按 3 米网格估算校内起伏，为建筑和球场保留水平台地。游戏坡度、台阶和路线高差仅供游玩参考。仅有方位描述的景观在地图中标注为约位。</p>
    <p class="sources">${references.map(([title,url])=>link(title,url)).join(' ')}</p>
    <p>实景照片仅用于观察建筑形制。游戏中的模型、图标和贴花为项目制作，树皮、草坪、天空、石材与路面使用经处理的 ${link('Poly Haven · CC0','https://polyhaven.com/license')} 纹理。</p>
    <h3>声音与技术</h3>
    <p>玉泉电台收录《放学路上》《最后一圈》和校园环境声，由 Sound 生成。车辆、脚步、猫叫和道具声使用 Web Audio 实时合成。</p>
    <p>三维渲染采用 Three.js。标题与题字使用 Ma Shan Zheng，仪表数字使用 Barlow Condensed。字体遵循 SIL Open Font License 1.1，库与字体的许可全文随游戏提供。</p>
    <div class="button-row">${btn('data','导出地图数据','map')}${btn('licence','保存许可全文','download')}</div></div>`
}
export function saveSources(data:boolean){
  if(data)downloadFile(JSON.stringify({source:'https://www.openstreetmap.org/copyright',licence:'https://opendatacommons.org/licenses/odbl/1-0/',...roadbook,levels}),'yuquan-osm-odbl.json','application/json')
  else downloadFile([three,brush,race].join('\n\n\n'),'third-party-licenses.txt','text/plain;charset=utf-8')
}

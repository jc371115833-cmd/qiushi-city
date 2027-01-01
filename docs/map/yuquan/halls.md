# 图书馆、邵科馆、永谦剧场与数学楼

[地图校核索引](../README.md) · [修改地图](../../how-to/modify-map.md) · [复查机位与路线](../../how-to/testing.md#地图和建模)

## 玉泉分馆外观与两座雕塑

2026-12-28 核对。图书馆为地点 4，取景 3。馆前竺可桢像与草坪见[校园中轴](central-axis.md#图书馆前草坪)。

2026-12-31 补核南门厅，沿用主入口 (2, −504)，不改建筑外轮廓、台阶、路网、碰撞、楼层、快旅和取景点。

- [《浙江大学报》2010 年 1 月 15 日第 4 版](https://zdjy.zju.edu.cn/review/toReview?dbID=23&dbName=ZHEJIANGDAXUEBAO&sysID=39272)记载刘丹题写的金色馆名刻于黑色花岗石上。对照[浙大图书馆正面照](https://libweb.zju.edu.cn/_upload/article/images/5f/0d/838daba34ee2b84454cc2badbb85/b13e067f-34fc-4f98-900c-5569dc6ef6ff.jpg)及[游客近照](https://tr-osdcp.qunarzz.com/tr-osd-tr-space/img/0a56fdcd85e28c7b2f49bf03e162809f.jpg)，三个方牌每隔一组窗对准窗心。原来 20 组高窗让「书」字对着立柱，按正面比例改成 21 组。照片拍摄日期未知，开间数、牌宽、帘色和照明未实测。用项目字库模拟金字，未临摹手迹或添写落款。
- [馆名与楼层索引](../../../game/areas/yuquan/src/art/library/libraryFront.ts)共用程序绘制的图集。右侧固定玻璃上的楼层导视服务于游戏，非实景标牌。门内梁端和侧墙收进外墙，玻璃复用天空纹理。
- [专项测试](../../../game/areas/yuquan/tests/libraryFront.test.ts)覆盖窗心、牌面和自动门净空。已从地点 4 面向中门步行穿闸至借阅台，触控横屏完成五站寻书、三次搭梯和纪念卡保存。用 `node areas/yuquan/tools/scenery.mjs libDoor libGate libCompare libEntry libReadingNight --people` 复查白天、夜间和近门机位。门厅正面 `libGate` 同机位绘制从 185 次降至 182 次，近门 `libDoor` 玻璃反射多 1 次绘制。设备实测限桌面浏览器和触控模拟，未测真机。

### 屋面与水池

- 依据[图书馆正面](https://commons.wikimedia.org/wiki/File:Yuquan_campus_18.jpg)、[125 周年图集](https://www.thepaper.cn/newsDetail_forward_18656595)、[玉泉分馆图集](https://libweb.zju.edu.cn/56683/list.htm)与[暮色照片](https://tt.jxnews.com.cn/news/2542032)调整高出屋面的山墙、退台、屋脊、窗格、入口和前景绿篱。屋顶、雨篷、花境和池沿都可承托落地。树丛避开步道，经过草坪的同学绕开行道树。
- 保留[北池](https://www.openstreetmap.org/way/494814576)、[南池](https://www.openstreetmap.org/way/494814577)、[团结](https://www.openstreetmap.org/node/14144103787)和[向上](https://www.openstreetmap.org/node/14144103788)的轮廓或中心。对照[两池照片](https://mt.sohu.com/20161018/n470590784.shtml)，北池改为方形石座和 60 节点球架，南池改为高低立管和镂空螺旋。沿池边保留低矮压顶，靠入口一侧加高。
- 屋脊高度、钢管直径、球径约 4.2 米和螺旋立杆高度约 13.7 米均为图像估算。照片能看见环管和喷泉，喷头数量、整点时段、长椅点播、灯色与摆位由游戏设计。参考影像不随包分发。
- 复查机位用 `node areas/yuquan/tools/scenery.mjs jadeLibrary libCrease libBlueHour libAnniversary cageAcross coilAgainst cageNight coilLamp --people`。再用 `npm run test:browser -- jade library` 检查取景、起身和入馆。

## 玉泉分馆入馆及阅览空间

2026-12-29 复核。沿用下列建筑资料和原有五层可通行空间，补充正面窗下砖带、门柱石材、入口标识、二楼转向指引及各层电梯门。保留原有楼板、主梯、后梯、借书卡和地点 4。新增馆内自由选层和层号提示。直达功能及导视均为玩法设计，未核对现实中电梯的停靠或开放范围。[电梯测试](../../../game/areas/yuquan/tests/libraryLift.test.ts)覆盖自由选层和计时寻书期间的门口交互。

2026-12-27 保留[图书馆建筑轮廓](https://www.openstreetmap.org/way/255607738)、门前八级台阶、池边步道及馆后车道。主入口位于游戏坐标 (2, −504)，设有中央玻璃门、闸机、馆内宽阶和通往借阅大厅的楼梯。对照[图书馆正面](https://commons.wikimedia.org/wiki/File:16-03-31_Library_Building_Hanghzhou_University.jpg)和[背面照片](https://commons.wikimedia.org/wiki/File:Yuquan_campus_58.JPG)沿用红瓦、白框、窗下砖带及后部书库开间。

- [浙大图书馆的玉泉分馆图集](https://libweb.zju.edu.cn/56683/list.htm)用于核对门厅浅台阶、方柱顶部饰条、层索引、皮沙发、闸机、窗边木桌椅、金属书架、玻璃隔断和研讨圆桌。木纹、书脊、地砖、帘布、屏风及纪念卡插画均在本项目中用几何或 Canvas 绘制，未分发校方照片。
- [校方馆藏分布](https://libweb.zju.edu.cn/56246/list.htm)与[开放时间](https://libweb.zju.edu.cn/56252/list.htm)用于确认 200 流通借阅大厅、上下书库、300 教师研究生阅览室、301 自修室、401 理工科参考书阅览室、411 查收查引取件服务点及 501 报刊阅览室的名称和楼层。[2017 年分馆介绍](https://mt.sohu.com/20170417/n489144819.shtml)是 401 位于东南侧、300 门向和木质阁楼的历史线索。室内变迁有待复核。
- 目前没有实测分层平面图。层高、楼梯走向与级数、电梯位置和可达楼层、门禁开合、阅览区开间、家具、窗框、书架标牌、研讨区位置及灯光均属游戏近似。开放五层供步行探索，书库下层只能从上层书库后梯抵达。昼夜均可进馆。馆内导航、架号、索书号、书名、人物与故事只供游戏使用。

### 分馆布局与寻书测试

[玉泉分馆](../../../game/areas/yuquan/src/world/buildings/library.ts)的局部坐标以中门为原点，横向为 `u`，向书库为 `d`。楼板、楼梯、支撑面、闸机和家具的数据同时供 [内景](../../../game/areas/yuquan/src/art/library/libraryInterior.ts)、[路线](../../../game/areas/yuquan/src/navigation/roomRoute.ts)和[小地图](../../../game/areas/yuquan/src/ui/map/libraryMap.ts) 使用，室内导览在同一平面上逐层计算。修改几何后运行 `node areas/yuquan/tools/scenery.mjs libEntry libService libSteps libWindow libGallery --people`。场景仅在门窗不可见且镜头在馆内时隐藏室外绘制。新增开口要同步校核 [city.ts](../../../game/areas/yuquan/src/art/city.ts) 的视锥判断。

测试覆盖正门进出、乘梯、绕行书架、纸翼与车辆限制、可坐书桌、返回馆外和旧档续读。更改平面时同步检查 [专项测试](../../../game/areas/yuquan/tests/library.test.ts)、[交互回放](../../../game/areas/yuquan/tools/qa/library-check.mjs) 和窗景剔除。

[寻书流程](../../../game/areas/yuquan/src/activities/study/reading.ts)只在自由探索中运行。[存档](../../../game/areas/yuquan/src/save.ts) 按故事序号索引 `bookBest` 和 `bookNotes`，前者保存最佳用时，后者保存当前夹页下标、局内秒数与错取数。条目在 [margins.ts](../../../game/areas/yuquan/src/activities/study/margins.ts) 按序追加。更改编号、夹页数量或进度含义前应迁移旧档。脚本 `node areas/yuquan/tools/qa/perf.mjs lib libdesk libstack libwindow libgallery` 可复测室内遮挡与窗景性能。

## 邵逸夫科学馆与 117 报告厅（2026-12-27）

- 保留 [OSM 288874058](https://www.openstreetmap.org/way/288874058) 的建筑轮廓、周边[校道](https://www.openstreetmap.org/way/515866863)、[侧路](https://www.openstreetmap.org/way/515866865)与[无穷大雕塑](https://www.openstreetmap.org/node/13256116091)。正门中心使用[台阶线](https://www.openstreetmap.org/way/1449950316)的楼侧端点（−251.2，−435.1）。下端是道路中线，在靠楼路缘才开始起阶。24 号快速旅行点移到对面人行道（−251.51，−416.98）。取景 26 为「邵科馆 · 玻璃转角」。
- [入口正梯和侧梯](https://commons.wikimedia.org/wiki/File:Yuquan_campus_67.JPG)、[外廊及转角](https://commons.wikimedia.org/wiki/File:Yuquan_campus_68.JPG)、[2014 年转角照片](https://commons.wikimedia.org/wiki/File:浙江大学邵逸夫科学馆-ZJU_Shaw_Science_Hall.jpg)提供浅色瓷砖、深框幕墙、架空平台、混凝土栏板、雨篷、花盆和停车关系。[后勤修缮资料](https://zulg.zju.edu.cn/info/1021/4178.htm)与[校友活动照片](https://www.zju.edu.cn/2017/0522/c32861a1521172/pagem.htm)用于辨认年代差异。门上保留灯，电子屏文案由游戏自拟。三个梯段均按 14 级估算，平台高 2.31 米，塔顶高 20.78 米，前楼高 14.28 米。建筑基准面 15.225 米是游戏局部高程。侧梯、遮檐、停车点、屋面设备与背面窗带没有测量依据。
- 旧版浙大会场介绍（`we.zju.edu.cn` 服务指南栏目 131）曾列 117 为 223 人剧院式会场。2026-12-28 复查时原页无法打开，现有席位数待核实。参照[浙大活动现场](https://www.zju.edu.cn/2017/0522/c32861a1521172/pagem.htm)和[材料学院讲座照片](https://mse.zju.edu.cn/2019/1003/c50924a2048046/pagem.htm)重建弧形长桌、灰紫软席、木墙裙、浅色吸声板、吊装投影仪和红毯舞台。未找到经核实的当前内部平面图。门厅连接、12 排座号、过道、讲台方位、层高与各排级差均属游戏推断，仅开放门厅和 117。上课收起门外场景，课后开门。实时玻璃反光受画质与设备性能影响。
- 「纸飞机答辩」、听众、提问、屏幕、横幅和成绩单均为虚构游戏内容。参考照片只作目视校对，未将原图、照片中的人物或活动材料打入游戏。

## 邵科馆东侧樱花林（2026-12-28）

- [浙江大学《穿林而过，到春天来！》](https://m.thepaper.cn/newsDetail_forward_22264846)的玉泉段给出林地相对邵科馆的方向、早期植株比道路高约一米，以及 2019 年向道路两侧续种的记录。照片可辨树干分杈、低石坎、草地和黑色庭灯。与[学校平面图](https://www.zju.edu.cn/_upload/tpl/03/6a/874/template874/images/Yuquan.pdf)、[OSM 道路](https://www.openstreetmap.org/way/515866862)和 [Esri 俯视图](https://www.arcgis.com/apps/mapviewer/index.html?center=120.1160,30.26268&level=19&basemap=satellite)交叉核对林带与周边楼宇。未引入照片、航片或地图瓦片。
- 从智泉路往上看，数学楼在右，邵科馆在左。[地形定义](../../../game/areas/yuquan/src/world/scenery/cherryBank.ts)用道路中心的纵坡作基准，两侧另做种植坡和退台，保留现有交叉口，在靠近工控新楼处调整弯道。游戏中树木、灯位、石坎断面、缓坡开口、具体株数与弯道控制点按图估算，未逐株实测。「樱花坡」是游戏取景名。季节、灯光与接花动作为玩法。
- [渲染入口](../../../game/areas/yuquan/src/art/landscape/blossomWalk.ts)与碰撞共用坡面采样。改动后核对地点 150、取景 38，运行 `node areas/yuquan/tools/scenery.mjs cherryUp cherryDown cherryLights cherrySummer --people`。跑 `npm run test:browser -- spring weather` 对照雨天往返和春樱设置，不要用合影模式的临时天气覆盖存档。

## 永谦学生活动中心、剧场和门前广场（2026-12-27）

- 对照 [OSM 建筑 28728155](https://www.openstreetmap.org/way/28728155)、[广场 529020724](https://www.openstreetmap.org/way/529020724) 及 [Esri 卫星影像](https://www.arcgis.com/apps/mapviewer/index.html?center=120.118803,30.267466&level=19&basemap=satellite)，按扇形轴线重做主厅、两翼、侧面圆厅、升高的舞台塔和广场圆心。圆心在游戏坐标 (316.25, −300.69)，轴线角约 0.717 弧度。屋顶有视差，檐口高度和地面花纹为近似值。
- [浙江大学后勤集团的剧场改造图文](https://zulg.zju.edu.cn/info/1021/93617.htm)、[校园报道及剧场照片](https://tidenews.com.cn/tmh_news.html?id=68f9ace1a48ba90001f381d1)、[校网历史照片](https://www.zju.edu.cn/2016/0624/c33414a1519292/pagem.htm) 用于辨认弧形门廊、窗扇、阶梯、红色软座、首排桌席、木色墙面、舞台和大屏。[2001 年报道](https://edu.sina.com.cn/l/2001-11-22/18923.html) 记载过 960 座，游戏按此布置池座 18 排、楼座 8 排。年份不同，当前准确容量、排布、门数与折返楼梯尺寸均待核实。
- [theatre.ts](../../../game/areas/yuquan/src/world/buildings/theatre.ts) 统一局部坐标、两层过道、门洞、座椅碰撞、舞台、室内图和机位。地点 9 的落点在广场圆心外约 8 米处，标记与「永谦之夜」对准正门。送餐和毕业巡游在广场边停靠，毕业照在圆形铺地上面向剧场拍摄。天气、摄像机和步行脱困使用对应室内范围。
- 门厅海报、横幅、排练、演出曲目、灯光编排、对外开放条件和任务均为游戏创作。影像只用于核对空间关系与建模，无影像、瓦片或学校三维资源进入游戏包。

[永谦学生活动中心](https://jp.trip.com/travel-guide/attraction/hangzhou/zhejiang-university-58281653/)补充广场周边参考。

剧场采用局部横向 u 和进深 d，门厅、池座、楼座、LED 屏、[室内图](../../../game/areas/yuquan/src/ui/map/theatreMap.ts)和[毕业合影](../../../game/areas/yuquan/src/ui/media/graduation.ts)共用轴线和地面标高。调整门宽时要连同室内外可见性、角色和相机碰撞复测。用 `node areas/yuquan/tools/scenery.mjs yqRose yqFoyer yqStage yqCircle yqBand yqEncore` 对照场景。演出状态机在 [encore.ts](../../../game/areas/yuquan/src/activities/concert/encore.ts)，判定、舞台、灯光和节奏条以 [song.ts](../../../game/areas/yuquan/src/activities/concert/song.ts) 的播放时钟为准。断音时改用单调计时，恢复时预放一段音乐，不得重新计分。合奏和主奏的纪录在 `journal.gigs`，中途离场不发奖励。

## 永谦数学大楼与智泉路（2026-12-27）

- [浙大 E 校园](https://map.zju.edu.cn/index.html)搜索「数学」可看到「高等数学研究中心楼」。在玉泉校区，使用单位为数学科学研究中心，登记六层、建筑面积 6157 平方米。卡片所列建成年份为 2004 年。[浙大档案馆大事记](https://acv.zju.edu.cn/site/ztby_dsj_view.html?content=&currow=760&pagesize=10&searchday=&searchmonth=&searchyear=)与[校报落成典礼报道，需登录](https://zdjy.zju.edu.cn/review/toReview?dbID=23&dbName=ZHEJIANGDAXUEBAO&sysID=37412)另有 2002 年落成典礼的记载，未据此推断施工过程。楼牌不写年份。校园图的单楼缩略图未能加载，取形用三维视图、[公开外景照](https://so1.360tres.com/t01487378cb5357f077.jpg)及 [Esri 卫星影像](https://www.arcgis.com/apps/mapviewer/index.html?center=120.11717,30.26265&level=19&basemap=satellite)相互参照。
- 保留 [OSM 288874059](https://www.openstreetmap.org/way/288874059) 八个轮廓顶点。游戏按约 68 米的临街长边布置门廊，门轴距南端约 40.5 米，正面朝智泉路。南端依次按两层、四层、五层屋面退台，白色格架开孔透光。近照可见浅石材柱、树丛、草坡、蓝色路牌。格架 13 道内梁、各级退距、门位、树种和路牌细字都是比例估计。门前铺地沿原地形网格下坡，台阶和雨棚按同一个水平面计算。快旅 142 号朝向入口，摄影点 29 号从智泉路对面看向格架。为保留入口空间避开了原有的程序路灯布点，灯数随地图更新。
- [浙大图书馆院系资料室目录](https://libweb.zju.edu.cn/56616/list.htm)注明数学科学图书馆在玉泉数学中心大楼一楼，馆藏代号 YSX，不外借。书架、阅读桌、自动门、电梯和室外阶梯的精确位置无平面图佐证。「摆波快照」、分区标牌和开放露台是游戏内容。仅开放一楼部分房间和三层退台，不作为现实通行指南。没有打包外部照片、校图瓦片或第三方模型。

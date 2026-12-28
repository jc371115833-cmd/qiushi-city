# 怡膳堂、二食堂、四食堂与民族餐厅

[地图校核索引](../README.md) · [修改地图](../../how-to/modify-map.md) · [复查机位与路线](../../how-to/testing.md#地图和建模)

2026-12-27 校核。[浙大后勤餐饮指南](https://zulg.zju.edu.cn/guide/food.htm)、[2025 年 4 月餐线走访](https://zulg.zju.edu.cn/info/1021/88027.htm)和[2026 暑期服务表](https://zulg.zju.edu.cn/info/1036/100317.htm)分别列出两栋楼，二食堂在怡膳堂西侧。楼址参考[第三食堂轮廓](https://www.openstreetmap.org/way/196957135)、[第二食堂轮廓](https://www.openstreetmap.org/way/28907119)和[卫星俯视](https://www.arcgis.com/apps/mapviewer/index.html?center=120.12088,30.26864&level=19&basemap=satellite)。校方资料中「麦思威」「麦斯威」写法不同，门厅按后勤指南写麦思威，地图两种写法都能搜到二食堂。

**两栋楼的估算范围**　层高、精确踏步数、树池、室内柱距、桌椅密度、二食堂内梯位置和各档口的先后位置均有推定。照片年代不同，具体菜品、游戏中半小时用餐、咖啡效果、开放时间和排队方式属玩法设定。游戏不对应现实的就餐资格与营业公告。

## 怡膳堂（三食堂）

地点 59，取景 34。

- 怡膳堂按[改造照片及一、二层平面图](https://bbs.co188.com/thread-10488132-1-1.html)校正为南面出入口，14 个开间约 56 米，进深约 42.5 米。门前两株大树、花格墙、银灰字带、玻璃棚与两边对称的室外折返梯参照同一改造图集的正面照片。一层风味餐区用深色吊顶、蓝玻璃灯、矩形灯框和蓝背椅，二层玫瑰简餐、怡家馆和小乐惠用挑高折面顶、连续灯带、木桌及圆形卡座。餐线两端可走内梯。门前快旅与「怡膳堂 · 双梯」相册视线分开。复拍用 `node areas/yuquan/tools/scenery.mjs ysFacade ysTurn ysDoor ysFrames ysPot ysStreet ysCove ysLine --people`。
- 2026-12-28 复核南入口。上文改造图集中的花格砖与西梯照片用于区分前后两排花格、外露梁和树木分叉。东梯边停车与西侧林下照片用于校核绿地和车辆。入口两株香樟分别建模，以弧形路缘衔接门前沥青和两条步行线。沿花格墙能走到梯下，东侧有一辆自行车和两辆电动车可骑。两层各有独立的双扇玻璃门。树种、树高、枝条方向、车辆数量、备餐间陈设、门扇开合与梯下可通行范围按画面和玩法估算。复拍用 `node areas/yuquan/tools/scenery.mjs ysCompare ysPorch ysWindows ysShelter ysArches ysLattice ysGarden ysGrove ysRain --people`。
- 按两层平面图接通一楼西侧和二楼东侧的后排窗座，侧梯间与后厨界线分别处理。二楼[小乐惠窗口实景](https://zulg.zju.edu.cn/__local/5/B5/DD/AE03EDAA368D90971C4ACD205F6_A52E56E9_413C6.jpg)可见金色灯箱、五盏铜色吊灯、中央点单屏、两侧灶台和排烟罩。厨房纵深压缩，后排灯具和画框按大厅风格延续。复拍用 `node areas/yuquan/tools/scenery.mjs ysChef ysPassage ysLowRoom ysTopRoom --people`。

## 二食堂

地点 12，取景 17。

- 二食堂参考[浙大院的入口、西立面及餐厅照片](https://www.sohu.com/a/282498796_697365)及校方的[一楼西餐通道](https://zulg.zju.edu.cn/__local/3/B8/05/46C66BAB901C8E1E184E19F427C_6073855A_4CD6C.jpg)、[生活空间](https://zulg.zju.edu.cn/__local/A/50/94/7C73E475285B2E1C5D772E56DD2_6731A509_77AF2.jpg)和[二楼大厅](https://zulg.zju.edu.cn/__local/8/D2/9D/658A16689EC2F611873B25EF5FB_2CC28441_7D41D.jpg)。南门为青砖夹红线、深色钢雨棚和东段木立面，西门为耐候钢折板框住的通高玻璃山墙。一楼保留配餐挑战，西边可点咖啡。二楼为自选餐厅，中央过道走到底分向左右两侧取餐。复拍用 `node areas/yuquan/tools/scenery.mjs msCanopy msWest msEntry msCoffee msMeal msHall msTop msBuffet --people`。
- 2026-12-28 复核二食堂。上述设计院改造记录与[浙大开学报道](https://www.zju.edu.cn/2018/0308/c33123a1513835/pagem.htm)用于判断建筑原貌和一楼分区。[二食堂照片](https://k.sina.cn/article_6616823337_p18a64b62900100fqiu.html)补充室内装修细节。西门恢复屋脊与檐口间的连续斜面、半圆百叶、六盏矮灯、四个石球和两侧庭树，南侧保留深雨棚、竖向折边和对面松林。首层增加长桌木格、烘焙柜，二楼保留木桁架、吊灯和藤背椅。屋脊约 13.5 米、檐口约 9.3 米，由照片和轮廓比例估算。绿地边界、树木数量与姿态、门扇动作、灯位、商品种类没有实测。复拍用 `node areas/yuquan/tools/scenery.mjs msGate msGarden msWestNight msLawn msPorchRain msLong msPastry msBar msLights msDinner --people`。

## 怡膳堂与二食堂的坐标、楼梯和餐线

[怡膳堂](../../../game/areas/yuquan/src/world/dining/yishan.ts)和[二食堂](../../../game/areas/yuquan/src/world/dining/dining.ts)的局部 u 沿南立面向东，正 d 向楼内。怡膳堂使用整组局部坐标和 yBase 标高，渲染位置为 (u, h, -d)，模型入口在 [yishan.ts](../../../game/areas/yuquan/src/art/dining/yishan.ts)。二食堂由 [canteen.ts](../../../game/areas/yuquan/src/art/dining/canteen.ts) 以 Front 构建，交给 placeOnGrades 贴地。改楼梯请同时改脚底支持、楼板开洞、栏杆、[分层小地图](../../../game/areas/yuquan/src/ui/map/indoorMap.ts)、雨棚和救援。餐桌和柜台从两份布局数据生成。

柜台编号 8 属于生活空间，复用游戏咖啡菜单。可选的[拉花](../../../game/areas/yuquan/src/ui/games/latteUI.ts)和[纪念卡](../../../game/areas/yuquan/src/ui/media/latteCup.ts)是游戏内容，不占用古茗杯贴。buffet 动作编号 0 和 -1 分别属于二食堂二楼自选餐和风味明档，正数按 yStalls 顺序映射到怡膳堂。新增档口后核对点餐半径和服务提示。

二食堂西门和怡膳堂两层的玻璃门根据访客位置与楼层独立开合，改动见 [glassDoors.ts](../../../game/areas/yuquan/src/art/dining/glassDoors.ts)。上行折返和梯下步行共享一块投影，查询 yStairs 要传入角色的世界高度，与玩家脚底、屋顶落点和头顶碰撞一起复查。

[二食堂庭园](../../../game/areas/yuquan/src/art/dining/canteenGarden.ts)与树干碰撞用 dinePoint 定位。dinerCourt、dinerLane 和 dinerGrove 共同决定南侧地面和小地图。屋面和脚底共用 roofAt。改完跑 [secondCanteen.test.ts](../../../game/areas/yuquan/tests/secondCanteen.test.ts)，从快旅点经南门进店，从西门离开，再沿两端山墙检查纸翼落点。

怡膳堂[南庭](../../../game/areas/yuquan/src/art/dining/yishanGarden.ts)使用本楼坐标。门前两株香樟的枝条分别在 [canteenCamphor.ts](../../../game/areas/yuquan/src/art/landscape/canteenCamphor.ts) 定义，修改后跑 [yishan.test.ts](../../../game/areas/yuquan/tests/yishan.test.ts)，同时检查最低树叶、玻璃棚和牌匾的间距。

### 怡膳堂落座与集章

怡膳堂取餐仍推进游戏时间半小时。取餐后的 [Canteen](../../../game/areas/yuquan/src/activities/dining/canteen.ts) 只在当前访问中保留餐盘、座位和起身落点。玩家落座后按窗口名首次给章，离开食堂打包不计。两个怡家馆的饭菜和位置不同，印章共用。新窗口要同步检查 [plates](../../../game/areas/yuquan/src/activities/dining/tables.ts) 和[餐盘模型](../../../game/areas/yuquan/src/art/dining/mealTray.ts)。菜品组合、座位分配、同桌台词和集章都是游戏设定。手持道具从 trayItem 起分配给餐盘。调座位时一起检查 NPC 占座、桌边相机、起身退到原过道、左右手和餐具。测试用 [canteen.test.ts](../../../game/areas/yuquan/tests/canteen.test.ts) 和 `npm run test:browser -- table`。

## 第四食堂和食天一隅

2026-12-27 校核。[浙大校图](https://map.zju.edu.cn/index.html)显示第四食堂在校医院门诊楼东侧，楼宇卡片载有 1985 年和建筑面积 4655.3 平方米。[校图近景](https://map.zju.edu.cn/upload/entity/thumb/YQ35D-X%282%29.jpg)可辨浅色分格金属板、柱廊和树冠。结合[建筑外轮廓](https://www.openstreetmap.org/way/196956259)与[影像](https://www.arcgis.com/apps/mapviewer/index.html?center=120.12010,30.26952&level=19&basemap=satellite)区分南面四坡顶大厅、北侧较低的配楼和当中未封顶的天井。保留原建筑南边线作定位基准。俯视可见的檐口和图斑边线有数米出入，不将楼顶边线直接作为墙脚。

- [后勤就餐说明](https://zulg.zju.edu.cn/info/3591/75967.htm)确认食天一隅在二楼。[后勤餐饮指南](https://zulg.zju.edu.cn/guide/food.htm)列出一层大众餐和楼上称重餐线。[校方改造报道](https://tidenews.com.cn/tmh_news.html?id=67220b748ed15b0001731ddc)另提到点餐和包厢。
- 对照[一楼照片](https://zulg.zju.edu.cn/__local/5/A6/44/321F42DE4B94797DCBF556A2448_3D47CB79_6E141.jpg)做白梁、黑色明顶、成对吊灯、白柱和窗边圆桌。[二楼照片](https://zulg.zju.edu.cn/__local/C/F4/B7/5C7AAE2E736093BC0913BD303FC_B6E2A0B9_56526.jpg)可见木饰面柱、连续灯带、落地窗和浅色桌椅。餐台参考报道中的窗口画面，标牌、菜单和纹理为自制。参考影像不随包分发。
- 没有可核实的施工平面图。入口朝向优先按两侧道路处理，西门距南墙约 17 米、东侧小门约 11.5 米，门宽、字牌、树位、车位、室内折返梯、层高、餐线顺序、三间包厢数量和布置为推定。全天可用餐、每次耗时半小时为游戏设定。快旅落点对准西廊，与医院门诊和摄影点分开。复拍用 `node areas/yuquan/tools/scenery.mjs c4Roof c4West c4Entry c4Court c4East c4Dining c4Stairs c4Landing c4Line c4Up c4Box c4Weigh c4Night --people`。

[第四食堂](../../../game/areas/yuquan/src/world/dining/fourth.ts)为地点 57，正 u 沿南墙由医院朝网球场，正 d 向北，楼板相对 base 定位。模型的局部 z 为 -d。餐线编号 -3、-4、-5 依次为一层大众餐、楼上点餐和自助称重。[渲染入口](../../../game/areas/yuquan/src/art/dining/fourth.ts)按镜头所在楼层隐藏另一层的装饰，梯间保留两层。改楼梯需核对 fourthSteps、fourthSolids、decks 和室内小地图。称重台玻璃和吊牌会遮挡点餐时的相机，需同步修改碰撞高度。

## 民族餐厅

2026-12-27 校核。[校方教师手册](https://www.zju.edu.cn/_upload/article/files/1e/68/3e177a1143e984c10648d1ae6934/039ac3a5-b38c-4ae2-b108-3d4eb3db3a9a.pdf#page=187)、[后勤指南](https://zulg.zju.edu.cn/guide/food.htm)和[校园卡服务部说明](https://www.sohu.com/a/806030222_121124306)与[校图](https://map.zju.edu.cn/index.html)的「民族餐厅」轮廓互校，位置在怡膳堂西边、二食堂后、校园卡服务部南面。[建筑轮廓](https://www.openstreetmap.org/way/529027112)沿用四个顶点。校图还可见 L 形屋顶设备间及[后勤一侧照片](https://map.zju.edu.cn/upload/entity/thumb/YQ48DN-XB(1).jpg)。

按[后勤指南门前照片](https://zulg.zju.edu.cn/__local/7/D0/AF/15EBB0728DFAF07C102B35EC9B1_8B3E3117_6D712.jpg)手绘白色花带、蓝色门贴，搭建青色拱廊、交叉细格、深绿窗框、两级台阶与外开玻璃门。采用面向怡膳堂西侧小路的入口假设，门位、外廊总跨数和向背还未实测。快旅落点较旧版向北约 4 米，对准拱廊。[经营项目](https://zulg.zju.edu.cn/info/1037/89247.htm)用于区分餐饮类别。只开放一楼，室内布局、桌椅和装饰属玩法推定，未确认二楼用途。复拍用 `node areas/yuquan/tools/scenery.mjs ehGate ehDoor ehInside ehExit ehRear ehMap --people`。

[民族餐厅](../../../game/areas/yuquan/src/world/dining/ethnic.ts)保留编号 60 和原建筑轮廓，使用 shopFrame 沿第 2 至第 1 个顶点的方向定位。正 d 朝外，餐桌的 d 值是向内的进深。[拱廊](../../../game/areas/yuquan/src/art/dining/ethnicArcade.ts)的格栅、柱子和玻璃门与碰撞共用开间尺寸。室内座位复用 mealSeats，独立的局部光照与怡膳堂分开缓存。用餐动作编号 -2。

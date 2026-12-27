# 生仪楼、工控楼群与西侧实验楼

[返回地图校核](../../game/地图校核.md) · [复查机位与路线](../testing.md)

## 生仪楼与体苑路（2026-12-27）

- 以 [OSM 255607739](https://www.openstreetmap.org/way/255607739) 为底图，保留楼座。对照[生仪楼近景](https://commons.wikimedia.org/wiki/File:Yuquan_campus_76.JPG)、[街道与教十端楼](https://commons.wikimedia.org/wiki/File:Yuquan_campus_28.jpg)和[校方路线图](https://zdzsc.zju.edu.cn/_upload/article/files/16/25/41e7caa6475e9d0242acc859a47d/edcf1e51-00f0-4790-a305-ec9370ca7df1.pdf)识别与体苑路、创新路、教十八、教十的相对位置。楼名在[校报](https://zdjy.zju.edu.cn/review/toReview?dbID=23&dbName=ZHEJIANGDAXUEBAO&sysID=35415)可查。主展示面由原来的北侧通用门头改到东侧长边，按照片设置方孔砖屏、白色玻璃挑窗、中央大开口、横向雨棚、门前铺地和停靠车辆。139 号地标与 27 号相册机位都在原序列后追加。
- 校报提供架空、庭院、连廊和材料线索。[Esri World Imagery](https://www.arcgis.com/apps/mapviewer/index.html?center=120.117172,30.262654&level=19&basemap=satellite)上能看到矩形网格顶、西侧短挑檐与门前铺地。只用影像对照外观，未提取贴图，未将底图分发进作品。屋面与墙脚存在视差，庭院的实际边线、屋面材质、楼层净高、后门、柱距、车位数量及路缘坡度未实测。游戏设两翼高 23.63 米，天窗高 20.74 米，具体结构是估计值。
- [共享平面](../../game/src/world/buildings/bme.ts)供碰撞、渲染、室内小地图与 NPC 通行使用。游戏开放底层的四向通道，楼上只作景观。光学海报、双螺旋、灯光、庭院树池和角色都是原创设计，现实中的门禁与开放情况另以校方为准。

## 求是碑两侧与工控楼群（2026-12-27）

以[浙大 E 校园](https://map.zju.edu.cn/index.html)玉泉三维图的楼宇卡片核对楼名和楼层，对照[校方平面图](https://www.zju.edu.cn/_upload/tpl/03/6a/874/template874/images/Yuquan.pdf)与 [Esri 卫星影像](https://www.arcgis.com/apps/mapviewer/index.html?center=120.11717,30.26265&level=19&basemap=satellite)。保留 OSM 轮廓和已存地标编号。以下门位按楼边长度估算，图片仅在线下对照，游戏包只含原创建模与既有地图数据。

| 楼座 | 实景依据 | 游戏取舍 |
| --- | --- | --- |
| [教九](https://www.openstreetmap.org/way/30411679) | [校方近照](https://map.zju.edu.cn/upload/entity/thumb/YQ196DN-XB%282%29.jpg)、三维图，六层 | 端墙两片浅色瓷砖间设置小平台和栏杆，屋面设两间机房，门在环岛侧。23 号快旅移开路灯 |
| [教十](https://www.openstreetmap.org/way/30411678) | [校方近照](https://map.zju.edu.cn/upload/entity/thumb/YQ187N-B%284%29.jpg)、[从体苑路看向生仪楼](https://commons.wikimedia.org/wiki/File:Yuquan_campus_28.jpg)，六层 | 原来在创新路侧的入口、64 号朝向转至求是碑环岛侧挑檐。长墙南段为短窗，北端设置玻璃楼梯间。雨棚距南端约 19 米，台阶六级 |
| [教十八](https://www.openstreetmap.org/way/30411681) | [校方近照](https://map.zju.edu.cn/upload/entity/thumb/YQ201DN-XB%281%29.jpg)，三层，棕色墙、宽窗与绿篱。[旧门照](https://commons.wikimedia.org/wiki/File:Yuquan_campus_75.JPG)作补充参考 | 65 号从智泉路侧下坡上四阶，门上竖牌采用游戏简写，未还原现行机构名录 |
| [工控所楼](https://www.openstreetmap.org/way/30411680) | [校方近照](https://map.zju.edu.cn/upload/entity/thumb/YQ190N-B%282%29.jpg)、[控制系旧照](https://commons.wikimedia.org/wiki/File:Yuquan_campus_69.JPG) | 140 号，别名工控老楼。四层，保留折角，斜墙右侧入口，参考旧照主体与挑檐比例设计玻璃楼梯塔。照片未标朝向，是否确为这面墙待复核 |
| [工程控制中心楼](https://www.openstreetmap.org/way/288874060) | [校方门厅](https://map.zju.edu.cn/upload/entity/thumb/YQ176N-B%282%29.jpg)与[玻璃和铭牌照片](https://commons.wikimedia.org/wiki/File:Yuquan_campus_66.JPG)的玻璃分缝、左侧砖墙及铭牌位置吻合 | 141 号，别名工控新楼。五层。与数学中心相邻一面净距约八米，游戏把玻璃门厅放在朝邵科馆的长边。照片不足以证明精确位置，门位是推断 |

- [校史图文](https://kknews.cc/zh-my/travel/xm53erg.html)提到 1943 届同学捐赠的纪念钟曾在教十墙面。原物是否保留、钟面外观和确切墙位未证实。游戏把钟放在雨棚上方并同步游戏时间，摄影册第 28 号机位位于环岛。编号均从零起算。
- [入口参数](../../game/src/world/buildings/researchCourt.ts)共享台阶、雨棚底面与屋面标高。教十和教十八分别从坡下和坡上接近门厅。高差来自游戏地形，未实测，阶数、层高、树池、雨棚构件、停车数量与同学路线均含玩法设计。五栋楼本次开放室外台阶及雨棚下方，室内未开放。

### 教十遥控赛（2026-12-27）

「小车大作业」沿游戏里的教十门前车位、求是碑环岛及教九前弯道布置。教十停车区接环岛的铺地向路面延伸。赛道、跳板、旗门、社团、赛事和遥控车是游戏设计。赛道设施仅在挑战内显示，路网、校门、原建筑轮廓与纪念钟摄影位置不变。

## 石虎山路西侧实验楼群与充电车棚（2026-12-27）

以[浙大 E 校园](https://map.zju.edu.cn/index.html)玉泉图层里五张楼宇卡的名称、层数、缩略图为主。用[玉泉校区平面图](https://www.zju.edu.cn/_upload/tpl/03/6a/874/template874/images/Yuquan.pdf)、[浙大后勤楼宇清单](https://zulg.zju.edu.cn/info/1297/8494.htm)、校图三维轮廓和 [Esri World Imagery](https://www.arcgis.com/apps/mapviewer/index.html?center=120.1145682,30.263932&level=19&basemap=satellite)交叉比对各楼关系。原始 OSM 编号保留，路网、校界与西门位置不动。以下为校图查阅当日记录。米制尺寸来自游戏场景估算。

| 游戏地标及 OSM 轮廓 | 校图楼号及立面参考 | 校图记载 | 这次重建与判断 |
| --- | --- | --- | --- |
| 143 [液压楼](https://www.openstreetmap.org/way/1052939053) | [170](<https://map.zju.edu.cn/upload/entity/thumb/YQ170DN-XB(1).jpg>) | 1978 年，4 层 | 以四层楼梯间、三层长窗门楼、低跨厂房和天井组合代替等高整栋。[校内仪器页](https://atc.zju.edu.cn/instrument/detail-3823.html)标注流体传动和控制工程中心（液压楼）。红色屏幕、顶部窄窗、栏杆按校图照片做。 |
| 144 [建筑物理楼](https://www.openstreetmap.org/way/1052939640) | [163](<https://map.zju.edu.cn/upload/entity/thumb/YQ163D-X(1).jpg>) | 1982 年，3 层 | 修正后院凹口、白墙分段、树影与外机。[教师页](https://person.zju.edu.cn/0098004/0.html)与[另一教师页](https://person.zju.edu.cn/0092093)提到液压老楼、新楼。保留旧底图搜索词「液压新楼」，尚未核实与该楼的沿革关系。 |
| 145 [金属氢化物实验楼](https://www.openstreetmap.org/way/1052940480) | [160](<https://map.zju.edu.cn/upload/entity/thumb/YQ160N-B(4).jpg>) | 1994 年，3 层 | 储氢楼。分西端三层与较低的两层长翼，参考防盗窗、排管、灰白外墙和空调架。分翼层高未核实。 |
| 146 [铸工实验楼](https://www.openstreetmap.org/way/526831000) | [165](<https://map.zju.edu.cn/upload/entity/thumb/YQ165DN-XN(4).jpg>) | 1965 年，2 层 | 原先西门旁的五层占位楼改为两层。校图可见石墙及楼顶，巷内沿用早前街景推断的拼色贴砖与蓝门。落点设在围墙内，导航绕实验楼小院折角通行，不跨墙。 |
| 147 [新高分子大楼](https://www.openstreetmap.org/way/526830998) | [156](<https://map.zju.edu.cn/upload/entity/thumb/YQ156N-B(4).jpg>) | 2005 年，6 层 | 还原红砖、栏杆和转角竖向玻璃。结合屋面估计凹入的入口、平行翼楼与坡下停车位。 |

校图检索「玉泉液压充电桩」并对照两楼间蓝顶，在铸工与储氢之间设置遮雨连廊。棚柱、插座数量、线缆、停放车辆和充电标牌为场景设计。只用公开图像核对，不随包分发图像、校图模型或瓦片。

位置同步到实体墙、台阶、屋顶、院内铺装、标签、快旅、路由与两个新增摄影机位。楼层数取自校图，檐口高度、绿化、门洞、行走权限及室内外通道走向未经实测。液压楼可从门厅穿过内院，再从侧廊离开。齿轮泵和液压缸为原创游戏展陈。车辆、行人及灯具位置为游玩布置，不作为现实通行或充电服务指南。

### 液压楼门前的搬运委托（2026-12-27）

「师兄说就一箱」沿用上述校图 170 号楼的坐标系。阿策在游戏落点旁出现，第一箱与码放台在门厅左侧，两处取货点分列设备通道与院落东端。具体位置见 [freight.ts](../../game/src/activities/delivery/freight.ts)。作业区、托盘、货物、叉车、交接单和活动均为游戏虚构，任务结束后撤去。未增设道路、校门或楼内通行权限。保留本节两个摄影点，进入委托前后的院落日常状态一致。设备卷帘门外的两只纸箱、路锥和桶为常驻互动道具，位置按游戏尺度给装卸和通行留出空间。

## 补充图像来源

[教学建筑航拍](https://www.zju.edu.cn/2016/1209/c32811a1515597/page.htm)与[教学楼图集](https://commons.wikimedia.org/wiki/Category:Teaching_buildings_in_Yuquan_campus)用于校对院落、墙体和屋顶形制。

## 代码与验收

[叉车](../../game/src/activities/delivery/loader.ts)分为委托内的三层码放和自由驾驶。前者在 [装卸点](../../game/src/activities/delivery/freight.ts) 与 [货物模型](../../game/src/art/retail/freightYard.ts) 之间共享托盘高度，后者在 [散件模拟](../../game/src/simulation/playground.ts) 中挂接物体。改变叉齿位置时同时校准驾驶座读数、柱顶限高、转向和自动脱离。切换车辆或传送前在原地释放物体。

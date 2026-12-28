# 田径场、游泳池、体育馆与乒乓球房

[地图校核索引](../README.md) · [修改地图](../../how-to/modify-map.md) · [复查机位与路线](../../how-to/testing.md#地图和建模)

## 玉泉田径场、主席台与体苑路（2026-12-27）

- **位置与尺度**　[浙大体艺部](https://tyys.zju.edu.cn/redir.php?catalog_id=172636)记录的是 400 米标准跑道与天然草地。主场靠教一，新桥门足球场是另一处场地。以 [OSM 草坪](https://www.openstreetmap.org/way/494814572)四角求中心和长轴，对照[环道](https://www.openstreetmap.org/way/554475695)与[卫星图](https://www.arcgis.com/apps/mapviewer/index.html?center=120.11969,30.26581&level=19&basemap=satellite)。[世界田联技术资料](https://worldathletics.org/about-iaaf/documents/technical-information)中的 400 米标准跑道标线图（搜索 `400m Standard`）用于推定弯道半径和八条分道宽度。球门按[足球竞赛规则](https://www.theifab.com/laws/latest/the-field-of-play/)定宽高。游玩采用通长足球场，未照搬活动期间横向分场的临时白线。
- **实景可见**　[校友赛看台与航拍](https://tyys.zju.edu.cn/yszx/redir.php?catalog_id=852&object_id=69546)、[接力赛近照](https://tyys.zju.edu.cn/yszx/redir.php?catalog_id=25&object_id=69607)、[终点线朝教一方向](https://www.zju.edu.cn/english/2018/0521/c19949a812628/page.htm)。近侧直道有冲刺缓冲区、排水槽、内沿和道次数字。西侧中央高棚下是白色主席台、浅蓝靠背椅和窗房，两侧为低棚。南侧是旗杆、黄色肋木和教一。北弯道旁有投掷护笼、蓝垫、黄墙器材房与钢棚。
- **估算与验收**　[看台边界](https://www.openstreetmap.org/way/555050871)和[棚下道路](https://www.openstreetmap.org/way/555050874)约束上下层。柱距、净空、梯级、座位数、棚后立面、树位、围网开口和器材定位按不同年份照片估算。蓝垫弹跳仅在特技模式生效。用 `node areas/yuquan/tools/scenery.mjs lanePhoto laneTiers laneStore laneAerial --people` 检查地点 8 和摄影点 2。测试含环道朝向、球门、看台上下楼、起身和校车净空。

跑道弯心、直道、分道线和球门几何共用 [athletics.ts](../../../game/areas/yuquan/src/world/sports/athletics.ts)。[看台支撑](../../../game/areas/yuquan/src/world/sports/stadium.ts)与[看台模型](../../../game/areas/yuquan/src/art/sports/stadiumStand.ts)分开计算。改动时区分架空层道路与上层座位，保留两侧上下楼路线。用 [athletics.test.ts](../../../game/areas/yuquan/tests/athletics.test.ts)复查环长、碰撞、座位和足球得分。

## 新桥门足球场旁的乒乓球房

2026-12-27 校核。地点 63，取景 32。以[体艺部场馆说明](https://tyys.zju.edu.cn/redir.php?catalog_id=172636)、[校内服务通知](https://zulg.zju.edu.cn/info/1036/95557.htm)和[房屋轮廓](https://www.openstreetmap.org/way/28907124)确认地点与用途。[卫星图](https://www.arcgis.com/apps/mapviewer/index.html?center=120.1220172,30.2682129&level=19&basemap=satellite)上能看到球场与河道之间的狭长蓝灰屋顶及南端浅色顶棚。按 1646 平方米面积与屋顶比例估计，主体连门厅约 84.9 米 × 19.3 米。对照[校门方向街景](https://map.baidu.com/search/浙江大学玉泉校区小桥门/@13373369,3516777,21z,87t,-75.27h#panoid=2302520012230227192404604OI&panotype=street&heading=64.81&pitch=-2.41&l=13&tn=B_NORMAL_MAP&sc=0&newmap=1&shareurl=1&pid=2302520012230227192404604OI)留出围网和非机动车停车。该视角无法完整辨认门厅，招牌、借用台、储物柜、公告栏、入口位置和具体尺寸为推定。旧版校园三维地图仍有「旱冰场」标注，未采用作当前用途依据。

依据[2024 年重新开放报道](https://www.sohu.com/a/767249136_121124306)和[室内照片](https://q3.itc.cn/q_70/images03/20240327/e440d5e3b4714a34a46777fc2ba1f77e.png)，重做红色地胶与深色中道、蓝灰墙裙、成排高窗、挡球板、风扇、银色风管和条灯。按校方公布的 26 台排成两列，各台编号和挡板间距是游戏设计。调整沿河侧的局部高程，让球房地板与南门接平，保留外侧通道坡度。入口快旅与相册「新桥门 · 乒乓球房」共用朝向。复拍用 `node areas/yuquan/tools/scenery.mjs ppSign ppLane ppFront ppInside ppTable ppCross ppLast ppRoof --people`。

[乒乓球房](../../../game/areas/yuquan/src/world/sports/pingHall.ts)定义门槛、南门、门厅、球台、挡板和室内长凳。外墙以球房局部坐标建模，门前通道和球场围网使用校园坐标。变更门洞后同步复查 [city.ts](../../../game/areas/yuquan/src/art/city.ts) 的两处可见性判断，面向门外时不应误裁树木和路人。地形修正位于 [bake_grades.py](../../../game/areas/yuquan/tools/map/bake_grades.py)，不要手改 `levels.json`。

## 七舍和室外游泳池（2026-12-28）

从 37 号游泳池往西可见 66 号七舍，往东隔着树和河是浙大路。沿长池向北看，白色拱棚盖在短池上方。站在两池之间往南看，七舍南翼后方露出教十三。两栋楼都能从室外走到门口。

- [体艺部场馆介绍](https://tyys.zju.edu.cn/redir.php?catalog_id=172636)列出玉泉两座室外池，1982 年建成，2013 年翻修。结合[玉泉平面图](https://www.zju.edu.cn/_upload/tpl/03/6a/874/template874/images/Yuquan.pdf)、[长池轮廓](https://www.openstreetmap.org/way/340279991)和[俯视影像](https://www.arcgis.com/apps/mapviewer/index.html?center=120.12143,30.26564&level=19&basemap=satellite)判断两池相对位置、棚顶分跨、沿路车位和临河树带。
- [浙大后勤 2025 年 7 月清池记录](https://zulg.zju.edu.cn/info/1021/91257.htm)同时涉及玉泉与华家池。以两端背景能接上七舍和教十三的两张照片为依据，参考池岸排水槽、弯管扶梯、出发台、拱形桁架、围网、矮篱、南端绿扶手和北端两排窗。水色按开放游泳时的场景表现。
- [浙大 E 校园](https://map.zju.edu.cn/index.html)“学生宿舍七舍”卡片记录建于 1957 年、四层，建筑面积 9153.59 平方米。[工字形轮廓](https://www.openstreetmap.org/way/28664322)与[楼栋照片](https://map.zju.edu.cn/upload/entity/thumb/YQ252XN-DB%282%29.jpg)用于核对两翼和入口。白墙、浅黄窗下墙、竖向红褐色收边和空调参考池畔照片。远处红灰相间的楼按方位推断为[教十三](research.md#教十三与内院2026-12-28)北面。
- 游戏保留原始数据，沿场地长轴把 50 米和 25 米水面规整为八道。长池中心向东调整约 0.9 米，南端收正，给扶梯和人行带留出空间。池长、池深、分道、池门、标牌、车位、用房、楼梯及棚架尺寸均有估计。门禁、开放时段和屋顶可达性仅为玩法设计。

两池的水面、碰撞、遮雨范围与踏步以 [swimming.ts](../../../game/areas/yuquan/src/world/sports/swimming.ts) 为准。[池岸](../../../game/areas/yuquan/src/art/sports/poolDeck.ts)、[棚顶](../../../game/areas/yuquan/src/art/sports/poolRoof.ts)和[折射](../../../game/areas/yuquan/src/art/sports/poolOptics.ts)分开渲染。用 [poolSite.test.ts](../../../game/areas/yuquan/tests/poolSite.test.ts) 检查门柱、双向寻路、楼梯和楼前停车。复拍用 `node areas/yuquan/tools/scenery.mjs poolTop poolNorth poolBank poolBlocks poolStairs poolDusk --people`。

## 邵逸夫体育馆

[体育馆外观](https://edp.zju.edu.cn/news/953)用于对照门前台阶和入口关系。地点 7，取景 16。用 `node areas/yuquan/tools/scenery.mjs gym gymSteps gymSide --people` 查看正面、台阶和侧面。

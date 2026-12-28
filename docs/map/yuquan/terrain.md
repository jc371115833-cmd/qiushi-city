# 坡地、台阶、道路与导航

[地图校核索引](../README.md) · [修改地图](../../how-to/modify-map.md) · [复查机位与路线](../../how-to/testing.md#地图和建模)

[坡度](#校园内部的坡度) · [西区台阶与茶园](#西区台阶茶园与宿舍门前) · [九至十一舍](#九舍十舍十一舍和河边停车场) · [情人坡和教七](#图书馆背面的情人坡书库教七与教八) · [导视牌](#路口导视与道路名) · [上山导航](#大草坪两侧道路和上山导航) · [长板](#从图书馆沿求是北路滑回正大门) · [单车](#单车爬坡路线)

## 行人通行校核

2026-12-28 · 游戏内碰撞复测。调整 [NPC 步行折点](../../../game/areas/yuquan/src/simulation/crowd.ts)，小桥门行人走现有中央闸道，科工楼附近绕开附楼、路灯和树干。共调整 12 条行人路线。校门、地物、快旅落点和影集编号保持原位。这些折点只用于行人模拟，真实通行规则仍以现场为准。

在 `game/` 运行 `npx tsx --test areas/yuquan/tests/survey.test.ts`，沿每条闭合路线按最多 0.1 米间距采样。检测半径 0.31 米，含 0.05 米采样余量。改设施时另跑 `npm run test:routes` 核对玩家路线，按[测试指南](../../how-to/testing.md#地图和建模)带人物复拍。

## 校园内部的坡度

以 [Mapzen 的 SRTM 地表数据](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N30/N30E120.hgt.gz)生成底图，使用同一投影检查 [Copernicus GLO-30](https://registry.opendata.aws/copernicus-dem/) 在校内的起伏趋势。两者都会受到屋顶、树冠和雷达采样的影响。后者仅作独立比较，未混入游戏数据。地面参考包括[从校内上坡的步行记录](https://you.ctrip.com/travels/Hangzhou14/4140907.html)、[八舍与西区球场的高差](https://commons.wikimedia.org/wiki/File:Yuquan_campus_7.jpg)。

- [校内拟合](../../../game/areas/yuquan/tools/map/bake_grades.py)使用原始约 30 米间隔的高程作为大尺度约束，按道路横断面、建筑台地、运动场和照片中的局部高差求解。求是路往西升高，智泉路总体往北门降低，新桥门到西区球场有多段坡。独立地基保持水平。校内基础网格间隔为 3 米，[西侧接缝](../../../game/areas/yuquan/src/world/grades.ts)以西隔点取样，间隔 6 米。这些数值只描述模型网格，无法代表测量精度。坡长、坡度和台阶尺寸均为游戏估算。
- 2026-12-27 核对[石虎山路](https://www.openstreetmap.org/way/340656385)、[教七后路](https://www.openstreetmap.org/way/340272702)、[情人坡上方支路](https://www.openstreetmap.org/way/494814578)的走向和雷达高程趋势。[山路纵断面](../../../game/areas/yuquan/src/world/streets/hillRoads.ts)按中心线里程插值，向路肩外过渡到原山体，校准坡顶与 719 阶起点的衔接。弯道和岔路改用局部 1.5 米网格。这里的坡角、坡脚和切坡宽度是游戏重建，缺少道路施工标高。
- [物理](../../../game/areas/yuquan/src/simulation/motion.ts)、[碰撞](../../../game/areas/yuquan/src/world/campus.ts)和[铺装](../../../game/areas/yuquan/src/art/landscape/slopes.ts)共用地形三角形。车轮按纵横坡贴合，单车和长板下坡滑行较远，步行上坡较慢。[地形测试](../../../game/areas/yuquan/tests/grades.test.ts)检查接缝、主路坡度、双向滑行和路线累计爬升。按 M 选图书馆，从默认出发点沿导航路线爬升约 12 米。初速 8 米/秒的单车在求是北路靠教三处自由滑行 2 秒，上坡约 6.0 米/秒，下坡约 8.4 米/秒。教七外梯旁向西约 157 米，按住前进骑到求是小路入口附近约 19 秒，返回约 12 秒。
- 2026-12-28 校平[智泉大楼西廊](research.md)向后突出的翼部。离线求解后把楼底网格贴齐原有地基，在 `Z = -522` 接回原路面。只调整 `X = 150…186`、`Z = -519…-507` 范围内的 62 个高度点。车道爬升、长阶缓坡和背坡高度均为游戏估计。按[地图修改指南](../../how-to/modify-map.md)重算后跑 `node --import tsx --test areas/yuquan/tests/relief.test.ts areas/yuquan/tests/grades.test.ts areas/yuquan/tests/zhiquan.test.ts`。
- [地形文件](../../../game/areas/yuquan/src/data/levels.json)以米为坐标，沿 X 再沿 Z 排列。heights 为 Base64 编码的小端 16 位有符号整数，乘以 scale 得到局部高度。山体和 719 级台阶由 [relief.ts](../../../game/areas/yuquan/src/world/relief.ts) 接续。建筑模型和门洞高度沿用各自地面的相对值。

## 西区台阶、茶园与宿舍门前

- [八舍实景，2010 年 1 月](https://commons.wikimedia.org/wiki/File:Yuquan_campus_7.jpg)能看到从球场上行的石阶、石压顶、两侧灌木、照明、红灯笼、四层前楼、屋顶和后楼。结合[俯视图](https://www.google.com/maps/@30.2688669,120.1178109,19.5z/data=!3m1!1e3)、[八舍轮廓](https://www.openstreetmap.org/way/252087759)、[球场连线](https://www.openstreetmap.org/way/340654447)和[侧向台阶](https://www.openstreetmap.org/way/340654448)重建。从智泉路经球场到八舍分为小阶、球场、长阶和门前平台。游戏里主梯有 27 级，总高差约 4.08 米，踏步和挡墙均由画面比例估计。围网、路灯和球架有不同年代的处理。[公主楼别称](https://yz.chsi.com.cn/kyzx/kyrw/201803/20180312/1667136958.html)也能检索。
- [三十二舍，杭州网 2020 年 5 月实景](https://hznews.hangzhou.com.cn/wghz/content/2020-06/12/content_7752728.htm)从坡上看两列坡屋顶、两侧山墙、内廊、矮连楼、茶行。平面采用[建筑轮廓](https://www.openstreetmap.org/way/252081317)。[茶园北段](https://www.google.com/maps/@30.2702798,120.1172335,18.43z/data=!3m1!1e3)和[茶园南段](https://www.google.com/maps/@30.2689079,120.1164117,18.83z/data=!3m1!1e3)的范围作分块参考。茶垄以地形插值，全部种在校界外，不新增校门。11 块为游戏划分，近景行距、株高和分界有估计。
- [学生指南](https://mse.zju.edu.cn/_upload/article/files/8e/d3/c1c07d774880ac645aa5013f351c/8c39d975-3916-4c2d-b546-531b5e610ed2.pdf#page=9)、[后勤分区记录](https://zulg.zju.edu.cn/info/1036/3452.htm)及[国际教育学院住宿介绍](https://iczu.zju.edu.cn/iczuen/2024/0228/c66169a2881961/page.htm)用于区分楼号、片区及住宿类型。校内的[窄阳台](https://commons.wikimedia.org/wiki/File:Yuquan_campus_32.JPG)、[浅色墙面](https://commons.wikimedia.org/wiki/File:Yuquan_campus_33.JPG)和[弧形阳台](https://commons.wikimedia.org/wiki/File:Yuquan_campus_35.JPG)仅作样式参考，照片并未确认每一幢楼号。七舍按[平面轮廓](https://www.openstreetmap.org/way/28664322)和[俯视图](https://www.google.com/maps/@30.2667958,120.1210656,18.8z/data=!3m1!1e3)连接两翼与中间楼段，四层和池畔一侧的外观见[七舍与泳池](sports.md)。二十七至二十九舍为后排小型坡顶楼。
- [宿舍索引与短路](../../../game/areas/yuquan/src/world/buildings/dormRoutes.ts)记录了推定门面、入口间距和楼层。十四、十五舍依据[共同图斑](https://www.openstreetmap.org/way/255607731)共用一处到达点。地图可以查一舍至三十二舍。通道、雨棚、墙色、设备布置和层数有推断，室内暂不开放。检查见 [西区台阶](../../../game/areas/yuquan/tests/west.test.ts)、[数字别名](../../../game/areas/yuquan/tests/directory.test.ts)和 [坡地铺装](../../../game/areas/yuquan/tests/paving.test.ts)。复拍用 `node areas/yuquan/tools/scenery.mjs d8Photo d8Down d32Tea slopeTea d7Top d10Lane d25Lane d27Top --people`。

## 九舍、十舍、十一舍和河边停车场

2026-12-28 核对[浙大电子地图](https://map.zju.edu.cn/index.html)玉泉校区的楼宇卡片和立体图。底图按[九舍](https://www.openstreetmap.org/way/28664319)、[十舍](https://www.openstreetmap.org/way/28664320)、[十一舍](https://www.openstreetmap.org/way/28907112)的轮廓。校内轴向与正北有夹角，下文的南面指朝七舍的一面，东端指靠护校河的一端。

- **九舍 116**。卡片标为 2003 年、六层。[校方照片](https://map.zju.edu.cn/upload/entity/thumb/YQ245D-X%283%29.jpg)可见砖面、浅色挑板、深绿横栏和晾衣杆。西段退台采用图斑尺寸，阳台和角窗还参考[校内旧照](https://commons.wikimedia.org/wiki/File:Yuquan_campus_32.JPG)，旧照本身没有楼号。东端挑板只画外观，用途未核实。
- **十舍 117**。卡片标为 2003 年、8509 平方米、四层，立体图的开间排数和卡片不一致，照片链接失效。按轮廓面积约 1377 平方米估算，建筑面积约为基底的 6.2 倍。游戏暂留六层，需正面全景或竣工资料确认。阳台和四组屋面按立体图、[俯视图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/215858/437083)估计。[材料学院 2025 年返校记录](https://mse.zju.edu.cn/2025/0610/c50926a3060351/page.htm)提及原址重建和楼前水杉，树位按道路和视线布置。
- **十一舍 118**。卡片标为 1979 年、五层。[校方照片](https://map.zju.edu.cn/upload/entity/thumb/YQ330DN-XB%281%29.jpg)显示淡赭色墙面、浅色横带、窄窗框和外挂机。[学生指南第 9 页](https://mse.zju.edu.cn/_upload/article/files/8e/d3/c1c07d774880ac645aa5013f351c/8c39d975-3916-4c2d-b546-531b5e610ed2.pdf#page=9)区分九、十舍套间和十一舍无阳台的旧式宿舍。快旅落点沿内院步道靠前，便于看清楼号。
- [停车场边界](https://www.openstreetmap.org/way/529027108)与[车列俯视图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/215858/437084)用于确定位置与朝向。36 个车位、占用情况、环形车道、两轮车、入口雨棚、植被间距和屋顶构件均为估计。沿用推定门位，室内未开放。

[落点和楼层](../../../game/areas/yuquan/src/world/buildings/dormRoutes.ts)、[阳台和车位](../../../game/areas/yuquan/src/world/buildings/eastDorms.ts)、[建筑](../../../game/areas/yuquan/src/art/residence/eastBuildings.ts)与[套间立面](../../../game/areas/yuquan/src/art/residence/eastSuites.ts)分开维护。在 `game/` 执行 `node areas/yuquan/tools/scenery.mjs d9Step d9Clothes d9Court d10Lane d10Lot d11Campus d9Sky --people`、`node areas/yuquan/tools/arrivals.mjs 116 117 118`。运行[专项测试](../../../game/areas/yuquan/tests/eastDorms.test.ts)检查门前步行、阳台碰撞、借车和开出停车场。

## 图书馆背面的情人坡、书库、教七与教八

- 以[草地范围](https://www.openstreetmap.org/way/494814579)、[情人坡俯视](https://www.google.com/maps/@30.2655417,120.1146714,185m/data=!3m1!1e3)和[桥的俯视](https://www.google.com/maps/@30.265263,120.1149985,46m/data=!3m1!1e3)判断池、桥、树列与后路的位置。按[2024 年池边照片](https://bbs.zol.com.cn/dcbbs/d24_35413.html)采用贴水折桥、矮栏、涂白树干和临水灯。较早的[2016 年照片](https://commons.wikimedia.org/wiki/File:16-03-22_Laghetto_Yuquan_Campus.jpg)可见木桥，年代区别会影响外观。参照[凉亭与石沟](https://commons.wikimedia.org/wiki/File:Yuquan_campus_57.JPG)和[早期凉亭](https://commons.wikimedia.org/wiki/File:Yuquan_campus_17.jpg)，草坡两边向中间石沟落低。池边凹地与坡顶亭台有约 4 米多的游戏高差。桥面保持水平，两端单独衔接石岸。[地形轮廓](../../../game/areas/yuquan/src/world/scenery/hollow.ts)与[水边建模](../../../game/areas/yuquan/src/art/landscape/hollowPark.ts)中的折点、岸线、树株及步道有估算，特别是航片树冠下的地面。
- 图书馆的[书库背面](https://commons.wikimedia.org/wiki/File:Yuquan_campus_58.JPG)和[顶部天线](https://commons.wikimedia.org/wiki/File:Yuquan_campus_16.jpg)用于重建九排窄窗、两端塔楼、内凹楼梯间及屋顶设备。图书馆前厅、阅览层、书库屋面分别碰撞。运行 `node areas/yuquan/tools/scenery.mjs westBasin libBack --people`，前一机位与 2024 年照片同向，后一机位从后路看书库。
- 教七采用[楼体轮廓](https://www.openstreetmap.org/way/288874057)、[屋面俯视](https://www.google.com/maps/@30.2661417,120.1153228,93m/data=!3m1!1e3)、[塔楼与两翼](https://commons.wikimedia.org/wiki/File:Yuquan_campus_11.jpg)、[草坡上的视线](https://commons.wikimedia.org/wiki/File:Yuquan_campus_62.JPG)、[外梯](https://commons.wikimedia.org/wiki/File:Yuquan_campus_15.jpg)和[侧立面](https://commons.wikimedia.org/wiki/File:Yuquan_campus_9.jpg)。楼梯按可见层数分成 16 跑，单级约 16 厘米，共 192 级。级数与楼高为建模推断。楼顶通道、纸翼起飞和自动转向是游戏设定，不代表真实开放路线。
- 教八参照[化学系地址](https://person.zju.edu.cn/orgwyg/585783.html)、[侧面门廊](https://commons.wikimedia.org/wiki/File:Yuquan_campus_50.JPG)、[转角立面](https://commons.wikimedia.org/wiki/File:Yuquan_campus_52.JPG)、[面向草坪的一侧](https://commons.wikimedia.org/wiki/File:Yuquan_campus_59.JPG)和[屋面俯视](https://www.google.com/maps/@30.2644446,120.1149503,93m/data=!3m1!1e3)。门廊分五步踏上，楼体有 13 跨外肋、连续窗及屋顶设备。照片和航片年代不同，不能据此确认今天的招牌、管线和每台空调的位置。两幢教学楼均未还原完整室内。
- [池岸检查](../../../game/areas/yuquan/tests/hollow.test.ts)逐段走步道并在桥上双向骑行，检查地形拼接、椅子坐下和起身。[楼层检查](../../../game/areas/yuquan/tests/hillHalls.test.ts)走完双向外梯和化学系入口，检查楼顶取板、收板和展开纸翼。[浏览器实测](../../../game/areas/yuquan/tools/qa/stair-check.mjs)使用键盘和模拟触控跑上教七。浏览器地图可直接搜「教七外梯」「化学系门廊」「情人坡小桥」「坡上凉亭」。

## 路口导视与道路名

2026-12-27 核对[浙大玉泉校区导视系统公示](https://www.zju.edu.cn/2017/0413/c33481a1520615/pagem.htm)中的布点图、总平面图和道路指示牌。按 1 至 15 号将牌柱放在求是南北路、树人路、小桥门通道与创新路一带的对应街角。柱高 2.5 米，截面约 30 厘米见方，两相邻面各有 8 条折板。木纹、字面、箭头与线条由[路牌模型](../../../game/areas/yuquan/src/art/streets/streetGuides.ts)生成，图样没有打入游戏。

- 按[浙江大学后勤集团园林中心道路名单](https://zulg.zju.edu.cn/info/1036/2760.htm)和[行道树养护通知](https://zulg.zju.edu.cn/info/1036/3575.htm)修正「体苑路」用字，补录崇德路等相连路段。保留导入的 OSM 数据，在游戏道路对象中覆盖显示名。
- [校区图](https://www.zju.edu.cn/_upload/tpl/03/6a/874/template874/images/Yuquan.pdf)序号 29 与 E 校园名称有出入。按楼宇卡片区分智泉路的土木科技楼和崇德路的科工楼，见[教学与实验楼](research.md)。所列可导航地点采用游戏内可到达的入口，包含校园商店与收发服务。图书馆前、小桥门通道是方位描述。
- 公示是 2017 年方案，无法逐根确认现存状态、底座坐标、字面和朝向。[位置与指引](../../../game/areas/yuquan/src/navigation/wayfinding.ts)按现有道路和人行空间推定，避开树、灯杆和车道。[路口测试](../../../game/areas/yuquan/tests/wayfinding.test.ts)检查 15 个交互点、至少 233 次目的地选择和墙体通行。[浏览器检查](../../../game/areas/yuquan/tools/qa/street-check.mjs)从 11 号牌选菜鸟驿站，验证键鼠和触屏的导航、预览及全图往返。

## 大草坪两侧道路和上山导航

2026-12-27 修正[大草坪道路](../../../game/areas/yuquan/src/art/landscape/lawn.ts)的路面网格。沿用[草坪旁实景](https://commons.wikimedia.org/wiki/File:Yuquan_campus_79.JPG)校对过的停车位和树池布局。原来约 118 米的沥青和步道各用单块长面片跨过低处，求是北路局部覆盖车轮和标线。现在按游戏地形三角网切分沥青、人行道和车位线，路缘石逐段随坡铺设。没有挪动车道和楼体。游戏内坡度仍由地形数据及建筑地坪推算。

- [求是小路](https://www.openstreetmap.org/way/138576175)、[山脚道路](https://www.openstreetmap.org/way/340274466)与[老和山门](https://www.openstreetmap.org/node/5122377022)沿用已有投影。游戏在山脚道路末端分段，骑行或驾车至此后，下车接续山路。719 级的依据见[山脊步道](gates.md#老和山门和山脊步道)。逐级尺寸、停车点与限行提示按玩法设计，现实车辆规定未核实。
- [路线审查](../../../game/areas/yuquan/tools/route-audit.ts)按行人和汽车半径检查地标入口、路缘障碍、校界及山脚连接。[转向实测](../../../game/areas/yuquan/tools/qa/turn-check.mjs)核对道路各层网格和键鼠、模拟触屏的下车衔接。导航会避让停放车辆，借还及撞移后更新绕行成本。移动中的人车仍由玩家观察避让。

## 从图书馆沿求是北路滑回正大门

[下坡路线](../../../game/areas/yuquan/src/activities/sports/downhill.ts)按游戏路网取点，沿碧玉池北侧、主草坪旁的求是北路和门前广场绕行。中心线约 535 米，模型内净下降约 11.7 米。净高差由起终点地面相减得到，成绩卡上的高程曲线沿中心线取样。游戏中顺坡加速、过弯控制、讲义及终点旗均为虚构。路线不代表现实中可滑行或有交通管制。

[线路测试](../../../game/areas/yuquan/tests/downhill.test.ts)逐段检查各车道的净空，检验无输入、只换道和换道跳接三种结果。[画面检查](../../../game/areas/yuquan/tools/qa/roll-check.mjs)覆盖三种屏幕的指示、重赛、影子及成绩导出。手机竖屏保留三帧横排，桌面用单张抓拍。图像只保留在内存中，选择保存后由浏览器下载。

## 单车爬坡路线

2026-12-27 沿[图书馆北侧至山门的道路](https://www.openstreetmap.org/way/340272702)和[石虎山路](https://www.openstreetmap.org/way/340656385)设置两条游戏路线。前者全程在围墙内，止于老和山门前约 10 米，后者由西门外向山上折返，全程在校外。没有增开围墙缺口。两项可在委托册切换，切换时从起点发车。路线未更改地标和摄影机位。

- [里程和坡度采样](../../../game/areas/yuquan/src/activities/sports/cycling.ts)沿原投影平面折线每米取样，弯心局部平滑。游戏里程约 282 米和 461 米，累计正爬升约 14.2 米和 26.6 米，来自当前游戏地形。实地高差与车道宽度仍未测量。
- 两条比赛、计时目标、助威人群、门架、亮带与台词均为游戏设定。[专项校验](../../../game/areas/yuquan/tests/cycling.test.ts)检查行驶范围、固定障碍、委托人、救援位置与完赛。校外路线仅供虚拟游玩。

转向辅助只修正操控输入。`Climb` 保存本局响铃和分段，`Journal.bikeRuns` 按委托 ID 保留最快一局的分段和每秒 10 个姿态点。旗门和学生助威牌由 [raceFlags.ts](../../../game/areas/yuquan/src/art/sports/raceFlags.ts) 生成。改距离或换路时须同步检查旧纪录是否可继续对比、地图箭头、触屏双指操作和成绩卡。委托头像由角色编号映射到原有图集，同学再次出现可复用原头像。

## 夜景与地表显示（2026-12-27）

根据游戏内路灯模型坐标和地形高度生成灯光。正门、启园超市和古茗、菜鸟驿站、求是生活玉泉店与校医院在原有灯具附近估计受光范围。灯数、光源高度、色温和夜间亮灯状态为画面设计，未逐灯实测。大草坪两侧的铺地接入雨天反射。田径场铺地区分塑胶和草皮，避免地面叠色。

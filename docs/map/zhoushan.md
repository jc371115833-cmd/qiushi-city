# 舟山校区

[地图校核](README.md) · [游玩路线](../player/guide.md#舟山校区) · [素材与署名](../reference/assets.md#舟山校区)

## 启真塔与灯塔小径（2026-12-29）

**实景依据**　[浙大 2017 年的游步道记录](https://itc.zju.edu.cn/dangzb/2017/0618/c10702a519894/page.htm)、[校区航拍](https://www.zjuce.com/campus-45.html)、[塔身照片](https://y2.ifengimg.com/d048595168338e17/2015/0811/re_55c999a92922f.jpg)及 [OSM 步道 543898950](https://www.openstreetmap.org/way/543898950)。以图书馆中心为原点，沿用舟山地图的旋转角度。航拍和近照用于辨认山顶塔身与园路的相对位置，拍摄时间及建筑尺寸未现场复核。

| 固定机位 | 可复核的关系 | 估算与游戏处理 |
| --- | --- | --- |
| 大学精神石东侧 `(23, 156)` 朝东 | [灯塔小径](../../game/areas/zhoushan/src/towerTrail.js)先经过 `(38, 155)` 和 `(65, 157)`，再接山腰弯道 `(80.36, 162.37)` | 林间接驳段按游戏地形补绘。取横截面高侧铺设石阶，路宽 2.72 米，步数和坡度随地形调整 |
| 望海坡 `(102.79, 158.02)` 朝东北 | 经山顶岔口 `(115.67, 150.53)` 抵达塔前 `(128.27, 151.8)`，最后向北走入塔门 | 六个黄圈为委托检查点，末段转弯对正门厅。光照、夜间能见度与植被位置按游戏需要调整 |
| 03 启真塔 `(131, 153)` 朝西北 | [塔心](../../game/areas/zhoushan/src/lighthouse.js)位于 `(128.27, 144.76)`，入口在南面 `(128.27, 148.76)`。保留原有菜单编号 | [模型](../../game/areas/zhoushan/assets/models/qizhen.glb)的砖墙、栏杆与塔身按图像比例重建。观景台高于塔基 24.54 米。门厅、灯室、透镜与旋转光束为游戏设计，实际内部构造与开放范围未知 |

**复查结果**　路径、夜景、灯塔及委托的 13 项自动测试通过，覆盖沿线双向通行、地形高度、塔身模型、夜间状态及任务计分。手动复查可从 `/zhoushan/?start=beacon` 出发，沿黄圈上山，依次进门、登台和点灯。用 `/zhoushan/?start=tower&time=night` 复查未接委托时的自由点灯。详见[夜登启真塔](../player/guide.md#夜登启真塔)。

## 图书馆高台、北区环路与大学精神石（2026-12-28）

下图均从南门广场 `(-3, 319)` 朝北拍摄，Edge 视口为 1440 × 850。沿校名石墙两侧看行道树和杆件，右前方的红衣志愿者小潮可以介绍路线。

| v1.4.0 南门 | 新增迎新志愿者、分层树冠与路边杆件 |
| --- | --- |
| ![原版南门广场与中轴](../images/screenshots/zhoushan-south-v140.jpg) | ![小潮在南门广场向玩家招手](../images/screenshots/zhoushan-south.jpg) |

对照[舟山漫游 v3.7.0](https://github.com/sadlywo/zju-zhoushan-walk/tree/8afe848a0d3235fe37ef14f7cead3d87a05a4db5)和原有 [OSM 数据](../../game/areas/zhoushan/src/osm.json)核对游戏坐标。本次沿用建筑轮廓与道路数据，未作现场测绘。

| 站位和朝向 | 建模与通行处理 | 估算与待核实项 |
| --- | --- | --- |
| 图书馆前广场 `(0, 74)` 向北 | 图书馆落点从 `(-4, 104)` 前移。[南北两侧楼梯](../../game/areas/zhoushan/src/librarySteps.js)各有两段共 28 级，穿过中庭可到学生活动中心。正门下楼右转到[智海楼侧门](../../game/areas/zhoushan/src/libraryBase.js) `(-21.8, 34)`，原智海楼入口保留 | 以场景内楼宽和门厅为参照，高台约 4.2 米。台阶数量、侧门位置与室内连通关系为游戏设定 |
| 学生宿舍西侧沿环路北行，从路牌右转 | [北区道路](../../game/areas/zhoushan/src/grounds.js)以 OSM 道路 `543898188` 为基础，在运行时调整弯道和山体，为双向车道及遵义北楼、医务楼的步行入口留出空间。地图将医务楼标为校医院 | 路牌、转弯半径和实际可通行范围待核实。树木、路灯、电线杆与车辆碰撞按游戏规则模拟 |
| 启真塔西侧山脚，从西向东看[大学精神石](../../game/areas/zhoushan/src/spiritStone.js) | 石形、花带和竺可桢演讲摘句排布参考[2018 年 1 月 4 日的揭幕报道](https://www.sohu.com/a/214544890_683769)。横屏落点 `(25.35, 150.8)`，竖屏再向西退 2.15 米方便看全题字 | 报道未给出精确位置，游戏将石体放在 `(30.8, 150.8)`，尺寸与朝向按取景需要估算 |

**复查路线**　从图书馆沿中轴上下台阶并跳跃，检查鞋底是否贴合踏面，再进智海楼侧门确认没有跨层。分别从地图 16、17 号地标走进两栋楼，切到 18 号地标查看题字。回到图书馆前的冰蓝敞篷，检查路边杆件轻碰回正、倾倒后可通行。

**模拟结果**　[原作者的验收记录](https://github.com/jc371115833-cmd/qiushi-city/pull/2)中，Node.js 24.24.0 下通过了以下 18 项测试。在 `game/` 运行迁移后的命令可复查。覆盖了地标落点、精神石朝向、台阶高度、门厅通行、环路车道和碰撞响应。实际场地尺寸和开放情况待核实。

```sh
npx tsx --test areas/zhoushan/tests/campus.test.js areas/zhoushan/tests/library.test.js areas/zhoushan/tests/northCampus.test.js areas/zhoushan/tests/roadside.test.js
```

## 中轴立面与临湖台阶（2026-12-28）

![南门广场起跳，面向花带、石墙与图书馆中轴](../images/screenshots/zhoushan-gate.jpg)

**依据和取舍**　对照[浙大建筑设计研究院项目照片](https://www.uad.com.cn/case_detail/19.html)中的红砖门柱、石墙、灰瓦屋面、窗格和临湖立面。照片拍摄日期不详。以现有轮廓和门洞为基准，细化[南门及中轴牌坊](../../game/areas/zhoushan/src/centralAxis.js)、[图书馆挑檐、窗格及教学楼石屏](../../game/areas/zhoushan/src/facades.js)。石板分缝、浮雕纹样、花带与百叶开合为游戏表现，砖层数、出檐和台阶高度为估算，待近景和现场尺寸核实。委托的采样点和交付路线为游戏设计。

**复查**　在 Chromium 1440 × 850 下，从南门广场、原图书馆前机位 `(-4, 104)` 和码头分别向北看，核对门柱、分格窗和湖对岸的教学楼。在南门和图书馆前起跳落地，从码头上艇、返岸。于 `game/` 执行 `npx tsx --test areas/zhoushan/tests/facades.test.js areas/zhoushan/tests/missions.test.js` 检查门房与图书馆入口、临水边界、观测和送件路线。

## 南门广场至实验馆（2026-12-28）

本次对照 [sadlywo 的舟山漫游 v3.3.0](https://github.com/sadlywo/zju-zhoushan-walk/tree/e4dd448953d64157e32554345469ddae97616ea6) 的来源记录、[地理数据](../../game/areas/zhoushan/src/osm.json)和[出生点](../../game/areas/zhoushan/src/locations.js)核对。未标日期的图片拍摄时间不详，未作现场测绘。

**位置与朝向**　站在南门广场 `(-3, 319)`，沿校区主轴向北看图书馆。以图书馆中心为原点，单位为米，向南为 +Z。投影旋转角为 26.7°。坐标、出生点和机位均独立于玉泉。

| 区域 | 建模依据 | 估算与游戏处理 |
| --- | --- | --- |
| 南门、图书馆与湖岸 | [OpenStreetMap 校区边界](https://www.openstreetmap.org/way/482783619)、道路、湖岸及 23 处建筑轮廓。南门与红砖、灰瓦、院落参考[浙大建筑设计研究院项目实景](https://www.uad.com.cn/case_detail/19.html) | 楼高、室内分隔和启真塔山坡按游玩需要调整。湖畔皮划艇码头与六道浮标为游戏设施 |
| 北门与运动场 | [校区手绘图](https://images.chinasinew.com/mob/map/map-zs-1.jpg)和北门两侧的 [OSM 道路一](https://www.openstreetmap.org/way/543898185)、[道路二](https://www.openstreetmap.org/way/543898186) | 门址为估算，外街楼宇只做外观。跑道比场外低约 3.24 米是模拟值 |
| 圆池馆、近海馆与水声馆 | 校方的[操纵性实验系统](https://atc.zju.edu.cn/instrument/detail-1732.html)、[大型断面水槽](https://atc.zju.edu.cn/instrument/detail-1615.html)和[水池吸声构件](https://atc.zju.edu.cn/instrument/detail-1625.html)资料 | [实验馆模型](../../game/areas/zhoushan/src/halls.js)参考设备平面尺寸。观景台、通道、设备布置和运动效果为展示设计 |
| 南门以南的东海实验室 | [《舟山日报》2022-05-18 园区报道](https://epaper.wifizs.cn/zsrb/2022-05/18/content_9970926.html)及[海洋研究方向介绍](https://www.thepaper.cn/newsDetail_forward_25852292) | 压缩南门到园区的距离，以三座楼展示海洋研究设备 |

校内海工楼侧门、教育超市铺位和行政楼附近的地下车库按漫游路线设计。车库与地面共用平面坐标，[坡道和楼层高度](../../game/areas/zhoushan/src/garage.js)决定人物和车辆所在层。

**复查记录**　对照数据确认图书馆中心为 `(0, 0)`，北门出生点为 `(163.15, -321.43)`，皮划艇码头出生点为 `(234.6, 229.82)`。[校园测试](../../game/areas/zhoushan/tests/campus.test.js)现覆盖 18 个目的地与湖面、墙体的关系。在 Chromium 桌面视口（1440 × 850）从玉泉标题页进入舟山，选码头出发，按 E 登上橙色艇，面向第一对浮标，再按 E 成功返岸。这项记录使用当时的键位，现行统一键位用 F 上下艇。各处实际通行条件和开放时间仍待现场核实。

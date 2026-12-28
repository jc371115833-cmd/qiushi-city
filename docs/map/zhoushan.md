# 舟山校区

[地图校核](README.md) · [游玩路线](../player/guide.md#舟山校区) · [素材与署名](../reference/assets.md#舟山校区)

## 南门广场至实验馆（2026-12-28）

本次对照 [sadlywo 的舟山漫游 v3.3.0](https://github.com/sadlywo/zju-zhoushan-walk/tree/e4dd448953d64157e32554345469ddae97616ea6) 的来源记录、[地理数据](../../game/zhoushan/src/osm.json)和[出生点](../../game/zhoushan/src/locations.js)核对。未标日期的图片拍摄时间不详，未作现场测绘。

**位置与朝向**　站在南门广场 `(-3, 319)`，沿校区主轴向北看图书馆。以图书馆中心为原点，单位为米，向南为 +Z。投影旋转角为 26.7°。坐标、出生点和机位均独立于玉泉。

| 区域 | 建模依据 | 估算与游戏处理 |
| --- | --- | --- |
| 南门、图书馆与湖岸 | [OpenStreetMap 校区边界](https://www.openstreetmap.org/way/482783619)、道路、湖岸及 23 处建筑轮廓。南门与红砖、灰瓦、院落参考[浙大建筑设计研究院项目实景](https://www.uad.com.cn/case_detail/19.html) | 楼高、室内分隔和启真塔山坡按游玩需要调整。湖畔皮划艇码头与六道浮标为游戏设施 |
| 北门与运动场 | [校区手绘图](https://images.chinasinew.com/mob/map/map-zs-1.jpg)和北门两侧的 [OSM 道路一](https://www.openstreetmap.org/way/543898185)、[道路二](https://www.openstreetmap.org/way/543898186) | 门址为估算，外街楼宇只做外观。跑道比场外低约 3.24 米是模拟值 |
| 圆池馆、近海馆与水声馆 | 校方的[操纵性实验系统](https://atc.zju.edu.cn/instrument/detail-1732.html)、[大型断面水槽](https://atc.zju.edu.cn/instrument/detail-1615.html)和[水池吸声构件](https://atc.zju.edu.cn/instrument/detail-1625.html)资料 | [实验馆模型](../../game/zhoushan/src/halls.js)参考设备平面尺寸。观景台、通道、设备布置和运动效果为展示设计 |
| 南门以南的东海实验室 | [《舟山日报》2022-05-18 园区报道](https://epaper.wifizs.cn/zsrb/2022-05/18/content_9970926.html)及[海洋研究方向介绍](https://www.thepaper.cn/newsDetail_forward_25852292) | 压缩南门到园区的距离，以三座楼展示海洋研究设备 |

校内海工楼侧门、教育超市铺位和行政楼附近的地下车库按漫游路线设计。车库与地面共用平面坐标，[坡道和楼层高度](../../game/zhoushan/src/garage.js)决定人物和车辆所在层。

**复查记录**　对照数据确认图书馆中心为 `(0, 0)`，北门出生点为 `(163.15, -321.43)`，皮划艇码头出生点为 `(234.6, 229.82)`。[校园测试](../../game/zhoushan/tests/campus.test.js)覆盖 15 个目的地与湖面、墙体的关系。在 Chromium 桌面视口（1440 × 850）从玉泉标题页进入舟山，选码头出发，按 E 登上橙色艇，面向第一对浮标，再按 E 成功返岸。各处实际通行条件和开放时间仍待现场核实。

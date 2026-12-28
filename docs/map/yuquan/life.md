# 宿舍、沿街商店与校医院

[地图校核索引](../README.md) · [修改地图](../../how-to/modify-map.md) · [复查机位与路线](../../how-to/testing.md#地图和建模)

## 玉泉校医院（2026-12-28）

[校区平面图](https://www.zju.edu.cn/_upload/tpl/03/6a/874/template874/images/Yuquan.pdf)的 46 号与[四食堂和医院上空](https://www.arcgis.com/apps/mapviewer/index.html?center=120.11973,30.26979&level=19&basemap=satellite)对照。按[浙大 E 校园](https://map.zju.edu.cn/index.html)玉泉校区检索「医院」的三张楼宇卡片分栋。卡片中的层数与门牌照片用于手工建模，照片和校方地图不入包。

| 楼座 | 校方卡片与可见细节 | 游戏处理 |
| --- | --- | --- |
| [医院门诊 1](https://map.zju.edu.cn/upload/entity/thumb/YQ45N-B%281%29.jpg) | 四层，浅色墙面、成排的高低窗、空调外机 | 保留 58 号入口及一楼候诊区，主楼改为四层。调整屋顶机房、外窗和雨棚，玻璃门接近时自动打开 |
| [医院辅助用房](https://map.zju.edu.cn/upload/entity/thumb/YQ44D-X%281%29.jpg) | 一层，深色小门、红字、低檐，后方另有上层窗户 | 用门诊右侧的低矮建筑表示。檐上名称用卡片简写，未辨出照片上的字 |
| [医院住院部](https://map.zju.edu.cn/upload/entity/thumb/YQ43DN-XB%281%29.jpg) | 四层，竖向绿色玻璃带，横向浅色分隔，雨棚上立红字 | 取靠国际教育大楼的一翼。151 号落点朝向接待厅，病区门关闭。门前原来的一株树移至雨棚侧面，入口与门诊间可步行至中庭 |

三栋的合计占地沿用 OSM 的[医院轮廓](https://www.openstreetmap.org/way/252081342)。照片缺少全景，分界、入口朝向、楼高、屋顶设备、绿化及座椅位置均为估算。平面图的后街有独立条形轮廓，年代和现状待核实，仍保留后街实景所见的花坛与车道。两处室内均为游戏设计，无真实病区、患者资料或就诊功能。

- [玉泉校医院屋顶](https://www.google.com/maps/@30.26981,120.11979,20z/data=!3m1!1e3)与[校方餐饮指南](https://zulg.zju.edu.cn/guide/food.htm)用于分辨门诊楼、院落、四食堂和中间的道路。
- [玉泉分院介绍](https://zdyy.zju.edu.cn/37601/list.htm)、[一楼门诊药房](https://zdyy.zju.edu.cn/2026/0920/c37598a3205773/page.htm)、[二楼特检科](https://zdyy.zju.edu.cn/2026/0920/c37598a3205774/page.htm)和[三楼耳鼻喉科](https://zdyy.zju.edu.cn/2026/0920/c37598a3205792/page.htm)用于院名和楼层标注。可步行进一层门厅。候诊区纵深、挂号台、药柜和自助机按游戏体验布置，反应挑战为虚构。门诊与四食堂的快旅观察点分处同一条路两侧，地点判定也考虑门槛，防止进门时显示对街店名。复拍用 `node areas/yuquan/tools/scenery.mjs clinicAngle clinicLobby clinicExit clinicGlow --people`。运行 `node areas/yuquan/tools/qa/eagle-check.mjs` 在浏览器验证进门、按键、触屏、倒计时、存档与旋转屏幕后的等效焦距。

[楼体、通道与家具](../../../game/areas/yuquan/src/world/buildings/clinic.ts)与[感应门](../../../game/areas/yuquan/src/art/residence/clinicDoors.ts)使用同一门轴。`node areas/yuquan/tools/scenery.mjs clinicFront clinicSky clinicCourt wardFront wardEntry wardThreshold wardDesk wardExit --people` 查看两楼和院落。`npm run test:browser -- ward eagle` 检查步行进出和挑战，单测还会从辅助楼与住院部之间穿行到两处长椅。

## 启园店、古茗与北门菜鸟驿站

- [一舍附近航拍](https://www.google.com/maps/@30.26769,120.11969,20z/data=!3m1!1e3)、[求是生活启园店](https://zulg.zju.edu.cn/info/1196/6345.htm)与[店头照片](https://zulg.zju.edu.cn/__local/8/59/40/C6792930B5404D9C031DB2C889F_C414ACBE_563EC.jpg)显示一舍和二舍间的启园店（地点 70）与古茗（69）。对街是永谦活动中心。[求是生活玉泉店](https://zulg.zju.edu.cn/info/1196/6347.htm)是另一处门店。
- [校方邮递服务](https://zulg.zju.edu.cn/guide/post.htm)、[服务站实景](https://zulg.zju.edu.cn/__local/2/23/19/36FCE89C741CE8C559033594B49_9932534F_142E3.jpg)、[搬迁通知](https://zulg.zju.edu.cn/info/1297/8454.htm)与[地图位置](https://www.amap.com/place/B0H3NS149I)用于校对菜鸟驿站（地点 71）。
- [2026 年春季寄递通知](https://zulg.zju.edu.cn/info/1036/97097.htm)再次确认玉泉常设邮递服务站位于北门。2016 年资料中的新桥门自提点是早期布置，不能据此推断北门的室内格局。门口以现有站照中白砖立面、黑色门廊、三道浅台阶、透明门帘、两侧墨色玻璃和独立的菜鸟标识为依据。店内八区、货架、柜台及面单为游戏创作。
- 启园店与古茗按同一张店照的相对比例制作共用的竖木格栅、空调外机、双面值班亭、入门帘和红棕色地台。室内货架、茶饮台、菜单、宣传立牌和陈列品根据玩法设计。画面中的价格仅为游戏道具。

使用 `node areas/yuquan/tools/scenery.mjs qyPhoto qyFull teaCounter qyAisle postFull postPhoto postDesk postHall --people` 查看对应机位。`node areas/yuquan/tools/qa/shop-check.mjs` 检查柜台与触屏界面，`node areas/yuquan/tools/qa/parcel-check.mjs` 用桌面和模拟触控走完三件取件与回程。室内小地图直接读取游戏碰撞体。

## 一食堂与运动场地

[校园一食堂照片](https://www.zju.edu.cn/english/2026/0508/c19573a3160164/page.htm)与[校内运动设施](https://tyys.zju.edu.cn/redir.php?catalog_id=172636)用于一食堂（地点 19）的弧顶与窗口、球场类型、网球场和泳池。部分附属场地形状为估计。复拍用 `node areas/yuquan/tools/scenery.mjs hallOne hallRoad hallDine hallService hallLight hallSky --people`。

## 智泉路的老宿舍

[一舍照片](https://k.sina.cn/article_7517400647_1c0126e4705902x9wm.html?from=edu)用于对照宿舍立面。

- [三舍](https://commons.wikimedia.org/wiki/File:20250628_Xuesheng_Sushe_San.jpg)和[四舍](https://commons.wikimedia.org/wiki/File:20250628_Xuesheng_Sushe_Si.jpg)有 2025 年 6 月 28 日带相机位置的照片。参照照片重建三层端墙、乳白分格、暖黄色抹灰、棕红细窗、空调外机、落水管和楼号牌。四舍门前留出林荫道往楼内的入口。用 `node areas/yuquan/tools/scenery.mjs thirdPlane fourthPlane crossThird crossFourth --people` 对照，后两处隔着绿化带。
- [宿舍区上空](https://www.google.com/maps/@30.2685321,120.118865,19z/data=!3m1!1e3)可辨三、四舍的端翼和坡屋顶，五、六舍折线形平屋顶以及十二舍的长条坡屋顶。用地图楼廓建底，五、六、十二舍的门窗、楼高、屋面细节和绿化参照周围楼宇推断。法桐和中间分车带以道路位置及照片构图重建，未逐株测量。

## 树人路与智泉路的两家咖啡店

- [同时检索两家瑞幸](https://map.baidu.com/search/瑞幸咖啡%20浙江大学玉泉校区/@13373025.122339286,3516954.245,18.65z)会得到玉泉校区店和浙大玉泉新桥门店两条结果。前者为[智泉路求是便利 7 号底商](https://map.baidu.com/poi/瑞幸咖啡%28浙江大学玉泉校区店%29/@13372974.397080356,3517171.183214286,20.65z)，后者为新桥门内的[2025 年咖啡店点位](https://www.openstreetmap.org/node/13303018113)。两个地标保留不同入口，店内咖啡机、员工、吧台与橱窗，以及饮品效果均按玩法设计。
- 把[树人路 2015 年全景](https://map.baidu.com/search/浙江大学玉泉校区小桥门/@13373322.08,3516793.18,21z,87t,72.88h#panoid=09025200001504230613008756B&panotype=street&heading=211.36&pitch=-1.14&l=21&tn=B_NORMAL_MAP&sc=0&newmap=1&shareurl=1&pid=09025200001504230613008756B)与[通信中心记录](https://zulg.zju.edu.cn/info/1297/9050.htm)相互参照，保留靠桥的收发室、天翼营业厅和白色瓷砖平房。将较新的咖啡店放在远离桥的一端。斑驳法桐、白色蓝脚车道栏、减速带和灯杆参照街景重建，过街缺口及退距配合驾驶净空调整。收发室与电信的现状待核实。
- 小桥门旁的[紫牛社楼廓](https://www.openstreetmap.org/way/541825906)标注咖啡馆，另见[校园用电公告](https://zulg.zju.edu.cn/info/1297/8434.htm)、[紫牛咖啡创业沙龙报道](https://www.jiemian.com/article/1019031.html)。保留历史名称，门脸和色彩属推断。

## 教育超市门前

- [智泉路旧街景](https://map.baidu.com/poi/瑞幸咖啡%28浙江大学玉泉校区店%29/@13373004.29,3517134.4899999998,21z,87t,164.55h#panoid=09025200001504230710572056B&panotype=street&heading=261.63&pitch=0.39&l=21&tn=B_NORMAL_MAP&sc=0&newmap=1&shareurl=1&pid=09025200001504230710572056B)可辨退进的教育超市门廊、两翼低层铺面、偏南的花池与停车空地。结合[卫星图](https://www.google.com/maps/@30.2702514,120.1189258,20.2z/data=!3m1!1e3)、[校方玉泉店照片](https://zulg.zju.edu.cn/info/1196/6347.htm)用新门头替代老街景中的蓝色招牌。门口设促销台、遮阳伞、花盆，店内约 450 平方米、人工及自助结账有资料依据。货架、商品、后场属于估算。
- [求是茶叶](https://zulg.zju.edu.cn/info/1196/6344.htm)、[亮点眼镜](https://zulg.zju.edu.cn/info/1196/6343.htm)、[达克布蕾](https://zulg.zju.edu.cn/info/1196/6342.htm)三家的照片与地址作为造型依据。后勤早期名录与[2024 招选记录](https://zulg.zju.edu.cn/info/1037/84117.htm)中的茶叶铺号不同。地图将茶叶与果果茶标在超市以南，具体位置估算。达克布蕾的地图点在南侧，按[校方公告](https://zulg.zju.edu.cn/info/1037/77187.htm)优先取北侧求是便利 15 号。肯德基取[超市北侧智泉路 18 号北的地址](https://drivethruindex.com/restaurants/cn/zj/%E6%9D%AD%E5%B7%9E/kfc-RDG012)与地图点位。两翼的长度、分隔和窗宽均有推断，未确认店名的铺位不加品牌。

## 校医院后街与竺可桢国际教育大楼

- 同一位置的[街景反向视角](https://map.baidu.com/poi/瑞幸咖啡%28浙江大学玉泉校区店%29/@13373004.29,3517134.4899999998,21z,87t,164.55h#panoid=09025200001504230710572056B&panotype=street&heading=113.87&pitch=-0.46&l=21&tn=B_NORMAL_MAP&sc=0&newmap=1&shareurl=1&pid=09025200001504230710572056B)可见校医院背墙、层叠石花坛、行道树、地面停车格、绿化带、斑马线和弯向砖楼的支路。参考[卫星图](https://www.google.com/maps/@30.26989,120.1194611,19.1z/data=!3m1!1e3)和 OSM 的两条智泉路线位重建。车位、树间距、花坛和道闸根据 2015 年画面估量。求是茶业门旁的文字照低分辨率照片摹写，个别字难辨。
- [国际教育大楼 2013 年正面照片](https://commons.wikimedia.org/wiki/File:Yuquan_campus_37.JPG)显示挑空连廊、多道拱肋、玻璃雨棚、红灯笼和两侧红砖楼。门口参照[同日学院标识照片](https://commons.wikimedia.org/wiki/File:Yuquan_campus_36.JPG)。结合[留学生宿舍楼轮廓](https://www.openstreetmap.org/way/52160154)建模，入口及层高由照片比例估算，侧面、背面和顶面按可见部分延伸，门厅为外景。复拍用 `node areas/yuquan/tools/scenery.mjs intlWide intlDoor intlBridge intlRear superSide --people`。测试覆盖过街步行、车道转弯、空中过廊以及上、下两侧的碰撞。

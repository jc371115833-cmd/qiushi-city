# 华家池校区

维护者为 [sadlywo](https://github.com/sadlywo)。来源见[校园漫游开发记录](https://github.com/sadlywo/zju-zhoushan-walk/tree/8628db8bd4002e988b30f795a5efdb1c1105745e)和[区域署名](NOTICE.txt)。本区与玉泉、舟山及其他校区并列，独立加载和存档。网页版入口为 `/huajiachi/`，游玩时按 C 打开选角页，点「切换校区」前往其他校区。离线单文件仅含玉泉。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动、角色、光照 | [入口页面](index.html) → [主循环](src/main.js)，[选角](src/spawn.js)、[时段](src/night.js)及本区 [角色](assets/character/)与[纹理](assets/textures/) |
| 地标与可进入的楼 | [平面数据](src/huajiachi.json)、[特征建筑与锚点](src/huajiachi.js)、[通行边界](src/campus.js)、[楼体和门厅](src/district.js)、[道路与景观](src/gardens.js) |
| 车位与环线 | [站点和路线](src/routes.js)、[驾驶](src/traffic.js)、[单车](src/bikes.js) |
| 华家池手记 | [站点顺序和得分](src/gameRules.js)、[引导和明信片](src/adventures.js)、[小游戏](src/games.js) |
| 数据与署名 | [地图导出](tools/database.ts)生成 `huajiachi-osm-odbl.json`，地点名称见[名称表](tools/labels.ts) |

[地图校核](../../../docs/map/huajiachi.md)使用 WGS84 经纬度 `(120.191, 30.2715)` 为原点，单位为米，+X 向东、+Z 向南。紫藤长廊和和平岛木桥在水面边界留出通道。试验田、花架、沿湖步道及住宅区有补绘。楼高、室内布局与开放范围按游戏需要估算。

[地点表](src/locations.js)按数组下标从 0 编号，菜单从 01 显示。首项是西门 `(-427, -165)`。手记的三站为植物园、紫藤长廊、和平岛，下标依次是 `1, 2, 5`。保留现有顺序，新地点追加到数组末尾。`huajiachi.explorer.3` 保存本区外观和出生点，`huajiachi.adventure.1` 保存手记进度、各站最高分及独立的练习纪录。调整字段前查阅[存档兼容](../../../docs/reference/codebase.md#存档兼容)。

## 最短复测

从 `game/` 运行 `npm run test:area -- huajiachi` 和 `npm run test:browser -- huajiachi:adventure`。手动检查前运行 `npm run dev -- --area huajiachi`。打开终端打印的本区地址。从凯旋路西门出发，按 N 接「寻荷」，到植物园抓拍蜻蜓，按 M 找单车，按 E 骑上，沿紫藤长廊从北到南穿过水面。换一辆汽车试驾并刹停，按 B 进一处开放楼宇，按 4、5 参观两侧房间。按 T 切换至夜间，检查门口照明。切到其他校区再回来，确认本区手记和出生点仍在。详见[玩家指南](../../../docs/player/guide.md#华家池校区)。

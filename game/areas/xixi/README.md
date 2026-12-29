# 西溪校区

维护者为 [sadlywo](https://github.com/sadlywo)。来源见[校园漫游开发记录](https://github.com/sadlywo/zju-zhoushan-walk/tree/8628db8bd4002e988b30f795a5efdb1c1105745e)和[区域署名](NOTICE.txt)。本区与玉泉、舟山及其他校区并列，独立加载和存档。网页版入口为 `/xixi/`，游玩时按 C 打开选角页，点「切换校区」前往其他校区。离线单文件仅含玉泉。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动、角色、光照 | [入口页面](index.html) → [主循环](src/main.js)，[选角](src/spawn.js)、[时段](src/night.js)及本区 [角色](assets/character/)与[纹理](assets/textures/) |
| 地标与可进入的楼 | [平面数据](src/xixi.json)、[特征建筑与锚点](src/xixi.js)、[通行边界](src/campus.js)、[楼体和门厅](src/district.js)、[道路与景观](src/gardens.js) |
| 车位与环线 | [站点和路线](src/routes.js)、[驾驶](src/traffic.js)、[单车](src/bikes.js) |
| 西溪手记 | [站点顺序和得分](src/gameRules.js)、[引导和明信片](src/adventures.js)、[小游戏](src/games.js) |
| 数据与署名 | [地图导出](tools/database.ts)生成 `xixi-osm-odbl.json`，地点名称见[名称表](tools/labels.ts) |

[地图校核](../../../docs/map/xixi.md)使用 WGS84 经纬度 `(120.13575, 30.2775)` 为原点，单位为米，+X 向东、+Z 向南。文三路衔接南北园，路宽和转角为车辆通行留有余量。北园部分宿舍及东侧楼群依据校园图补绘。楼高、室内布局与开放范围按游戏需要估算。

[地点表](src/locations.js)按数组下标从 0 编号，菜单从 01 显示。首项是南门 `(47.4, 380.5)`。手记的三站为世纪之光、田家炳书院、图书馆北楼，下标依次是 `1, 2, 9`。保留现有顺序，新地点追加到数组末尾。`xixi.explorer.3` 保存本区外观和出生点，`xixi.adventure.1` 保存手记进度、各站最高分及独立的练习纪录。调整字段前查阅[存档兼容](../../../docs/reference/codebase.md#存档兼容)。

## 最短复测

从 `game/` 运行 `npm run test:area -- xixi` 和 `npm run test:browser -- xixi:adventure`。手动检查前运行 `npm run dev -- --area xixi`。打开终端打印的本区地址。从南门出发，按 N 接「拾遗」，在世纪之光完成一局连字成诗，再到田家炳书院。按 M 找到单车，按 E 骑上，沿文三路到北园。换一辆汽车试驾并刹停，按 B 进一处开放楼宇，按 4、5 参观两侧房间。按 T 切换至夜间，检查门口照明。切到其他校区再回来，确认本区手记和出生点仍在。详见[玩家指南](../../../docs/player/guide.md#西溪校区)。

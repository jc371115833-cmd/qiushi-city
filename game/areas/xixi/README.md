# 西溪校区

维护者为 [sadlywo](https://github.com/sadlywo)。来源见[校园漫游开发记录](https://github.com/sadlywo/zju-zhoushan-walk/tree/8628db8bd4002e988b30f795a5efdb1c1105745e)和[区域署名](NOTICE.txt)。

网页版从 `/xixi/` 进入，单文件版只含玉泉。从天目山路南门穿过南园，沿文三路到北园。支线「拾遗 · 三张诗笺」在三处地标开启连字成诗。详见[玩家指南](../../../docs/player/guide.md#西溪校区)。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动和输入 | [入口页面](index.html) → [校区配置](src/main.js) → [手记适配](../../ui/notebook/play.js) → [漫游入口](../../ui/roaming/play.js)。[按键](../../engine/controls.ts)由[漫游输入](../../engine/controls/roaming.ts)分发 |
| 角色、时段和天气 | [选角与出生点](../../ui/roaming/spawn.js)、[时段切换](../../ui/roaming/day.js)、[夜景](../../engine/scene/night.js)和[天气](../../engine/scene/weather.js)。共用素材见[角色](../../assets/character/)与[纹理](../../assets/textures/) |
| 地标和楼宇 | [平面数据](src/xixi.json)、[特征建筑与锚点](src/xixi.js)、[室内陈设](src/furniture.js)。共用[通行边界](../../engine/scene/campus.js)、[楼体和门厅](../../engine/scene/district.js)、[道路与景观](../../engine/scene/gardens.js) |
| 车位与环线 | [站点和路线](src/routes.js)、[驾驶](../../gameplay/roaming/traffic.js)、[单车](../../gameplay/roaming/bikes.js) |
| 西溪手记 | [站点顺序和得分](src/gameRules.js)、[小游戏与明信片](src/games.js)、[手记界面与引导](../../ui/notebook/adventures.js) |
| 数据与署名 | [地图导出](tools/database.ts)生成 `xixi-osm-odbl.json`，地点名称见[名称表](tools/labels.ts) |

[地图校核](../../../docs/map/xixi.md)使用 WGS84 经纬度 `(120.13575, 30.2775)` 为原点，单位为米，+X 向东、+Z 向南。文三路衔接南北园，路宽和转角为车辆通行留有余量。北园部分宿舍及东侧楼群依据校园图补绘。楼高、室内布局与开放范围按游戏需要估算。

[地点表](src/locations.js)按数组下标从 0 编号，菜单从 01 显示。首项是南门 `(47.4, 380.5)`。手记的三站为世纪之光、田家炳书院、图书馆北楼，下标依次是 `1, 2, 9`。保留现有顺序，新地点追加到数组末尾。

## 存档与旅行

- [本区存档](../../gameplay/explorer.js) `xixi.explorer.3` 保留出生点、自定锚点与旧外观字段。`xixi.adventure.1` 保存下一站、各站最高分和独立的练习纪录。
- [共享档案](../../gameplay/profile.ts) `qiushi.profile.2` 保存形象和偏好，[履历](../../gameplay/journey.ts)汇总手记成绩。旧档中有多套穿搭时，选「暂时跳过」可沿用各校原来的形象。字段变更见[存档兼容](../../../docs/reference/codebase.md#存档兼容)。
- [跨校旅行](../../gameplay/travel.ts)按站名标识抵达，`gate`、`light`、`library` 分别落在南门、世纪之光、图书馆北楼。直接预览时 `?start=library` 指图书馆南楼，北楼用 `?start=stacks`。

## 最短复测

在 `game/` 运行 `npm run test:area -- xixi` 和 `npm run test:browser -- xixi:adventure`。用 `npm run dev -- --area xixi` 打开终端给出的地址。下列操作使用统一键位，按 T 可选「原分校键位」。

1. 从南门按 J 接「拾遗」，在世纪之光的金圈内停稳，按横竖相邻的顺序连字。刷新后引导应指向田家炳书院，直接试玩不改变站点。
2. 按 M 找单车，选中后点「快旅」，按 F 上车，沿文三路穿行南北园，在北园换车并刹停。按 I 选楼宇，点「进楼」后按 4、5 查看房间。按 T 选「夜晚」和「阵雨」，核对门灯与室内避雨。
3. 回到室外步行，按 O 保存锚点。按 K 换装并应用，按 Y 去其他校区再回西溪，选「图书馆北楼」到站。检查角色与手记进度，再从「角色」进入「出生点」核对本区自定锚点。

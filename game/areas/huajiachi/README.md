# 华家池校区

[华家池攻略](../../../docs/player/guide.md#华家池校区) · [两校手记操作](../../../docs/player/guide.md#西溪与华家池的操作) · [从哪里改](#从哪里改) · [存档与旅行](#存档与旅行) · [最短复测](#最短复测)

网页版从 `/huajiachi/` 进入。从凯旋路西门沿湖步行，穿过紫藤长廊到和平岛。按 **J** 接支线「寻荷 · 湖畔观察簿」，在三处地标开启蜻蜓点水。

维护者为 [sadlywo](https://github.com/sadlywo)。来源见[校园漫游开发记录](https://github.com/sadlywo/zju-zhoushan-walk/tree/8628db8bd4002e988b30f795a5efdb1c1105745e)和[区域署名](NOTICE.txt)。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动和输入 | [入口页面](index.html) → [校区配置](src/main.js) → [手记适配](../../ui/notebook/play.js) → [漫游入口](../../ui/roaming/play.js)。[按键](../../engine/controls.ts)由[漫游输入](../../engine/controls/roaming.ts)分发 |
| 共用菜单与输入 | [漫游标题](../../ui/menu/roaming.ts)、[快捷栏](../../ui/hud/toolbar.ts)、[地图目录](../../ui/map/roaming.js)、[漫游会话](../../ui/roaming/session.js)接入七校[校园手册](../../ui/world.ts)。鼠标锁定和触控从[指针输入](../../engine/controls/pointer.ts)排查 |
| 角色、时段和天气 | [选角与出生点](../../ui/roaming/spawn.js)、[时段切换](../../ui/roaming/day.js)、[夜景](../../engine/scene/night.js)和[天气](../../engine/scene/weather.js)。共用素材见[角色](../../assets/character/)与[纹理](../../assets/textures/) |
| 地标和楼宇 | [平面数据](src/huajiachi.json)、[特征建筑、立面配色和植物分布](src/huajiachi.js)、[和平岛路线和旧档落点](src/island.js)、[六角亭和石塔](src/lakeside.js)、[本校陈设](src/furniture.js)。共用[通行边界](../../engine/scene/campus.js)、[楼体和门厅](../../engine/scene/district.js)、[室内布局](../../engine/scene/rooms.js)、[家具](../../engine/scene/furniture.js)、[道路与景观](../../engine/scene/gardens.js) |
| 车位、环线与行人 | [本区线路](src/routes.js)、[环线生成](../../engine/scene/routes.js)、[驾驶](../../gameplay/roaming/traffic.js)、[单车、小电驴与长板](../../gameplay/roaming/bikes.js)、[行人](../../gameplay/roaming/pedestrians.js)与[碰撞击退](../../gameplay/roaming/knockback.js) |
| 华家池手记 | [站点与规则](src/gameRules.js)、[小游戏和插画](src/games.js)、[最高分和存档](../../gameplay/notebook.js)、[明信片](../../ui/notebook/postcard.js)、[手记与引导](../../ui/notebook/adventures.js) |
| 数据与署名 | [地图导出](tools/database.ts)生成 `huajiachi-osm-odbl.json`，地点名称见[名称表](tools/labels.ts) |

[地图校核](../../../docs/map/huajiachi.md)使用 WGS84 经纬度 `(120.191, 30.2715)` 为原点，单位为米，+X 向东、+Z 向南。紫藤长廊和和平岛曲桥在水面边界留出通道。试验田、花架、沿湖步道及住宅区有补绘。楼高、室内布局与开放范围按游戏需要估算。

[地点表](src/locations.js)按数组下标从 0 编号，菜单从 01 显示。首项是西门 `(-427, -165)`。手记的三站为植物园、紫藤长廊、和平岛，下标依次是 `1, 2, 5`。保留现有顺序，新地点追加到数组末尾。

## 存档与旅行

- [本区存档](../../gameplay/explorer.js) `huajiachi.explorer.3` 保留出生点、自定锚点与旧外观字段。旧桥改线时按实际落脚点恢复，保留原锚点到玩家下次主动设置。`huajiachi.adventure.1` 保存下一站、各站最高分和独立的练习纪录。
- [共享档案](../../gameplay/profile.ts) `qiushi.profile.2` 保存形象和偏好，[履历](../../gameplay/journey.ts)汇总手记成绩。旧档中有多套穿搭时，选「暂时跳过」可沿用各校原来的形象。字段变更见[存档兼容](../../../docs/reference/codebase.md#存档兼容)。
- [跨校旅行](../../gameplay/travel.ts)使用[校区登记表](../../areas.json)的 ID，由[会话](../../ui/session/index.ts)解析为本区地点下标。`gate`、`garden`、`island` 分别落在西门、植物园、和平岛。直接预览三处可用 `?start=west`、`?start=garden`、`?start=island`。

按 **O** 把步行位置设为本校起点，**R** 仅就近复位。跨校到站不覆盖个人起点。手记的 `next` 是路线进度，`best` 按路线顺序保存最高分，`practice` 只记试玩最高分。离校前[核对本页进度](../../platform/storage.ts)，检测到其他页面改写时先刷新读取最新档。

完成植物园首站可回「履历」盖四校接力的第四章，也会点亮华家池景片。与西溪各完成三站后解锁「诗与荷」。练习不计入接力或拼景。

## 最短复测

在 `game/` 运行 `npm run dev -- --area huajiachi`，按终端给出的地址手动检查。另开终端依次执行。

```sh
npm run test:area -- huajiachi
npm run test:browser -- huajiachi:adventure
```

1. 从西门按 J 接「寻荷」。在植物园金圈内停稳，等蜻蜓进入圆环，按空格或轻点水面。刷新后应指向紫藤长廊，直接试玩不改变站点。
2. 按 M 找单车，点名称预览，再点「快旅」，按 F 上车，从北向南沿紫藤长廊跨水，绕到和平岛曲桥。检查桥面可以通行、桥外水面阻挡车辆。按 I 选楼宇，点「进楼」后按 4、5 查看房间。按 T 选「夜晚」和「阵雨」，核对门灯与室内避雨。
3. 回到室外步行，按 O 保存锚点。按 K 换装并应用，按 Y 去其他校区再回华家池，选「和平岛」到站。检查角色与手记进度，再从「角色」进入「出生点」核对本区自定锚点。
4. 用手机分别横、竖屏试水面点按、慢速与「按下快门」。核对三站依次需命中一、二、三次。按 T 选「原分校键位」后用 N 打开手记，关闭后切回统一键位。

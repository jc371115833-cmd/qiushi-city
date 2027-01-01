# 华家池校区

[华家池攻略](../../../docs/player/guide.md#华家池校区) · [两校手记操作](../../../docs/player/guide.md#西溪与华家池的操作) · [从哪里改](#从哪里改) · [存档与旅行](#存档与旅行) · [最短复测](#最短复测)

网页版从 `/huajiachi/` 进入。从凯旋路西门沿湖步行，穿过紫藤长廊到和平岛。按 **J** 接支线「寻荷 · 湖畔观察簿」，在三处地标开启蜻蜓点水。

维护者为 [sadlywo](https://github.com/sadlywo)。来源见[校园漫游开发记录](https://github.com/sadlywo/zju-zhoushan-walk/tree/8628db8bd4002e988b30f795a5efdb1c1105745e)和[区域署名](NOTICE.txt)。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动和共享功能 | [入口页面](index.html) → [本区配置](src/main.js) → [手记适配](../../ui/notebook/play.js)。输入、[起点](../../ui/roaming/spawn.js)、[角色与穿搭](../../ui/avatar/studio.ts)、天气、地图、车流和手记存取见[漫游校区源码速查](../../../docs/reference/codebase.md#漫游校区源码速查) |
| 地标和楼宇 | [平面数据](src/huajiachi.json)、[本校配置和地标](src/huajiachi.js)、[图书馆和临湖双梯](src/lakeLibrary.js)、[紫藤长廊](src/wisteriaBridge.js)、[和平岛路线和旧档落点](src/island.js)、[六角亭和石塔](src/lakeside.js)、[本校陈设](src/furniture.js) |
| 车位、环线与行人 | [本区线路](src/routes.js) |
| 华家池手记 | [站点与规则](src/gameRules.js)、[小游戏和插画](src/games.js) |
| 数据与署名 | [地图导出](tools/database.ts)生成 `huajiachi-osm-odbl.json`，地点名称见[名称表](tools/labels.ts) |

[地图校核](../../../docs/map/huajiachi.md)使用 WGS84 经纬度 `(120.191, 30.2715)` 为原点，单位为米，+X 向东、+Z 向南。紫藤长廊和和平岛曲桥在水面边界留出通道。试验田、花架、沿湖步道及住宅区有补绘。楼高、室内布局与开放范围按游戏需要估算。

[地点表](src/locations.js)按数组下标从 0 编号，菜单从 01 显示。首项是西门 `(-427, -165)`。手记的三站为植物园、紫藤长廊、和平岛，下标依次是 `1, 2, 5`。保留现有顺序，新地点追加到数组末尾。

图书馆沿用 [buildDistrict](../../engine/scene/district.js) 选出的北向阅览室入口。`architecture.exterior` 只替换这栋楼的外立面。保留北侧开口及门位，临湖台阶由 `libraryDecks` 同步绘制和取高。改这栋楼时，从 `?start=library` 直走穿过北门，再从 `?start=library-lake` 检查临湖题字、两侧台阶、平台碰撞和回望湖面的取景。

## 存档与旅行

- [本区存档](../../gameplay/explorer.js) `huajiachi.explorer.3` 保留出生点、自定锚点与旧外观字段。旧桥改线时按实际落脚点恢复，保留原锚点到玩家下次主动设置。`huajiachi.adventure.1` 保存下一站、各站最高分和独立的练习纪录。
- [跨校旅行](../../gameplay/travel.ts)使用[校区登记表](../../areas.json)的 ID，由[会话](../../ui/session/index.ts)解析为本区地点下标。`gate`、`garden`、`island` 分别落在西门、植物园、和平岛。直接预览三处可用 `?start=west`、`?start=garden`、`?start=island`。

按 **O** 设置步行锚点，**Shift+R** 返回，**R** 仅就近复位。跨校到站不覆盖个人起点。手记字段、旧穿搭与多标签冲突处理见[存档兼容](../../../docs/reference/codebase.md#存档兼容)。

完成植物园首站可回「履历」盖四校接力的第四章，也会点亮华家池景片。与西溪各完成三站后解锁「诗与荷」。练习不计入接力或拼景。

## 最短复测

在 `game/` 运行 `npm run dev -- --area huajiachi`，按终端给出的地址手动检查。另开终端依次执行。

```sh
npm run test:area -- huajiachi
npm run test:browser -- huajiachi:adventure
```

1. 从西门按 J 接「寻荷」。在植物园金圈内停稳，等蜻蜓进入圆环，按空格或轻点水面。刷新后应指向紫藤长廊，直接试玩不改变站点。
2. 按 M 找单车，点名称预览，再点「快旅」，按 F 上车，从北向南沿紫藤长廊跨水，绕到和平岛曲桥。检查桥面可以通行、桥外水面阻挡车辆。按 I 选楼宇，点「进楼」后按 4、5 查看房间。按 T 选「夜晚」和「阵雨」，核对门灯与室内避雨。
3. 回到室外步行，按 O 保存锚点。按 K 换装并保存，按 Y 去其他校区再回华家池，选「和平岛」到站。检查角色与手记进度，再按 Y 选「本校起点」核对自定锚点。点一个新站，再打开「角色与穿搭」并取消。所选站点应保留，关闭起点页后仍停在原地。
4. 用手机分别横、竖屏试水面点按、慢速与「按下快门」。核对三站依次需命中一、二、三次。按 T，在「操作与镜头」里选「原分校键位」，用 N 打开手记，关闭后切回统一键位。

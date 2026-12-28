# 舟山校区

[sadlywo](https://github.com/sadlywo) 通过 [PR #1](https://github.com/jc371115833-cmd/qiushi-city/pull/1) 和 [PR #2](https://github.com/jc371115833-cmd/qiushi-city/pull/2) 贡献，源自[浙江大学舟山校区三维漫游 v3.7.0](https://github.com/sadlywo/zju-zhoushan-walk/tree/8afe848a0d3235fe37ef14f7cead3d87a05a4db5)。保留[区域署名](NOTICE.txt)、[角色制作记录](assets/character/CREDITS.md)和[素材来源](../../../docs/reference/assets.md#舟山校区)。

网页版从 `/zhoushan/` 进入选角页，`/zhoushan/?start=kayak` 直达艇上。按 C 打开选角页可返回玉泉。操作见[玩家指南](../../../docs/player/guide.md#舟山校区)。离线 HTML 不包含此区域。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动、控制和渲染 | [index.html](index.html) → [main.js](src/main.js)。角色和纹理在 [assets/](assets/)，加载完成前保留校区链接，限制游戏快捷键 |
| 出生点、地标和楼层 | [locations.js](src/locations.js) 定义 `stops` 与码头，按数组下标保存。检查[选角](src/spawn.js)、[地库](src/garage.js)、[实验馆](src/halls.js)和[建筑立面](src/facades.js) |
| 南门小潮和试驾 | [行人互动](src/pedestrians.js)与[委托册](src/missions.js)，[车型参数](src/drivetrain.js)、[交通](src/traffic.js)、[驾驶舱](src/exoticCockpit.js)、[路边碰撞](src/roadside.js) |
| 委托和计时 | [委托记录](src/missionJournal.js)、[皮划艇计时](src/kayakHud.js)和[进度读写](src/progress.js)。六门委托和自由计时分别记成绩 |
| 发布 | [数据库导出](tools/database.ts)、[统计名称](tools/labels.ts)、[成品验收](tools/release.mjs) |

[地图](../../../docs/map/zhoushan.md)以图书馆中心为原点，投影旋转 26.7°，单位为米，向南为 +Z。码头是下标 3（菜单 04）的 `(234.6, 229.82)`。图书馆下标 1 的落点移至 `(0, 74)`，核对[高台与智海楼入口](src/libraryBase.js)和[台阶](src/librarySteps.js)。末尾追加下标 15～17。车库与地面可能共用平面位置。楼高和室内分隔有估算，码头与浮标是玩法设施。

保留 `zhoushan.explorer.3` 的脸型、服装、锚点与自定坐标，`zhoushan.paddle.six.1` 的自由计时最佳秒数，以及 `zhoushan.missions.1` 的分任务成绩。详见[存档兼容](../../../docs/reference/codebase.md#存档兼容)。

## 最短复测

从 `game/` 运行 `npm run dev -- --area zhoushan`，打开终端打印的校区地址。选脸、换装、选码头出发。空格跳跃，E 上艇再返岸，N 接取并放弃一个委托。回玉泉后再进舟山，确认外观与码头仍选中。

```sh
npm run test:area -- zhoushan
npm run test:browser -- zhoushan:smoke zhoushan:tour
```

新增地点可用 `?start=library`、`?start=zhihai`、`?start=zunyi`、`?start=hospital` 和 `?start=stone` 直达。南门用 `?start=south`，跑车可用 `?start=brezza`。涉及资源、触控或跨区保存时再跑 `npm run release`，核对[跨校区路线](../../tests/campus-trip.mjs)。[返回任务索引](../../../docs/README.md#从症状找到代码)。

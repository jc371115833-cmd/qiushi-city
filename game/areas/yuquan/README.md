# 玉泉校区

[文档索引](../../../docs/README.md) · [玩法与按键](../../../docs/player/guide.md) · [地图依据](../../../docs/map/README.md#玉泉分册) · [来源和许可](NOTICE.txt)

本项目的初始校区。网页根路径和离线 HTML 首先由 [entry.ts](src/entry.ts) 加载[校园大厅](src/entrance/welcome.ts)。`#studio` 编辑角色，`#campuses` 选择校区，`#campuses/yuquan` 选择玩法。原玉泉标题页地址为 `?campus=yuquan`。启动三维场景后按 9 打开[校园生活](src/ui/life.ts)，两个新玩法的进度和结算在 [campusLife.ts](src/activities/campusLife.ts)。共用档案见 [profile.ts](../../gameplay/profile.ts)，画质偏好见 [graphics.ts](../../platform/graphics.ts)。

在玉泉可以送片儿川、寻猫、踩长板下山，也可以到永谦看演出。完成 5 项不同的常规委托，解锁毕业巡游「把夏天开到永谦」。网页版按 Y 跨校旅行，回玉泉能选正大门、图书馆或田径场。

在 `game/` 下运行 `npm run test:browser -- entrance` 检查首次进入、角色编辑、预留页、分支剧情和社团。离线版只载入玉泉，`node tools/release-test.mjs --smoke` 可复查打包后的网页版和单文件版。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动、输入和退出 | [index.html](index.html) → [main.ts](src/main.ts) 的 `begin`、`act`、`render`、`checkpoint`。[本区输入](src/client/input.ts)读取[共用键位](../../engine/controls.ts)。`?inspect` 只在本地开发时开放 |
| 角色与跨校旅行 | [角色与旅行菜单](../../ui/world.ts)、[目的地与离校检查](../../gameplay/travel.ts)、[人物与动作](src/art/actors.ts)、[模型切换](src/art/people/playerVisual.ts)。[角色素材](../../assets/character/CREDITS.md)按需加载，流畅画质和单文件版用轻量人物 |
| 委托、车辆和结算 | [game.ts](src/game.ts) 组织[活动](src/activities/)和[模拟](src/simulation/)，[内容表](src/content.ts)定义委托与载具 |
| 建筑、坡道和导航 | [世界规则](src/world/)给[模型](src/art/)和[路线](src/navigation/)提供尺寸与高度。先改共同依据，再核对镜头、碰撞和模型 |
| 发布 | [数据库导出](tools/database.ts)、[统计名称](tools/labels.ts)、[成品验收](tools/release.mjs)。保留[共用字体与许可](../../assets/fonts/)，浏览器通用能力见 [platform](../../platform/) |

[地理投影](tools/map/bake_map.py)以正门附近东经 120.120742°、北纬 30.2636136° 为原点，按教学大草坪轴线旋转 20.1°。单位为米，面向图书馆为 −Z，向右为 +X，向上为 +Y。建筑基面、地面和玩家脚底使用不同的[高度基准](../../../docs/reference/codebase.md#坐标与高度)。坡度和室内布局含估算，按分册核对。

## 存档与旅行

- [本区存档](src/save.ts)继续读写 `yuquan.v1.journal` 和 `yuquan.v1.options`，保留委托、收集、活动成绩和本区设置。[已保存的编号](../../../docs/reference/codebase.md#存档兼容)只在末尾追加。
- [角色工坊](src/entrance/studio.ts)在首次进入和大厅昵称入口打开。镜头和拖动点使用[人物预览](src/entrance/portrait.ts)，精细头模与游戏共用[脸部形变](../../platform/faceFit.ts)，轻量模型使用同一份[造型参数](../../platform/identity.ts)。
- [共享档案](../../gameplay/profile.ts)用 `qiushi.profile.2` 保存形象和偏好。首次读取旧档时，玉泉服装编号 0～7 对应[共用衣柜](../../engine/avatar/wardrobe.js)的 3～10。毕业限定仍需完成巡游。旧档有不同穿搭时可暂时跳过选择。
- [履历](../../gameplay/journey.ts)汇总已完成的成绩。离校时先保存本校进度和共享档案，追逐期间无法出发。抵达时由本区用[地点表](src/world/places.ts)解析站名。

## 最短复测

在 `game/` 运行 `npm run dev`，另开终端执行下列命令。

```sh
npm run test:area -- yuquan
npm run test:browser -- yuquan:smoke
```

1. 用统一键位进校，按 F 骑车、按 C 切到第一人称，再按 M 搜「古茗」。选点后返回，核对车把、手套和镜头。
2. 按 K 换装，按 T 选天气。按 Y 去另一校区，回玉泉时选「图书馆」，核对造型和天气。退出并刷新，确认原有委托与收集进度仍在。
3. 涉及公共能力时按[测试指南](../../../docs/how-to/testing.md)验收四校区和离线版。断网打开单文件，检查头像、轻量人物及「制作与来源」里的许可与地图导出。改地形再跑 `npm run test:routes` 和[固定机位复拍](../../../docs/how-to/testing.md#地图和建模)。

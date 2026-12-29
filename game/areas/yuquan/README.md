# 玉泉校区

[文档索引](../../../docs/README.md) · [玩法与按键](../../../docs/player/guide.md) · [地图依据](../../../docs/map/README.md#玉泉分册) · [来源和许可](NOTICE.txt)

本项目的初始校区。网页根路径和离线 HTML 首先由 [entry.ts](src/entry.ts) 加载[校园大厅](src/entrance/welcome.ts)。`#studio` 编辑角色，`#campuses` 选择校区，`#campuses/yuquan` 选择玩法。原玉泉标题页地址为 `?campus=yuquan`。启动三维场景后按 Y 打开[校园生活](src/ui/life.ts)，两个新玩法的进度和结算在 [campusLife.ts](src/activities/campusLife.ts)。共用造型和画面偏好在 [platform](../../platform/)。

在 `game/` 下运行 `npm run test:browser -- entrance` 检查首次进入、角色编辑、预留页、分支剧情和社团。离线版只载入玉泉，`node tools/release-test.mjs --smoke` 可复查打包后的网页版和单文件版。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动、输入、退出 | [index.html](index.html) → [main.ts](src/main.ts) 的 `begin`、`act`、`render`、`checkpoint`。`?inspect` 只在本地开发时开放 |
| 委托、车辆和结算 | [game.ts](src/game.ts) 组织[活动](src/activities/)和[模拟](src/simulation/)，[内容表](src/content.ts)定义委托与载具 |
| 建筑、坡道、导航 | [世界规则](src/world/)给[模型](src/art/)和[路线](src/navigation/)提供尺寸与高度。先改共同依据，再核对镜头、碰撞和模型 |
| 存档兼容 | [save.ts](src/save.ts) 校验 `yuquan.v1.journal` 与 `yuquan.v1.options`。[已保存的编号](../../../docs/reference/codebase.md#存档兼容)只在末尾追加 |
| 发布 | [数据库导出](tools/database.ts)、[统计名称](tools/labels.ts)、[成品验收](tools/release.mjs)。保留[字体许可](licenses/) |

[地理投影](tools/map/bake_map.py)以正门附近东经 120.120742°、北纬 30.2636136° 为原点，按教学大草坪轴线旋转 20.1°。单位为米，面向图书馆为 −Z，向右为 +X，向上为 +Y。建筑基面、地面和玩家脚底使用不同的[高度基准](../../../docs/reference/codebase.md#坐标与高度)。坡度和室内布局含估算，按分册核对。

## 最短复测

在 `game/` 运行 `npm run dev`。进校按 F 骑车，按 M 搜「古茗」，选点后返回。换装、退出、刷新，确认进度仍在。另开终端执行下列命令。

```sh
npm run test:area -- yuquan
npm run test:browser -- yuquan:smoke
```

改地形再跑 `npm run test:routes` 和[固定机位复拍](../../../docs/how-to/testing.md#地图和建模)。改公共能力时按[测试指南](../../../docs/how-to/testing.md)验收两区和离线版。

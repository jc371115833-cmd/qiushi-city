# 玉泉校区

[文档索引](../../../docs/README.md) · [玉泉攻略](../../../docs/player/guide.md#玉泉放学路线) · [七校操作](../../../docs/player/guide.md#随时能用的操作) · [从哪里改](#从哪里改) · [存档与旅行](#存档与旅行) · [最短复测](#最短复测) · [地图依据](../../../docs/map/README.md#玉泉分册) · [来源和许可](NOTICE.txt)

网页版根入口 `/` 和单文件离线版默认从正大门出发。按 **J** 接委托，**9** 打开校园生活。送片儿川、寻猫、踩长板下山，完成五项不同的常规委托可解锁毕业巡游「把夏天开到永谦」。网页版按 **Y** 去其他校区。

## 从哪里改

[entry.ts](src/entry.ts) 默认启动三维标题。地址加 `#home` 进入[校园大厅](src/entrance/welcome.ts)，`#studio` 编辑角色，`#campuses` 选择校区，`#campuses/yuquan` 选择玩法。进校后按 9 打开[校园生活](src/ui/life.ts)，两条剧情分别保存[章节和结算](src/activities/campusLife.ts)。大厅、初版角色编辑器、教学楼和校园生活由 [khfsqwe818-jpg](../../../README.md#贡献者) 在 PR #8 贡献。

| 目标 | 入口 |
| --- | --- |
| 启动、输入和退出 | [index.html](index.html) → [main.ts](src/main.ts)，先看 `launch`、`begin`、`start`、`act`、`loop.start`、`paint` 和 `checkpoint`。[本区输入](src/client/input.ts)读取[共用键位](../../engine/controls.ts)。`?inspect` 只在本地开发时开放 |
| 七校界面与本地面板 | [标题与起点](../../ui/menu/home.ts)、[快捷栏](../../ui/hud/toolbar.ts)由七校共用。玉泉的[页面结构](src/ui/templates.ts)、[状态栏](src/ui/hud.ts)、[面板](src/ui/panels.ts)接入本校地图、委托、叫车和足迹 |
| 角色与跨校旅行 | [角色与旅行菜单](../../ui/world.ts)、[目的地与离校检查](../../gameplay/travel.ts)、[人物与动作](src/art/actors.ts)、[模型切换](src/art/people/playerVisual.ts)、[动作接入](src/simulation/gestures.ts)、[巡逻车](src/simulation/pursuit.ts)。[角色素材](../../assets/character/CREDITS.md)按需加载。单文件版和网页版流畅画质下的普通人物使用轻量造型。网页版启用整套人物后，进校只需等待所选模型和动作骨架 |
| 可选人物和机甲 | 网页[创意工坊](../../ui/workshop/)管理安装与开关。[形象回退](../../engine/avatar/selection.ts)保留旧选择。[本校飞行适配](src/simulation/flightSuit.ts)连接地形和人物，装配与音效从[机甲入口](../../expansions/lingxiao/index.ts)按需加载。单文件版只提供基础玩法 |
| 委托、车辆和结算 | [game.ts](src/game.ts) 组织[活动](src/activities/)和[模拟](src/simulation/)，[内容表](src/content.ts)定义委托与载具。[本区车辆](src/art/vehicles/vehicles.ts)保留玉泉标牌、车灯和远景，车体[几何工具](../../engine/vehicles/vehiclesGeometry.ts)与[自行车、电驴、长板](../../engine/vehicles/vehiclesCycles.ts)供各校区复用 |
| 建筑、坡道和导航 | [世界规则](src/world/)给[模型](src/art/)和[路线](src/navigation/)提供尺寸与高度。普通路树接入共享树形，[特殊树形与远景](src/art/landscape/trees.ts)沿用本区布局。先改共同依据，再核对镜头、碰撞和模型 |
| 发布 | [数据库导出](tools/database.ts)、[统计名称](tools/labels.ts)、[成品验收](tools/release.mjs)。保留[共用字体与许可](../../assets/fonts/)，浏览器通用能力见 [platform](../../platform/) |

大厅、各校「选择起点」和 K 键共用[角色与穿搭](../../ui/avatar/studio.ts)。[试穿草稿](../../ui/avatar/wardrobeDraft.ts)记录选角、配色、身形和五官变化，[人物预览](../../ui/avatar/portrait.ts)与[拖动点](../../ui/avatar/portraitPins.ts)只改预览，保存后才提交共享档案。[造型参数](../../platform/identity.ts)兼容旧档中的 8 项数值，精细头模使用[脸部形变](../../platform/faceFit.ts)。离线版用相同格式，在本地文件自己的存储里读取。

[地理投影](tools/map/bake_map.py)以正门附近东经 120.120742°、北纬 30.2636136° 为原点，按教学大草坪轴线旋转 20.1°。单位为米，面向图书馆为 −Z，向右为 +X，向上为 +Y。建筑基面、地面和玩家脚底使用不同的[高度基准](../../../docs/reference/codebase.md#坐标与高度)。坡度和室内布局含估算，按分册核对。

## 存档与旅行

- [本区存档](src/save.ts)继续读写 `yuquan.v1.journal` 和 `yuquan.v1.options`，保留委托、收集、活动成绩和本区设置。[已保存的编号](../../../docs/reference/codebase.md#存档兼容)只在末尾追加。
- [共享档案](../../gameplay/profile.ts)用 `qiushi.profile.2` 保存形象和偏好。首次读取旧档时，玉泉服装编号 0～7 对应[共用衣柜](../../engine/avatar/wardrobe.js)的 3～10。毕业限定仍需完成巡游。旧档有不同穿搭时可暂时跳过选择。
- [履历](../../gameplay/journey.ts)汇总已完成的成绩。离校时先保存本校进度和共享档案，追逐期间无法出发。抵达时[会话](../../ui/session/index.ts)用[校区目录](../../gameplay/campuses.ts)将旅行 ID 转换成[地点表](src/world/places.ts)下标。正大门、图书馆、田径场固定为 0、4、8。跨校到站或在标题页选起点只决定本次落脚处。「更多操作」里的「本校足迹」可查记录，室外步行时 O 设置个人存点，Shift+R 返回。原分校键位改用 K 存点。

## 最短复测

在 `game/` 下执行。手动检查用 `npm run dev` 打开终端给出的地址，浏览器专项另开终端运行。

```sh
npm run test:area -- yuquan
npm run test:browser -- yuquan:smoke
```

1. 用统一键位进校，按 F 骑车、按 C 切到第一人称，再按 M 搜「古茗」。点名称预览并取消，核对车把、手套和镜头。
2. 按 K 换装，按 T 选天气。按 Y 去另一校区，回玉泉时选「图书馆」，核对造型和天气。在玉泉按 9 选「故事与日记」开启剧情，完成一章后退出并刷新，确认原有委托与收集进度仍在。
3. 手机竖握时从标题页分别选「横屏进入校园」和「竖屏玩」。用摇杆移动，点小地图设导航，点「更多操作 → 本校足迹」检查记录。进图书馆按 I 选层，出馆后按 I 应打开地图楼宇页。
4. 涉及公共能力时按[测试指南](../../../docs/how-to/testing.md)验收七校区和离线版。断网打开单文件，检查头像、轻量人物及「制作与来源」里的许可与地图导出。改地形再跑 `npm run test:routes` 和[固定机位复拍](../../../docs/how-to/testing.md#地图和建模)。

**长板转板。** 自由滑行加速后，按住 A 或 D 再按空格，触屏大幅横推摇杆同时点跳跃。下坡时靠左或靠右跳接蓝色讲义也能触发。前脚先接板，落地屈膝回弹。回中直跳和自动飞出跳台保持普通跳跃。[动作](src/art/vehicles/boardRide.ts)只驱动人物和板面，不改变计时、接取判定或最佳轨迹。用[专项测试](tests/boardRide.test.ts)复查。

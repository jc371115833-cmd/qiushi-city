# 舟山校区

[sadlywo](https://github.com/sadlywo) 通过 [PR #1](https://github.com/jc371115833-cmd/qiushi-city/pull/1) 和 [PR #2](https://github.com/jc371115833-cmd/qiushi-city/pull/2) 贡献，源自[浙江大学舟山校区三维漫游 v3.7.0](https://github.com/sadlywo/zju-zhoushan-walk/tree/8afe848a0d3235fe37ef14f7cead3d87a05a4db5)。保留[区域署名](NOTICE.txt)、[角色制作记录](assets/character/CREDITS.md)和[素材来源](../../../docs/reference/assets.md#舟山校区)。

网页版从 `/zhoushan/` 进入选角页，`/zhoushan/?start=kayak` 直达艇上。按 C 打开选角页，点「切换校区」可前往玉泉、西溪或华家池。操作见[玩家指南](../../../docs/player/guide.md#舟山校区)。离线 HTML 不包含此区域。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 启动、控制和渲染 | [index.html](index.html) → [main.js](src/main.js)。角色和纹理在 [assets/](assets/)，加载完成前保留校区链接，限制游戏快捷键 |
| 出生点、地标和楼层 | [locations.js](src/locations.js) 定义 `stops` 与码头，按数组下标保存。检查[选角](src/spawn.js)、[地库](src/garage.js)、[实验馆](src/halls.js)和[建筑立面](src/facades.js) |
| 南门小潮和试驾 | [行人互动](src/pedestrians.js)与[委托册](src/missions.js)，[车型参数](src/drivetrain.js)、[交通](src/traffic.js)、[驾驶舱](src/exoticCockpit.js)、[路边碰撞](src/roadside.js) |
| 委托和计时 | [委托记录](src/missionJournal.js)、[皮划艇计时](src/kayakHud.js)和[进度读写](src/progress.js)。六门委托和自由计时分别记成绩 |
| 启真塔与夜景 | [灯塔模型与光束](src/lighthouse.js)、[步道与黄圈](src/towerTrail.js)、[夜空和灯光](src/night.js)，[地形和水面](src/grounds.js)负责步道碰撞与水色 |
| 发布 | [数据库导出](tools/database.ts)、[统计名称](tools/labels.ts)、[成品验收](tools/release.mjs) |

[地图](../../../docs/map/zhoushan.md)以图书馆中心为原点，投影旋转 26.7°，单位为米，向南为 +Z。码头是下标 3（菜单 04）的 `(234.6, 229.82)`。图书馆下标 1 的落点移至 `(0, 74)`，核对[高台与智海楼入口](src/libraryBase.js)和[台阶](src/librarySteps.js)。末尾追加下标 15～17。车库与地面可能共用平面位置。楼高和室内分隔有估算，码头与浮标是玩法设施。

保留 `zhoushan.explorer.3` 的脸型、服装、锚点与自定坐标，`zhoushan.paddle.six.1` 的自由计时最佳秒数， `zhoushan.missions.1` 的原三项成绩，以及 `zhoushan.tower.1` 的点灯最佳用时。详见[存档兼容](../../../docs/reference/codebase.md#存档兼容)。

## 夜登启真塔

在舟山按 T 或点时段按钮，依次切换晴昼、黄昏、夜间。按 N 接取「点亮灯塔」，也可从 `/zhoushan/?start=beacon` 直达。接取后自动入夜，从大学精神石旁出发，沿小径依次穿过黄圈。到塔门按 E 进门厅，再按 E 登上观景台，最后按 E 点灯。触屏可点同名按钮。点灯后有六秒环绕镜头，可按 P 拍照，按 Esc 或点「返回观景台」跳过。

途中传送或上车会中止委托。首次完成获得 120 分，开发版原先混在委托键中的 `beacon` 成绩会与独立点灯纪录择优合并。已通关的存档在夜间自动亮灯，重玩只刷新最佳成绩。只想看夜景可从 `?start=tower&time=night` 直达塔前，自由点灯不计分。

### 模型与路线

启真塔保留下标 2（菜单 03），塔心 `(128.27, 144.76)`，正门 `(128.27, 148.76)`。小径从 `(23, 156)` 向东，山腰接上 [OSM 步道 543898950](https://www.openstreetmap.org/way/543898950)。外形与走向参考[公开照片](https://y2.ifengimg.com/d048595168338e17/2015/0811/re_55c999a92922f.jpg)、[校园航拍](https://www.zjuce.com/campus-45.html)和[浙大游步道介绍](https://itc.zju.edu.cn/dangzb/2017/0618/c10702a519894/page.htm)。塔身尺寸、2.72 米路宽及台阶按游戏地形估算，灯室、透镜、光束和点灯任务为游戏设计。

[启真塔 GLB](assets/models/qizhen.glb)来自 sadlywo 的[原始模型](https://github.com/sadlywo/zju-zhoushan-walk/blob/e15c1281193ce6e7bda1fca4f8c8b47d05c526a7/models/Qizhen.blend)，内嵌项目已有的 [Poly Haven Red Brick](https://polyhaven.com/a/red_brick) 纹理（CC0）。加载失败时使用简化塔身，沿用门厅、观景台和点灯交互。构建游戏无需 Blender。从 `game/` 执行 `blender --background --factory-startup --python-exit-code 1 --python areas/zhoushan/tools/build_lighthouse.py` 可用[建模脚本](tools/build_lighthouse.py)重新生成 `models/Qizhen.blend` 和 GLB，会覆盖两个文件，请先另存手工修改。

## 最短复测

从 `game/` 运行 `npm run dev -- --area zhoushan`，打开终端打印的校区地址。选脸、换装、选码头出发。空格跳跃，E 上艇再返岸，N 接取并放弃一个委托。回玉泉后再进舟山，确认外观与码头仍选中。

```sh
npm run test:area -- zhoushan
npm run test:browser -- zhoushan:smoke zhoushan:tour
```

新增地点可用 `?start=library`、`?start=zhihai`、`?start=zunyi`、`?start=hospital` 和 `?start=stone` 直达。南门用 `?start=south`，跑车可用 `?start=brezza`。涉及资源、触控或跨区保存时再跑 `npm run release`，核对[跨校区路线](../../tests/campus-trip.mjs)。[返回任务索引](../../../docs/README.md#从症状找到代码)。

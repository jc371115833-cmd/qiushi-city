# GTA：求是之城 · 文档

[项目首页](../README.md) · [游玩指南](player/guide.md) · [地图校核](map/README.md) · [版本记录](../CHANGELOG.md)

游戏在浏览器里单人运行。网页版可从玉泉标题页进入舟山校区，两校区各自保存进度。单文件版仅含玉泉。紫金港、西湖和杭州市区尚未开放。

## 从这里开始

| 我想做什么 | 先看这里 |
| --- | --- |
| 骑车、逛校园或解锁毕业巡游 | [操作与推荐路线](player/guide.md) |
| 切换校区、划艇或参观实验馆 | [舟山校区操作](player/guide.md#舟山校区) · [地图依据](map/zhoushan.md) |
| 第一次跑项目并复现一个问题 | [从启动到第一次回归测试](tutorials/getting-started.md) |
| 在新会话接手，查清哪些文件可以改 | [仓库约定](../AGENTS.md) → [确认现场与交接](how-to/develop-with-ai.md) |
| 查源码、生成物及模块职责 | [仓库目录](reference/codebase.md#仓库目录) · [源码入口](reference/codebase.md#源码入口) · [运行原理](explanation/architecture.md) |
| 参与开发或提交 PR | [协作流程](../CONTRIBUTING.md) · [社区约定](../CODE_OF_CONDUCT.md) · [安全报告](../SECURITY.md) |
| 找到指定版本、打包或上线 | [选定源码与部署](how-to/deploy.md#选择源码) · [资源与许可](reference/assets.md) |
| 维护可选的统计服务 | [从事件到报表](reference/codebase.md#可选的游玩统计) · [指标与隐私](how-to/deploy.md#指标与隐私) |

## 从症状找到代码

表中命令从 `game/` 运行。单个测试用 `npx tsx --test tests/session.test.ts`，替换为对应文件名。浏览器组用 `npm run test:browser -- smoke light`，替换为[专项表](reference/test-suites.md)里的组名。下表只列定位问题的起点，改完还要按[测试指南](how-to/testing.md)做完整检查。

| 症状或任务 | 代码与说明 | 优先复测 |
| --- | --- | --- |
| 载入失败、字体或地面纹理缺失 | [入口页面](../game/index.html) · [启动逻辑](../game/src/main.ts) · [场景组装](../game/src/art/city.ts) · [排障](how-to/testing.md#启动与显示排障) | `smoke`，成品异常另跑 `npm run release` |
| 手机内存不足或掉帧 | [画布分配](../game/src/client/drawing.ts) · [绘制节奏](../game/src/client/renderPace.ts) | `touch landscape light`，对照同一机位与真机 |
| 退出后仍在飞、坐着或蓄力 | [游戏状态](../game/src/game.ts) · [会话测试](../game/tests/session.test.ts) | `session.test.ts` |
| 横屏或地图点选错位 | [输入](../game/src/client/input.ts) · [视口](../game/src/client/viewport.ts) · [手势](../game/src/ui/map/gesture.ts) | `touch landscape finder court` |
| 搜不到地名、导航绕路、行人卡住 | [搜索框](../game/src/ui/finder.ts) · [搜索词](../game/src/navigation/directory.ts) · [导航](../game/src/navigation/) · [行人](../game/src/simulation/crowd.ts) | `finder`、`directory.test.ts`、`survey.test.ts`、`npm run test:routes` |
| 建筑、坡地、碰撞或取景偏差 | [找到实景依据](map/README.md#玉泉分册) → [修改地图](how-to/modify-map.md) | [到达、复拍和实走](how-to/testing.md#地图和建模) |
| 舟山地图、跳跃、出生点或委托异常 | [场景入口](../game/zhoushan/src/main.js) · [地点坐标](../game/zhoushan/src/locations.js) · [委托](../game/zhoushan/src/missionJournal.js) | `node --test zhoushan/tests/*.test.js` · [往返验收](how-to/deploy.md#3-访问和验收) |
| 改委托、载具、奖励或界面 | [修改玩法](how-to/gameplay.md) · [活动定义](../game/src/content.ts) | `end` 和对应活动专项 |
| 旧档兼容、奖励重复、多标签页冲突 | [存档约定](reference/codebase.md#存档兼容) · [修改存档和成就](how-to/gameplay.md#修改存档和成就) · [读写](../game/src/save.ts) | `save.test.ts`、`progress.test.ts`、`storage` |
| 统计数字异常或关闭后仍上报 | [客户端](../game/src/client/analytics.ts) · [统计服务](../deploy/analytics/) · [测试指南](how-to/testing.md#统计与隐私) | `analytics.test.ts`、`npm run test:analytics`、`npm run test:privacy` |

## 维护这套文档

- 入门教程带读者走通一次完整操作。`how-to/` 写具体任务和验收步骤，`reference/` 记录可查的事实，`explanation/` 解释设计原因。玩家内容收在 `player/`，地标证据收在 `map/`。
- 优先补充已有页面。一个事实只维护一处，其他页面链接到对应小节。图片分为[实机截图](images/screenshots/)和[徽章](images/badges/)。新增页面要从本页或已有索引可达。
- 更新后在 `game/` 执行 `npm run check:project` 和 `npm run test:tools`。检查器只校验本地目标，新增或更改的外部链接还要人工核对。移动页面时同步根目录、AI 客户端入口和模板，保留已发版本引用的[素材旧入口](assets.md)与[地图旧入口](../game/地图校核.md)。实景资料按[证据规则](map/README.md#证据与推断)保留日期与不确定性。

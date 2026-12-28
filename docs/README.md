# GTA：求是之城 · 文档

[项目首页](../README.md) · [游玩指南](player/guide.md) · [地图校核](map/README.md) · [版本记录](../CHANGELOG.md)

游戏在浏览器里单人运行。网页版可从玉泉标题页进入舟山校区，两校区各自保存进度。单文件版仅含玉泉。紫金港、西湖和杭州市区尚未开放。

## 从这里开始

| 我想做什么 | 先看这里 |
| --- | --- |
| 骑车、逛校园或解锁毕业巡游 | [操作与推荐路线](player/guide.md) |
| 切换校区、划艇或参观实验馆 | [舟山校区操作](player/guide.md#舟山校区) · [地图依据](map/zhoushan.md) |
| 第一次跑项目并复现一个问题 | [从启动到第一次回归测试](tutorials/getting-started.md) |
| 让 AI 接手已有改动 | [仓库约定](../AGENTS.md) → [确认现场与交接](how-to/develop-with-ai.md) |
| 参与开发或提交 PR | [协作流程](../CONTRIBUTING.md) · [社区约定](../CODE_OF_CONDUCT.md) · [安全报告](../SECURITY.md) |
| 找到指定版本、打包或上线 | [选定源码与部署](how-to/deploy.md#选择源码) · [资源与许可](reference/assets.md) |

## 从症状找到代码

先按任务找到源文件和一项能复现症状的测试。表中 `*.test.ts` 均在 [game/tests/](../game/tests/) 下。浏览器组名可在[专项表](reference/test-suites.md)中查到，运行方式见[测试与排障](how-to/testing.md)。

| 症状或任务 | 代码与说明 | 优先复测 |
| --- | --- | --- |
| 载入停住、黑屏、渲染慢 | [启动与绘制](explanation/architecture.md) · [场景组装](../game/src/art/city.ts) | `smoke light` |
| 退出后仍在飞、坐着或蓄力 | [游戏状态](../game/src/game.ts) · [会话测试](../game/tests/session.test.ts) | `session.test.ts` |
| 横屏或地图点选错位 | [输入](../game/src/client/input.ts) · [视口](../game/src/client/viewport.ts) · [手势](../game/src/ui/map/gesture.ts) | `touch landscape finder court` |
| 搜不到地名、导航绕路、行人卡住 | [搜索框](../game/src/ui/finder.ts) · [搜索词](../game/src/navigation/directory.ts) · [导航](../game/src/navigation/) · [行人](../game/src/simulation/crowd.ts) | `finder`、`directory.test.ts`、`survey.test.ts`、`npm run test:routes` |
| 建筑、坡地、碰撞或取景偏差 | [找到实景依据](map/README.md#玉泉分册) → [修改地图](how-to/modify-map.md) | [到达、复拍和实走](how-to/testing.md#地图和建模) |
| 舟山地图、出生点或皮划艇异常 | [场景入口](../game/zhoushan/src/main.js) · [地点坐标](../game/zhoushan/src/locations.js) | `node --test zhoushan/tests/*.test.js` · [往返验收](how-to/deploy.md#3-访问和验收) |
| 改委托、载具、奖励或界面 | [修改玩法](how-to/gameplay.md) · [活动定义](../game/src/content.ts) | `end` 和对应活动专项 |
| 旧档兼容、奖励重复、多标签页冲突 | [存档约定](reference/codebase.md#存档兼容) · [修改存档和成就](how-to/gameplay.md#修改存档和成就) · [读写](../game/src/save.ts) | `save.test.ts`、`progress.test.ts`、`storage` |

想了解系统为何这样设计，读[运行原理](explanation/architecture.md)。要查模块、坐标、高度、稳定编号和存档键，直接查[代码参考](reference/codebase.md)。

## 维护这套文档

- 入门教程带读者走通一次完整操作。`how-to/` 写具体任务和验收步骤，`reference/` 记录可查的事实，`explanation/` 解释设计原因。玩家内容收在 `player/`，地标证据收在 `map/`。
- 优先补充已有页面。一个事实只维护一处，其他页面链接到对应小节。图片分为[实机截图](images/screenshots/)和[徽章](images/badges/)。新增页面要从本页或已有索引可达。
- 更新后在 `game/` 执行 `npm run check:project` 和 `npm run test:tools`。移动页面时同步检查根目录、AI 客户端指令、模板和已发布成品引用的旧路径。保留[原地图入口](../game/地图校核.md)供旧链接跳转。实景来源的日期和不确定性按[证据规则](map/README.md#证据与推断)保留。

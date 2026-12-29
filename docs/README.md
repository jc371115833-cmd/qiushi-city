# GTA：求是之城 · 文档

[玉泉交接](../game/areas/yuquan/README.md) · [舟山交接](../game/areas/zhoushan/README.md) · [西溪交接](../game/areas/xixi/README.md) · [华家池交接](../game/areas/huajiachi/README.md) · [之江交接](../game/areas/zhijiang/README.md) · [义乌交接](../game/areas/yiwu/README.md) · [海宁交接](../game/areas/haining/README.md) · [新增校区](how-to/add-area.md)

[项目首页](../README.md) · [游玩指南](player/guide.md) · [地图校核](map/README.md) · [版本记录](../CHANGELOG.md)

游戏在浏览器里单人运行。网页版按 Y 可在玉泉、舟山、西溪、华家池、之江、义乌和海宁间旅行。人物、偏好和履历共享，本地任务、摄影收录与锚点按区保存。取景后可在照片预览里下载 JPG 明信片或 PNG 原图。单文件版仅含玉泉。紫金港、西湖和杭州市区尚未开放。

## 从这里开始

| 我想做什么 | 先看这里 |
| --- | --- |
| 骑车、逛校园或解锁毕业巡游 | [操作与推荐路线](player/guide.md) |
| 切换校区、划艇或参观实验馆 | [舟山校区操作](player/guide.md#舟山校区) · [地图依据](map/zhoushan.md) |
| 拨准旧表、拍古建、借版、放映、巡桥、拓叶和编校刊 | [之江手记](player/guide.md#之江校区) · [校核依据](map/zhijiang.md) |
| 参加义乌迎新、用英文集章、回信、与伙伴同行或放风筝 | [国际交流护照](player/guide.md#一带一路国际医学院) · [校核依据](map/yiwu.md) |
| 收集诗笺、抓拍蜻蜓或保存明信片 | [西溪手记](player/guide.md#西溪校区) · [华家池手记](player/guide.md#华家池校区) |
| 去海宁过启尔桥、玩书院灯影和放荷灯 | [海宁国际校区](player/guide.md#海宁国际校区) · [模型与依据](map/haining.md) |
| 点亮七校、接通金线和保存纪念画 | [七校拼景](player/guide.md#七校拼景) |
| 第一次跑项目并复现一个问题 | [从启动到第一次回归测试](tutorials/getting-started.md) |
| 在新会话接手，查清哪些文件可以改 | [仓库约定](../AGENTS.md) → [确认现场与交接](how-to/develop-with-ai.md) |
| 查源码、生成物及模块职责 | [仓库目录](reference/codebase.md#仓库目录) · [源码入口](reference/codebase.md#源码入口) · [运行原理](explanation/architecture.md) |
| 参与开发或提交 PR | [协作流程](../CONTRIBUTING.md) · [社区约定](../CODE_OF_CONDUCT.md) · [安全报告](../SECURITY.md) |
| 找到指定版本、打包或上线 | [选定源码与部署](how-to/deploy.md#选择源码) · [资源与许可](reference/assets.md) |
| 维护可选的统计服务 | [从事件到报表](reference/codebase.md#可选的游玩统计) · [指标与隐私](how-to/deploy.md#指标与隐私) |

## 从症状找到代码

表中命令从 `game/` 运行。单个测试用 `npx tsx --test areas/yuquan/tests/session.test.ts`，替换为对应文件名。浏览器组用 `npm run test:browser -- smoke light`，替换为[专项表](reference/test-suites.md)里的组名。下表只列定位问题的起点，改完还要按[测试指南](how-to/testing.md)做完整检查。

| 症状或任务 | 代码与说明 | 优先复测 |
| --- | --- | --- |
| 选点后没有路线、指向错误或穿楼 | [路网与转向](../game/engine/navigation/) · [地形和引导](../game/gameplay/navigation/) · [地图](../game/ui/map/) | `npm run test:routes`、`npm run test:interface` |
| 任务板错位、导航挡住交互、拍照后无法返回 | [任务板](../game/ui/tasks/) · [方向卡](../game/ui/hud/directions.ts) · [取景与保存](../game/ui/photo/) | `npm run test:interface`、`node tests/photo.mjs` |
| 切回页面后跳帧、误计时或按键粘住 | [帧调度](../game/platform/frames.ts) · [游戏循环](../game/engine/timing.ts) · [漫游入口](../game/ui/roaming/play.js) | `npx tsx --test tests/gameLoop.test.ts`、`npm run test:interface` |
| 车停不住、骑行碰撞、追逐提示不符 | [物理](../game/engine/physics/) · [车辆操作](../game/ui/roaming/ride.js) · [巡逻提示](../game/ui/hud/pursuit.ts) | `npx tsx --test tests/physics.test.ts tests/ride.test.js tests/pursuit.test.ts`、`npm run test:browser -- cycle pursuit zhoushan:tour` |
| 落点视角异常、穿墙或昼夜变化突兀 | [到站视角](../game/engine/scene/arrival.ts) · [跟随镜头](../game/engine/camera/chase.js) · [昼夜计算](../game/engine/daylight.ts) | `npx tsx --test tests/arrival.test.ts tests/daylight.test.js`、`npm run test:browser -- weather light` |
| 大厅、捏脸、角色同步或旧档迁移异常 | [首页与剧情](../game/areas/yuquan/src/entrance/) · [形象工作室](../game/ui/avatar/studio.ts) · [单档合并规则](reference/codebase.md#存档兼容) | `npx tsx --test tests/profile.test.ts tests/identity.test.ts`、`npm run test:browser -- entrance` |
| 跨校换装、按键或相机不一致 | [角色驱动](../game/engine/avatar/) · [统一动作](../game/engine/controls.ts) · [世界手册](../game/ui/world.ts) | `npm test`、`npm run test:browser -- cockpit touch zhoushan:tour` |
| 旅行落点、旧角色冲突、盖章或成绩异常 | [档案](../game/gameplay/profile.ts) · [旅行](../game/gameplay/travel.ts) · [履历](../game/gameplay/journey.ts) · [分校接线](../game/ui/roaming/session.js) | `npm run release` 内的[四校往返](../game/tests/world-trip.mjs)和[七校旅行](../game/tests/campus-exchange.mjs) |
| 切换入口错误、公开范围不符或需要增加校区 | [公开名单](../game/areas.json) · [入口生成](../game/vite.config.ts) · [切换按钮](../game/platform/switcher.ts) · [接入步骤](how-to/add-area.md) | `npm run test:expansion`、`npm run release` |
| 载入失败、字体或地面纹理缺失 | [公共启动](../game/platform/boot.js) · [入口页面](../game/areas/yuquan/index.html) · [玉泉入口分流](../game/areas/yuquan/src/entry.ts) · [场景启动](../game/areas/yuquan/src/main.ts) · [场景组装](../game/areas/yuquan/src/art/city.ts) · [排障](how-to/testing.md#启动与显示排障) | `smoke`，成品异常另跑 `npm run release` |
| 手机内存不足或掉帧 | [画布分配](../game/platform/drawing.ts) · [绘制节奏](../game/platform/renderPace.ts) | `touch landscape light`，对照同一机位与真机 |
| 退出后仍在飞、坐着或蓄力 | [游戏状态](../game/areas/yuquan/src/game.ts) · [会话测试](../game/areas/yuquan/tests/session.test.ts) | `session.test.ts` |
| 七校开局、地图面板或暂停体验不同 | [首页](../game/ui/menu/) · [游玩界面](../game/ui/hud/) · [地图](../game/ui/map/) · [暂停](../game/ui/pause.ts) · [操作指南](../game/ui/guide.ts) | `npm run test:interface` |
| 横屏或地图点选错位 | [场景手势](../game/engine/controls/pointer.ts) · [玉泉输入](../game/areas/yuquan/src/client/input.ts) · [视口](../game/platform/viewport.ts) · [手势](../game/ui/map/gesture.ts) | `touch landscape finder court` |
| 搜不到地名、导航绕路、行人卡住 | [搜索框](../game/areas/yuquan/src/ui/finder.ts) · [搜索词](../game/areas/yuquan/src/navigation/directory.ts) · [导航](../game/areas/yuquan/src/navigation/) · [行人](../game/areas/yuquan/src/simulation/crowd.ts) | `finder`、`directory.test.ts`、`survey.test.ts`、`npm run test:routes` |
| 建筑、坡地、碰撞或取景偏差 | [找到实景依据](map/README.md#玉泉分册) → [修改地图](how-to/modify-map.md) | [到达、复拍和实走](how-to/testing.md#地图和建模) |
| 舟山地图、跳跃、出生点或委托异常 | [场景入口](../game/areas/zhoushan/src/main.js) · [地点坐标](../game/areas/zhoushan/src/locations.js) · [委托](../game/areas/zhoushan/src/missionJournal.js) | `npm run test:area -- zhoushan` · [往返验收](how-to/deploy.md#3-访问和验收) |
| 之江坡道、观光车、楼层、借版、叶拓、巡桥或校刊异常 | [之江交接](../game/areas/zhijiang/README.md) · [山路与碰撞](../game/areas/zhijiang/src/campus.ts) · [地点目录](../game/areas/zhijiang/src/directory.ts) | `npm run test:area -- zhijiang`、[之江浏览器专项](reference/test-suites.md) |
| 义乌语言、交流护照、同行、风筝或地球时区异常 | [义乌交接](../game/areas/yiwu/README.md) · [双语界面](../game/areas/yiwu/src/language.js) · [护照任务板](../game/areas/yiwu/src/passportBoard.js) | `npm run test:area -- yiwu`、`npm run test:browser -- yiwu:adventure yiwu:kites yiwu:walks` |
| 海宁过桥、书院灯影和湖桥映灯 | [海宁交接](../game/areas/haining/README.md) · [地图校核](map/haining.md) | `npm run test:area -- haining`、`npm run test:browser -- haining:smoke` |
| 七校景片、错接或换版 | [任务与环线](../game/gameplay/postcards.ts) · [手册](../game/ui/postcards.ts) | `node --import tsx --test tests/postcards.test.ts` |
| 校园手记、驻车点或楼宇入口异常 | [西溪交接](../game/areas/xixi/README.md) · [华家池交接](../game/areas/huajiachi/README.md) · [地图依据](map/README.md) | `npm run test:area -- xixi`、`npm run test:area -- huajiachi` |
| 改委托、载具、奖励或界面 | [修改玩法](how-to/gameplay.md) · [活动定义](../game/areas/yuquan/src/content.ts) | `end` 和对应活动专项 |
| 旧档兼容、奖励重复、多标签页冲突 | [存档约定](reference/codebase.md#存档兼容) · [修改存档和成就](how-to/gameplay.md#修改存档和成就) · [读写](../game/areas/yuquan/src/save.ts) | `save.test.ts`、`progress.test.ts`、`storage` |
| 统计数字异常或关闭后仍上报 | [客户端](../game/platform/analytics.ts) · [统计服务](../deploy/analytics/) · [测试指南](how-to/testing.md#统计与隐私) | `analytics.test.ts`、`npm run test:analytics`、`npm run test:privacy` |

## 维护这套文档

- 入门教程带读者走通一次完整操作。`how-to/` 写具体任务和验收步骤，`reference/` 记录可查的事实，`explanation/` 解释设计原因。玩家内容收在 `player/`，地标证据收在 `map/`。
- 每个校区在 `game/areas/<id>/README.md` 保持一页交接，给出入口、关键源码、存档键、坐标原点和最短复测。公开时从本页链接。新增的地图依据也要从[地图目录](map/README.md)可达。
- 优先补充已有页面。一个事实只维护一处，其他页面链接到对应小节。图片分为[实机截图](images/screenshots/)和[徽章](images/badges/)。新增页面要从本页或已有索引可达。
- 更新后在 `game/` 执行 `npm run check:project` 和 `npm run test:tools`。检查器只校验本地目标，新增或更改的外部链接还要人工核对。移动页面时同步根目录、AI 客户端入口和模板，保留已发版本引用的[素材旧入口](assets.md)与[地图旧入口](../game/地图校核.md)。实景资料按[证据规则](map/README.md#证据与推断)保留日期与不确定性。

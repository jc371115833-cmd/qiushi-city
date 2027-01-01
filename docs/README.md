# GTA：求是之城 · 文档

[项目首页](../README.md) · [游玩指南](player/guide.md) · [地图校核](map/README.md) · [版本记录](../CHANGELOG.md)

单人静态网页游戏。网页版共用角色、偏好和履历，每个校区分别保存本地活动。校区与旅行落点以 [areas.json](../game/areas.json) 为准。默认从玉泉进入，单文件离线版只含玉泉。紫金港、西湖和杭州市区尚未开放。

## 从这里开始

| 我想做什么 | 先看这里 |
| --- | --- |
| 进游戏、挑起点、换校或保存照片 | [七校路线和 24 个落点](player/guide.md#选站和出发) · [键鼠与触控](player/guide.md#随时能用的操作) · [七校拼景](player/guide.md#七校拼景) |
| 下载或管理机甲与角色 | [玩家操作](player/guide.md#求是创意工坊) · [接入模块、存储和排错](how-to/workshop.md) |
| 第一次跑项目并复现一个问题 | [从启动到第一次回归测试](tutorials/getting-started.md) |
| 在新会话接手，查清哪些文件可以改 | [仓库约定](../AGENTS.md) → [确认现场与交接](how-to/develop-with-ai.md) |
| 查源码、生成物及模块职责 | [仓库目录](reference/codebase.md#仓库目录) · [源码入口](reference/codebase.md#源码入口) · [运行原理](explanation/architecture.md) |
| 参与开发或提交 PR | [协作流程](../CONTRIBUTING.md) · [社区约定](../CODE_OF_CONDUCT.md) · [安全报告](../SECURITY.md) |
| 找到指定版本、打包或上线 | [选定源码与部署](how-to/deploy.md#选择源码) · [资源与许可](reference/assets.md) |
| 维护可选的统计服务 | [从事件到报表](reference/codebase.md#可选的游玩统计) · [指标与隐私](how-to/deploy.md#指标与隐私) |

## 七校交接

点击校区名看入口、存档键、坐标和最短复测。在 `game/` 下运行 `npm run dev -- --area xixi --open` 直达西溪，运行 `npm run test:area -- xixi` 检查本校逻辑。换校时替换 ID。玉泉根页、大厅和捏脸入口见[启动与返回](reference/codebase.md#启动与返回)。

| 校区与开发交接 | ID | 玩家路线 | 建模依据 |
| --- | --- | --- | --- |
| [玉泉](../game/areas/yuquan/README.md) | `yuquan` | [早八、长板和毕业巡游](player/guide.md#玉泉放学路线) | [中轴、校门、山地等八册](map/README.md#玉泉分册) |
| [舟山](../game/areas/zhoushan/README.md) | `zhoushan` | [皮划艇和夜登启真塔](player/guide.md#舟山校区) | [南门、实验馆、码头](map/zhoushan.md) |
| [西溪](../game/areas/xixi/README.md) | `xixi` | [拾遗与连字成诗](player/guide.md#西溪校区) | [世纪之光、田家炳书院](map/xixi.md) |
| [华家池](../game/areas/huajiachi/README.md) | `huajiachi` | [寻荷与抓拍蜻蜓](player/guide.md#华家池校区) | [植物园、和平岛](map/huajiachi.md) |
| [之江](../game/areas/zhijiang/README.md) | `zhijiang` | [校时、拓叶和山窗校刊](player/guide.md#之江校区) | [月轮山、钱塘江、桥廊](map/zhijiang.md) |
| [义乌 · 一带一路国际医学院](../game/areas/yiwu/README.md) | `yiwu` | [双语迎新、伙伴和鱼鸢](player/guide.md#一带一路国际医学院) | [国际馆、湖心桥、风筝台](map/yiwu.md) |
| [海宁国际校区](../game/areas/haining/README.md) | `haining` | [翻镜、荷灯与河湾观鸟](player/guide.md#海宁国际校区) | [求真湖、启尔桥、书院与河湾](map/haining.md) |

舟山、西溪、华家池和义乌共用[漫游入口](../game/ui/roaming/play.js)，西溪与华家池还共用[手记入口](../game/ui/notebook/play.js)。玉泉、之江、海宁独立组装场景。跨校问题先看[七个入口如何复用代码](explanation/architecture.md#七个入口如何复用代码)。新增校区先做[名单外预览](how-to/add-area.md)。

## 从症状找到代码

先判断问题出现在哪一层。所有校区都遇到时先查共享实现。只有一校出现时，用[七校交接](#七校交接)对照本校入口。命令从 `game/` 运行，表中给出能复现问题的第一项检查，提交前还要按[测试指南](how-to/testing.md)验证。

[启动与发布](#启动与发布) · [操控与表现](#操控与表现) · [人物与工坊](#人物与工坊) · [旅行与存档](#旅行与存档) · [地图与校区玩法](#地图与校区玩法)

### 启动与发布

| 症状或任务 | 代码与说明 | 优先复测 |
| --- | --- | --- |
| 载入失败、字体或地面纹理缺失 | [公共启动](../game/platform/boot.js) · [图形与场景报错](../game/platform/recovery.ts) · [网页构建](../game/vite.config.ts) · [本校入口](#七校交接) · [排障](how-to/testing.md#启动与显示排障) | `npm run test:interface`，成品异常另跑 `npm run release` |
| 切换入口错误、公开范围不符或需要增加校区 | [公开名单](../game/areas.json) · [入口生成](../game/vite.config.ts) · [切换按钮](../game/platform/switcher.ts) · [接入步骤](how-to/add-area.md) | `npm run test:expansion`、`npm run release` |
| 手机内存不足或掉帧 | [画布分配](../game/platform/drawing.ts) · [绘制节奏](../game/platform/renderPace.ts) | `npm run test:browser -- touch landscape light`，对照同一机位与真机 |
| 统计数字异常或关闭后仍上报 | [客户端](../game/platform/analytics.ts) · [统计服务](../deploy/analytics/) · [测试指南](how-to/testing.md#统计与隐私) | `node --import tsx --test tests/analytics.test.ts`、`npm run test:analytics`、`npm run test:privacy` |
| 打包失败、缺文件或子路径不能运行 | [构建入口](../game/tools/build.mjs) · [网页清单](../game/tools/site.mjs) · [离线和 ZIP 验收](../game/tools/release-test.mjs) | `npm run package:local` 后运行 `node tools/release-test.mjs --smoke`，再按[交付检查](how-to/testing.md#交付包与七校旅行)复测 |

### 操控与表现

| 症状或任务 | 代码与说明 | 优先复测 |
| --- | --- | --- |
| 七校开局、地图面板或暂停体验不同 | [首页](../game/ui/menu/) · [游玩界面](../game/ui/hud/) · [地图](../game/ui/map/) · [暂停](../game/ui/pause.ts) · [操作指南](../game/ui/guide.ts) | `npm run test:interface` |
| 取板、车库、存点或触控按钮位置不同 | [七校操作约定](explanation/architecture.md#七校操作约定) · [镜头](../game/engine/camera/views.ts) · [车库与生活](../game/ui/world.ts) | `node tests/campus-controls.mjs`，可在命令后追加校区 ID |
| 任务板错位、导航挡住交互、拍照后无法返回 | [任务板](../game/ui/tasks/) · [方向卡](../game/ui/hud/directions.ts) · [取景与保存](../game/ui/photo/) | `npm run test:interface`、`node tests/photo.mjs` |
| 横屏或地图点选错位 | [场景手势](../game/engine/controls/pointer.ts) · [玉泉输入](../game/areas/yuquan/src/client/input.ts) · [视口](../game/platform/viewport.ts) · [手势](../game/ui/map/gesture.ts) | `npm run test:browser -- touch landscape finder court` |
| 切回页面后跳帧、误计时或按键粘住 | [帧调度](../game/platform/frames.ts) · [游戏循环](../game/engine/timing.ts) · [漫游入口](../game/ui/roaming/play.js) | `node --import tsx --test tests/gameLoop.test.ts`、`npm run test:interface` |
| 出招、受击或下车后姿势异常 | [动作判定](../game/gameplay/interaction.ts) · [角色骨架](../game/engine/avatar/studentModel.ts) · [骑乘姿态](../game/engine/avatar/cycling.js) | `node --import tsx --test tests/interaction.test.ts tests/avatar.test.ts tests/personal.test.ts` |
| 纸飞机接力不触发或接不到回传 | [时机判定](../game/gameplay/paperRally.ts) · [接力提示](../game/ui/roaming/paperRally.js) · [步行互动](../game/ui/roaming/footKit.js) | `node tests/paper-rally.mjs`，可追加校区 ID |
| 车停不住、骑行碰撞、追逐提示不符 | [物理](../game/engine/physics/) · [车辆操作](../game/ui/roaming/ride.js) · [追逐规则](../game/gameplay/pursuit.ts) · [巡逻提示](../game/ui/hud/pursuit.ts) | `node --import tsx --test tests/physics.test.ts tests/ride.test.js tests/pursuit.test.ts`、`npm run test:browser -- cycle pursuit zhoushan:tour` |
| 落点视角异常、穿墙或昼夜变化突兀 | [到站视角](../game/engine/scene/arrival.ts) · [跟随镜头](../game/engine/camera/chase.js) · [昼夜计算](../game/engine/daylight.ts) · [室外光照](../game/engine/scene/lighting.ts) | `node --import tsx --test tests/arrival.test.ts tests/daylight.test.js`、`npm run test:browser -- weather light` |

### 人物与工坊

| 症状或任务 | 代码与说明 | 优先复测 |
| --- | --- | --- |
| 捏脸、换装、撤销或关闭后回错菜单 | [角色与菜单](how-to/gameplay.md#修改角色与菜单) · [草稿](../game/ui/avatar/wardrobeDraft.ts) · [世界手册](../game/ui/world.ts) | `node --import tsx --test tests/wardrobeDraft.test.ts tests/identity.test.ts`、`npm run test:browser -- entrance` |
| 进校闪过基础造型、换装慢或模型加载失败 | [外观同步](../game/ui/session/outfit.ts) · [骨架下载](../game/engine/avatar/studentModel.ts) · [整套模型](../game/engine/avatar/characterAsset.ts) | `node --import tsx --test tests/studentModel.test.ts tests/characterAsset.test.ts areas/yuquan/tests/portrait.test.ts` |
| 旧档换校后造型丢失，停用再启用无法恢复 | [共享档案](../game/gameplay/profile.ts) · [显示回退](../game/engine/avatar/selection.ts) · [旧档排查](reference/codebase.md#共享键与冲突处理) | `node --import tsx --test tests/profile.test.ts tests/naturalPortrait.test.ts` |
| 试穿预览不符、下载或启停异常 | [工坊入口](how-to/workshop.md#入口与返回) · [试穿画面](../game/ui/avatar/portrait.ts) · [本机与公开资源](how-to/workshop.md#本机预览与公开资源) | `node --import tsx --test tests/workshop.test.ts`、`node tests/workshop.mjs`，再查[成品验收](how-to/workshop.md#验收) |
| 穿甲后无法操作、停用仍在飞或丢失相机 | [热键与挂接](../game/ui/workshop/flight.ts) · [凌霄入口](../game/expansions/lingxiao/index.ts) · [飞行状态](../game/engine/flight/) | `node tests/lingxiao.mjs`、`node tests/lingxiao.mjs --touch` |

### 旅行与存档

| 症状或任务 | 代码与说明 | 优先复测 |
| --- | --- | --- |
| 重开游戏、快捷栏、来回切换与一局统计 | [一局的状态](../game/ui/session/play.ts) · [快捷栏](../game/ui/hud/toolbar.ts) · [漫游适配](../game/ui/roaming/session.js) | `npm run test:interface`、[会话测试](../game/tests/campus-session.test.ts)。核对上报时另跑[启用统计的成品验收](how-to/testing.md#统计与隐私) |
| 旅行落点、旧角色冲突、盖章或成绩异常 | [档案](../game/gameplay/profile.ts) · [旅行](../game/gameplay/travel.ts) · [履历](../game/gameplay/journey.ts) · [会话](../game/ui/session/index.ts) · [落点目录](../game/gameplay/campuses.ts) | `npm run release` 内的[四校往返](../game/tests/world-trip.mjs)和[七校旅行](../game/tests/campus-exchange.mjs) |
| 旧档兼容、奖励重复、多标签页冲突 | [存档约定](reference/codebase.md#存档兼容) · [保存与重试](../game/platform/storage.ts) · [修改存档和成就](how-to/gameplay.md#修改存档和成就) | `node --import tsx --test tests/profile.test.ts tests/campus-session.test.ts`，玉泉另测 `yuquan:storage` |
| 七校景片、错接或换版 | [任务与环线](../game/gameplay/postcards.ts) · [手册](../game/ui/postcards.ts) | `node --import tsx --test tests/postcards.test.ts` |

### 地图与校区玩法

| 症状或任务 | 代码与说明 | 优先复测 |
| --- | --- | --- |
| 选点后没有路线、指向错误或穿楼 | [路网与转向](../game/engine/navigation/) · [地形和引导](../game/gameplay/navigation/) · [地图](../game/ui/map/) | `npm run test:routes`、`npm run test:interface` |
| 搜不到地名、导航绕路、行人卡住 | [地图目录](../game/ui/map/directory.ts) · [漫游行人](../game/gameplay/roaming/pedestrians.js) · [玉泉搜索](../game/areas/yuquan/src/ui/finder.ts) · [玉泉人群](../game/areas/yuquan/src/simulation/crowd.ts) | `npm run test:routes`、`npm run test:interface`，玉泉另测 `yuquan:finder` |
| 树木悬空、树干挡路或变焦时枝叶消失 | [植被模型](../game/engine/scene/landscape.js) · [本区树位与例外](reference/codebase.md#源码入口) | [近树与远景复测](how-to/testing.md#多校区变更) |
| 建筑、坡地、碰撞或取景偏差 | [选择校区分册](map/README.md) → [修改地图](how-to/modify-map.md) | [到达、复拍和实走](how-to/testing.md#地图和建模) |
| 改委托、载具、奖励或界面 | [修改玩法](how-to/gameplay.md) · [任务板](../game/ui/tasks/board.ts) · [本校交接](#七校交接) | 对应校区单测与[玩法专项](reference/test-suites.md) |
| 玉泉退出后仍在飞、坐着或蓄力 | [游戏状态](../game/areas/yuquan/src/game.ts) · [会话测试](../game/areas/yuquan/tests/session.test.ts) | `node --import tsx --test areas/yuquan/tests/session.test.ts` |
| 舟山地图、跳跃、出生点或委托异常 | [场景入口](../game/areas/zhoushan/src/main.js) · [地点坐标](../game/areas/zhoushan/src/locations.js) · [委托](../game/areas/zhoushan/src/missionJournal.js) | `npm run test:area -- zhoushan` · [往返验收](how-to/deploy.md#3-访问和验收) |
| 校园手记、驻车点或楼宇入口异常 | [西溪交接](../game/areas/xixi/README.md) · [华家池交接](../game/areas/huajiachi/README.md) · [地图依据](map/README.md) | `npm run test:area -- xixi`、`npm run test:area -- huajiachi` |
| 之江坡道、观光车、楼层、借版、叶拓、巡桥或校刊异常 | [之江交接](../game/areas/zhijiang/README.md) · [山路与碰撞](../game/areas/zhijiang/src/campus.ts) · [地点目录](../game/areas/zhijiang/src/directory.ts) | `npm run test:area -- zhijiang`、[之江浏览器专项](reference/test-suites.md) |
| 义乌语言、交流护照、同行、风筝或地球时区异常 | [义乌交接](../game/areas/yiwu/README.md) · [双语界面](../game/areas/yiwu/src/language.js) · [护照任务板](../game/areas/yiwu/src/passportBoard.js) | `npm run test:area -- yiwu`、`npm run test:browser -- yiwu:adventure yiwu:kites yiwu:walks` |
| 海宁过桥、灯影和河湾观鸟 | [海宁交接](../game/areas/haining/README.md) · [地图校核](map/haining.md) | `npm run test:area -- haining`、`npm run test:browser -- haining:smoke` |

## 维护这套文档

- 入门教程带读者走通一次完整操作。`how-to/` 写具体任务和验收步骤，`reference/` 记录可查的事实，`explanation/` 解释设计原因。玩家内容收在 `player/`，地标证据收在 `map/`。
- 每个校区在 `game/areas/<id>/README.md` 保持一页交接，给出入口、关键源码、存档键、坐标原点和最短复测。公开时更新[七校交接](#七校交接)和[玩家落点表](player/guide.md#选站和出发)。新增的地图依据也要从[地图目录](map/README.md)可达。
- 优先补充已有页面。一个事实只维护一处，其他页面链接到对应小节。图片分为[实机截图](images/screenshots/)和[徽章](images/badges/)。新增页面要从本页或已有索引可达。
- 更新后在 `game/` 执行 `npm run check:project` 和 `npm run test:tools`。检查器只校验本地目标，新增或更改的外部链接还要人工核对。移动页面时同步根目录、AI 客户端入口和模板，保留已发版本引用的[素材旧入口](assets.md)与[地图旧入口](../game/地图校核.md)。实景资料按[证据规则](map/README.md#证据与推断)保留日期与不确定性。

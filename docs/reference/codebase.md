# 源码和数据速查

[文档首页](../README.md) · [运行原理](../explanation/architecture.md) · [改玩法](../how-to/gameplay.md) · [改地图](../how-to/modify-map.md) · [测试组](test-suites.md)

## 仓库目录

| 路径 | 维护内容 |
| --- | --- |
| [game/](../../game/) | npm 工作目录。[package.json](../../game/package.json) 记录版本、引擎与脚本，[锁文件](../../game/package-lock.json) 固定依赖。[areas.json](../../game/areas.json) 确定正式入口，新增区域按[接入指南](../how-to/add-area.md)操作 |
| [game/platform/](../../game/platform/) | 共用的[启动恢复](../../game/platform/boot.js)、[浏览器调度](../../game/platform/frames.ts)、[校区切换](../../game/platform/switcher.ts)、[视口](../../game/platform/viewport.ts)、[存储](../../game/platform/storage.ts)和[统计客户端](../../game/platform/analytics.ts) |
| [game/assets/](../../game/assets/) | 共用字体、学生模型、面容、贴图、头像及[来源](assets.md)，[目录](../../game/assets/catalog.js)按构建模式选择 |
| [game/engine/](../../game/engine/) | [按键与动作](../../game/engine/controls.ts)、[场景手势与摇杆](../../game/engine/controls/pointer.ts)、[游戏循环与模拟步长](../../game/engine/timing.ts)、[昼夜计算](../../game/engine/daylight.ts)、[路网](../../game/engine/navigation/)、[取景](../../game/engine/camera/)、[人物](../../game/engine/avatar/)、[物理](../../game/engine/physics/)、[场景](../../game/engine/scene/)、[车辆](../../game/engine/vehicles/) |
| [game/gameplay/](../../game/gameplay/) | [档案](../../game/gameplay/profile.ts)、[跨区旅行](../../game/gameplay/travel.ts)、[履历和盖章](../../game/gameplay/journey.ts)、[追逐与脱离](../../game/gameplay/pursuit.ts)、[路线引导](../../game/gameplay/navigation/) |
| [game/expansions/](../../game/expansions/) | 已审核的可选模块、资源与各自的 `NOTICE.txt`。安装规则看[工坊目录](../../game/gameplay/workshop/catalog.json)，模块边界看[可选扩展](../explanation/architecture.md#可选扩展) |
| [game/ui/](../../game/ui/) | [标题与起点](../../game/ui/menu/)、[游玩界面](../../game/ui/hud/)、[地图与搜索](../../game/ui/map/)、[任务板](../../game/ui/tasks/)、[取景框与照片](../../game/ui/photo/)、[暂停](../../game/ui/pause.ts)、[世界手册](../../game/ui/world.ts)、[漫游场景装配](../../game/ui/roaming/play.js)、[漫游循环](../../game/ui/roaming/loop.js)、[西溪与华家池共用入口](../../game/ui/notebook/play.js) |
| [game/areas/yuquan/](../../game/areas/yuquan/README.md) | [玉泉入口](../../game/areas/yuquan/src/entry.ts)、校园大厅、三维场景、楼层、委托与本地进度。网页默认入口，单文件版只含本区 |
| [game/areas/zhoushan/](../../game/areas/zhoushan/) | [舟山入口](../../game/areas/zhoushan/src/main.js)、海岛路网、地下车库、划艇、实验馆、启真塔和测试。地图与操作见[舟山校核](../map/zhoushan.md) |
| [game/areas/xixi/](../../game/areas/xixi/) | [西溪入口](../../game/areas/xixi/src/main.js)、[南北园地标](../../game/areas/xixi/src/xixi.js)、[拾遗手记](../../game/ui/notebook/adventures.js)与[连字成诗](../../game/areas/xixi/src/games.js)。见[西溪校核](../map/xixi.md) |
| [game/areas/huajiachi/](../../game/areas/huajiachi/) | [华家池入口](../../game/areas/huajiachi/src/main.js)、[沿湖地标](../../game/areas/huajiachi/src/huajiachi.js)、[和平岛](../../game/areas/huajiachi/src/island.js)、[寻荷手记](../../game/ui/notebook/adventures.js)与[蜻蜓点水](../../game/areas/huajiachi/src/games.js)。见[华家池校核](../map/huajiachi.md) |
| [game/areas/zhijiang/](../../game/areas/zhijiang/) | [之江入口](../../game/areas/zhijiang/src/main.ts)、[山地路网](../../game/areas/zhijiang/src/route.ts)、[手记](../../game/areas/zhijiang/src/journal.ts)、[放映镜头](../../game/areas/zhijiang/src/cinema.ts)、[叶拓](../../game/areas/zhijiang/src/leaf-book.ts)、[巡桥](../../game/areas/zhijiang/src/voyage.ts)、[校刊](../../game/areas/zhijiang/src/newsroom.ts)和[地图校核](../map/zhijiang.md) |
| [game/areas/yiwu/](../../game/areas/yiwu/) | [义乌入口](../../game/areas/yiwu/src/main.js)、[双语界面](../../game/areas/yiwu/src/language.js)、[四城来信](../../game/areas/yiwu/src/letters.js)、[风筝](../../game/areas/yiwu/src/kiteFlight.js)、[建筑](../../game/areas/yiwu/src/district.js)、[伙伴同行](../../game/areas/yiwu/src/walks.js)和[地图校核](../map/yiwu.md) |
| [game/areas/haining/](../../game/areas/haining/) | [海宁入口](../../game/areas/haining/src/main.js)、[可走地面](../../game/areas/haining/src/ground.js)、[灯影](../../game/areas/haining/src/light.js)、[两岸放灯](../../game/areas/haining/src/showcase.js)和[地图校核](../map/haining.md) |
| [game/tests/](../../game/tests/) 与 [game/tools/](../../game/tools/) | 公共测试、[跨区往返](../../game/tests/campus-trip.mjs)、构建、打包与文档校验。区域内的 `tests/` 与 `tools/` 存放各自的模拟测试、浏览器用例和专用工具。命令见[测试指南](../how-to/testing.md) |
| [deploy/](../../deploy/) | 静态站点的容器模板、代理示例和发布工具。[analytics/](../../deploy/analytics/) 是独立的可选统计服务 |
| [docs/](../README.md) 与 [.github/](../../.github/) | 文档索引、地图依据和项目图片，以及协作模板和 CI 工作流 |
| 本地目录 | `game/node_modules/` 是依赖，`game/reference/` 是研究资料，`game/artifacts/` 是诊断输出，`game/dist/` 和根目录 `release/` 是构建产物。这些目录无需提交 |

## 源码入口

| 要查的问题 | 从哪里跟踪 |
| --- | --- |
| 哪些校区、站点和车型可以使用 | [登记表](../../game/areas.json) → [校区目录](../../game/gameplay/campuses.ts) → [世界手册](../../game/ui/world.ts)。站点 ID 通过 `landingIndex` 转为本地地点下标，不能把菜单序号当下标 |
| 邀请卡或扫码落点异常 | [制卡页](../../game/ui/invitation/index.ts)按需打开，复用[七校插画](../../game/ui/postcardArt.ts)。[invitationURL](../../game/gameplay/travel.ts)只接受登记的站点，保留站点部署路径，重新生成 `travel` 和 `anchor`。制卡不调用出发保存流程。收件人走正常到站流程 |
| 一局何时开始、保存和结束 | [createSession](../../game/ui/session/index.ts) 连接到站、标题换校与手册，[createPlay](../../game/ui/session/play.ts) 处理换装、暂停、恢复与退出。跨校确认经 [depart](../../game/gameplay/travel.ts) 保存再导航。详见[旅行顺序](../explanation/architecture.md#一次跨校旅行) |
| 按键、触控与操作提示 | [语义动作](../../game/engine/controls.ts) → [快捷栏](../../game/ui/hud/toolbar.ts)与本区输入。玉泉从 [Input](../../game/areas/yuquan/src/client/input.ts) 进入 `act`，之江从[输入](../../game/areas/zhijiang/src/input.ts)进入[键位适配](../../game/areas/zhijiang/src/session.ts)，海宁从[输入](../../game/areas/haining/src/input.js)进入 `action` |
| 人物动作和姿态 | [共用模型](../../game/engine/avatar/studentModel.ts) → [步态与脚底校正](../../game/engine/avatar/walker.js) → [动作姿态](../../game/engine/avatar/gestures.js)。击中谁由[互动判定](../../game/gameplay/interaction.ts)决定。先检查目标是否为场景里同一个人，再查本区的朝向、脚底高度和遮挡查询 |
| 捏脸、选角与外观回退 | [角色与菜单](../how-to/gameplay.md#修改角色与菜单) → [档案选择](#共享键与冲突处理) → [进校与换装](../explanation/architecture.md#进校与换装)。预览异常查[编辑器画面](../../game/ui/avatar/portrait.ts)，进校后异常查[场景同步](../../game/ui/session/outfit.ts) |
| 求是创意工坊 | [入口与返回](../how-to/workshop.md#入口与返回) → [弹窗、试穿与焦点](../../game/ui/workshop/index.ts) → [栏目与管理](../../game/ui/workshop/view.ts) · [卡片和开关](../../game/ui/workshop/cards.ts)。下载异常查[安装队列](../../game/gameplay/workshop/index.ts)与[本机存储](../../game/platform/workshop/storage.ts) |
| 凌霄机甲 | [挂接和释放](../../game/ui/workshop/flight.ts) → [模块入口](../../game/expansions/lingxiao/index.ts) → [穿甲、空中回穿和双炮](../../game/engine/flight/flightSuit.ts)。[玉泉](../../game/areas/yuquan/src/simulation/flightSuit.ts)接本地物理，其他校区用[漫游适配](../../game/ui/roaming/flight.js)和[地形](../../game/engine/flight/roamingSpace.ts)。仪表与触控见[机甲界面](../../game/ui/roaming/flightHud.ts) |
| 单车、小电驴与长板 | [车型与物理](../../game/engine/physics/wheels.ts)按米和秒计算。[车身](../../game/engine/vehicles/vehiclesCycles.ts)与[骑乘姿态](../../game/engine/avatar/cycling.js)共用[轮径、踏板与车把位置](../../game/engine/vehicles/cycleFit.ts)。玉泉使用[本区装配与远景切换](../../game/areas/yuquan/src/art/vehicles/vehicles.ts)，其余校区用[公共模型](../../game/engine/vehicles/personal.ts) |
| 追逐未触发或无法旅行 | [事件计时](../../game/gameplay/pursuit.ts) → [玉泉巡逻车](../../game/areas/yuquan/src/simulation/pursuit.ts)或[步行巡逻员](../../game/gameplay/roaming/patrol.js) → [追逐提示](../../game/ui/hud/pursuit.ts)。查本区任务豁免、视线与会话的 `blocked` 回调 |
| 树位和光照 | [共享植被](../../game/engine/scene/landscape.js)生成普通树。玉泉的[路树与特殊树形](../../game/areas/yuquan/src/art/landscape/trees.ts)、之江的[山林](../../game/areas/zhijiang/src/woods.ts)和[古树](../../game/areas/zhijiang/src/heritage-trees.ts)、海宁的[湖岸林带](../../game/areas/haining/src/groves.js)保留本区布置。室外色调从[昼夜计算](../../game/engine/daylight.ts)跟到[光照](../../game/engine/scene/lighting.ts) |
| 远处细节与拍照 | 舟山、西溪、华家池、义乌和海宁共用[行人面部细节](../../game/engine/avatar/crowd.js)。前四校的[建筑构件](../../game/engine/scene/kit.js)还按镜头和分辨率省去远处过细的窗棂。拍照时模拟暂停，相机仍会变焦，分别看[漫游入口](../../game/ui/roaming/play.js)和[海宁入口](../../game/areas/haining/src/main.js)的取景更新 |
| 成绩、纪念卡与拼景 | 本区进度 → [履历](../../game/gameplay/journey.ts) → [拼景条件](../../game/gameplay/postcards.ts) → [拼景面板](../../game/ui/postcards.ts)。任务入口见[七校玩法](../how-to/gameplay.md) |

### 启动与返回

在 `game/` 执行 `npm run dev`，用终端打印的根地址复现。页面还没出现就失败，先查[公共启动](../../game/platform/boot.js)和[异常恢复](../../game/platform/recovery.ts)。再按[玉泉分流逻辑](../../game/areas/yuquan/src/entry.ts)确认实际入口。

| 根地址后缀 | 从哪里开始查 |
| --- | --- |
| 无后缀，或带 `travel`、`resume` 查询参数 | [玉泉三维入口](../../game/areas/yuquan/src/main.ts)。旅行和续玩参数优先于大厅页签 |
| `#home`、`#studio`、`#campuses` | [校园大厅](../../game/areas/yuquan/src/entrance/welcome.ts)分别显示首页、角色编辑器、选校页。`?student=guest9#studio` 只预览一次，确认后才写档 |
| 其余六校的 `<id>/` | [登记表](../../game/areas.json)中的本校入口。进校前后共用[会话](../../game/ui/session/index.ts)，按[校区分工](../explanation/architecture.md#七个入口如何复用代码)追到本区场景 |

开发服务下在地址后加 `?inspect`，进入场景后查看 `window.client`。玉泉提供 `profile`、`g`、`rig`、`city`、`mode()` 与 `frameRate()`。舟山、西溪、华家池和义乌提供 `profile`、`session`、`rides`、`missions`、`pos` 与 `patrol`。之江、海宁及生产包没有这个入口。

### 漫游校区源码速查

舟山、西溪、华家池、义乌从本区 `src/main.js` 进入[漫游场景](../../game/ui/roaming/play.js)。西溪和华家池先经过[手记适配](../../game/ui/notebook/play.js)。四校共用以下入口。

| 要查的问题 | 从哪里跟踪 |
| --- | --- |
| 选择起点、换装、切校 | [标题](../../game/ui/menu/roaming.ts) → [选角与出生点](../../game/ui/roaming/spawn.js) → [会话](../../game/ui/roaming/session.js) |
| 快捷键、鼠标与触控 | [动作绑定](../../game/ui/roaming/actions.js)、[漫游输入](../../game/engine/controls/roaming.ts)、[指针手势](../../game/engine/controls/pointer.ts)、[快捷栏](../../game/ui/hud/toolbar.ts)与[地图](../../game/ui/map/roaming.js) |
| 室内与地面 | [楼内布局](../../game/engine/scene/rooms.js)、[家具与标牌](../../game/engine/scene/furniture.js)。西溪与华家池共用[通行边界](../../game/engine/scene/campus.js)与[楼体](../../game/engine/scene/district.js)，并与义乌共用[路面与绿化](../../game/engine/scene/gardens.js) |
| 车流与行人 | [环线生成](../../game/engine/scene/routes.js)、[车流](../../game/gameplay/roaming/traffic.js)、[行人和路线](../../game/gameplay/roaming/pedestrians.js)、[行人击退](../../game/gameplay/roaming/knockback.js)。[骑行组件](../../game/gameplay/roaming/bikes.js)也用于海宁。海宁与之江共用[骑行仪表](../../game/ui/hud/cycle.ts) |
| 时段与天气 | [时段切换](../../game/ui/roaming/day.js)、[夜景](../../game/engine/scene/night.js)、[天气](../../game/engine/scene/weather.js) |
| 西溪、华家池手记 | [进度和计分](../../game/gameplay/notebook.js)、[手记与引导](../../game/ui/notebook/adventures.js)、[明信片](../../game/ui/notebook/postcard.js)共用。各校的 `src/gameRules.js` 定义站点与规则，`src/games.js` 实现小游戏和插画 |

### 玉泉源码速查

以下路径相对 [game/areas/yuquan/src/](../../game/areas/yuquan/src/)。

| 要找的内容 | 文件与符号 |
| --- | --- |
| 大厅与分支剧情 | [启动与返回](#启动与返回) · [角色与穿搭](../../game/ui/avatar/studio.ts) · [旋转展台](../../game/ui/avatar/turntable.ts)。[校园生活](../../game/areas/yuquan/src/ui/life.ts)驱动[剧情状态](../../game/areas/yuquan/src/activities/campusLife.ts) |
| 启动和一帧的调度 | [main.ts](../../game/areas/yuquan/src/main.ts) 的 `begin`、`start`、`mode`、`act`、`loop.start`、`paint`、`events`、`checkpoint` |
| 游戏状态和操作 | [game.ts](../../game/areas/yuquan/src/game.ts) 的 `Game`，包括玩家 `p`、当前委托 `active`、进度 `journal`。[state.ts](../../game/areas/yuquan/src/state.ts) 定义 `Player`、`Controls`、`Action`、`Event`、`Season`、`Result` |
| 玩法配置 | [content.ts](../../game/areas/yuquan/src/content.ts) 的 `JOBS`、`JOB_TARGET`、`rides` 和 `outfits`。[environment.ts](../../game/areas/yuquan/src/environment.ts) 定义天气、画质及其校验 |
| 活动规则 | [activities/](../../game/areas/yuquan/src/activities/) 下的 `sports` 运动、`delivery` 快递与叉车、`dining` 食堂、`study` 借书与答辩等、`remote` 遥控车、`concert` 演出、`flight` 教十八航拍 |
| 移动与人车 | [simulation/](../../game/areas/yuquan/src/simulation/) 的 `motion.ts` 处理步行、驾驶和滑翔，`vehicleSpecs.ts` 定义车身尺寸和座位，`crowd.ts` 管行人、交通和停车，`pursuit.ts` 管追逐，`playground.ts` 管球和道具 |
| 地点和空间规则 | [world/](../../game/areas/yuquan/src/world/) 的 `places.ts` 管到达点、图钉和取景，`campus.ts` 注册碰撞，`shelter.ts` 判室内遮雨，`access.ts` 配置取车提示和复位出口。基础地图与高程在 [data/](../../game/areas/yuquan/src/data/) |
| 搜索与路线 | [navigation/](../../game/areas/yuquan/src/navigation/) 的 `directory.ts` 管检索与别名，`navigation.ts` 算路径，`directions.ts` 生成转向指引，`roomRoute.ts` 处理图书馆室内，`trailMap.ts` 管山路换乘，`wayfinding.ts` 管导视牌。行人路线另见 `crowd.ts` |
| 可见场景 | [art/](../../game/areas/yuquan/src/art/) 的 `city.ts` 组装场景，`architecture.ts` 挂建筑，`ground.ts` 铺地，`actors.ts` 管人物与车辆。[core/](../../game/areas/yuquan/src/art/core/) 存放共用网格、材质、光照和天空。启动时[加载纹理和字体](../../game/areas/yuquan/src/art/core/assets.ts)，绘制大贴图时按[画布分配策略](../../game/platform/drawing.ts)选择像素尺寸 |
| 浏览器设备 | [client/](../../game/areas/yuquan/src/client/) 的 `input.ts`、`camera.ts`、`driverView.ts`、`sound.ts` 依次负责输入、镜头、驾驶视角和音频。视口、[帧调度](../../game/platform/frames.ts)与[渲染节奏](../../game/platform/renderPace.ts)在公共层 |
| 玩家界面 | [ui/](../../game/areas/yuquan/src/ui/) 的 `templates.ts`、`hud.ts`、`panels.ts` 分别负责界面模板、屏幕提示、菜单。`map/`、`games/`、`media/`、`styles/` 分别放地图、活动界面、相机与成绩卡、样式 |
| 共用工具 | [math.ts](../../game/areas/yuquan/src/math.ts) 数学和几何，[format.ts](../../game/areas/yuquan/src/format.ts) 显示格式。[distribution.ts](../../game/areas/yuquan/src/distribution.ts) 为[网页构建](../../game/tools/build.mjs)和[手册下载](../../game/areas/yuquan/src/ui/handbook.ts)生成相同的地图数据。版本和署名由[分发模块](../../game/platform/distribution.ts)读取构建时注入的值 |
| 验证和离线工具 | [areas/yuquan/tests/](../../game/areas/yuquan/tests/) 模拟测试与测试页面，[areas/yuquan/tools/qa/](../../game/areas/yuquan/tools/qa/) 浏览器专项，[areas/yuquan/tools/views/](../../game/areas/yuquan/tools/views/) 复拍机位，[areas/yuquan/tools/map/](../../game/areas/yuquan/tools/map/) 地图生成脚本 |

## 可选的游玩统计

默认构建无需统计服务。仅在启用 `VITE_ANALYTICS=1` 的网页包中，[客户端](../../game/platform/analytics.ts)向同源 `/_qiushi` 发送事件。单文件版不启用统计，浏览器开启 DNT 或 GPC 时跳过采集。`qiushi.stats.off` 保存站点级开关，`qiushi.stats.id` 保存限期浏览器标识。关闭时丢弃原会话与标识，游戏进度独立保存。

[会话](../../game/ui/session/play.ts)和[运行循环](../../game/engine/timing.ts)提供进入、退出和活跃时间。校区通过 `PlayStats` 记录地点和活动，禁止在每个模拟步直接发请求。名称表用校区 ID、从零起的地点下标和稳定的活动 ID，玩法总数与统计活动数可以不同。

工坊通过 `qiushi-workshop-stats` 传递操作。[客户端](../../game/platform/analytics.ts)只发送允许的 `workshop_*` 事件名、校区、页面和随机访客标识，不传模块 ID、昵称、设置、存档或异常原文。新增事件时同步校验[接收服务](../../deploy/analytics/server.mjs)、[活动库](../../deploy/analytics/activity.mjs)和[隐私专项](../../game/tools/analytics-privacy.mjs)。

| 名称表来源 | 地点数 | 统计活动 |
| --- | ---: | --- |
| [玉泉](../../game/areas/yuquan/tools/labels.ts) | 152 | 14 个委托 ID，由 [Game 事件](../../game/areas/yuquan/src/state.ts)交给 `events()` |
| [舟山](../../game/areas/zhoushan/tools/labels.ts) | 18 | [四项委托](../../game/areas/zhoushan/src/missionJournal.js)和[自由划艇](../../game/areas/zhoushan/src/kayakHud.js)。六门挑战只计对应委托 |
| [西溪](../../game/areas/xixi/tools/labels.ts)、[华家池](../../game/areas/huajiachi/tools/labels.ts) | 10、11 | 只记到访地标，手记成绩留在本地 |
| [之江](../../game/areas/zhijiang/tools/labels.ts) | 32 | `chime` 校时与 `ascent` 骑行，航迹、叶拓和采访内容留在本地 |
| [义乌](../../game/areas/yiwu/tools/labels.ts)、[海宁](../../game/areas/haining/tools/labels.ts) | 17、18 | 只记到访地标，语言、回信、同行作品、灯影成绩和观鸟记录留在本地 |

[接收服务](../../deploy/analytics/server.mjs)负责校验与授权，按配置向 Umami 转发固定校区路径。[活动库](../../deploy/analytics/activity.mjs)去重和聚合，[报表](../../deploy/analytics/dashboard.html)展示结果。新增地点、活动或改名后，在 `game/` 执行 `npm run analytics:labels`，由[工具](../../game/tools/analytics-labels.ts)生成同版 `deploy/analytics/labels.json`，按[升级顺序](../how-to/deploy.md#多校区升级顺序)重建服务并兼容旧页面。生成表、凭据和数据库不进版本库。运行[隐私专项](../how-to/testing.md#统计与隐私)并核对[指标与隐私](../how-to/deploy.md#指标与隐私)。

## 存档兼容

**先分清共享档案和本校进度。** [openProfile](../../game/gameplay/profile.ts) 读取 `qiushi.profile.2`，首次使用时从下列旧键收集穿搭、偏好与成绩。没有明确操作前只读。多套穿搭冲突时保留原组合，玩家可选定或跳过。仅在同一浏览器、同一来源共享，离线文件与网站各自保存。

外观沿用四个 `base` 编号和 36 项参数。[角色档案](../../game/platform/identity.ts) 增加可选的 `template` 与 `build`。前者指定标准脸及其默认身形，后者只记录手选身形。缺少两者时沿用经典造型。跨校区要同时传递完整外观和原有基础脸编号。详情见[骨架比例](../../game/engine/avatar/physique.ts)、[服装调整](../../game/engine/avatar/tailoring.js)和[面部材质](../../game/engine/avatar/complexion.js)。

| 字段 | 兼容要求 |
| --- | --- |
| `version`、`revision` | 格式为 2，每次变更后读回核对。发现未知格式或旧页发生冲突时保留原文，提示刷新 |
| `look`、`face`、`choice`、`presets` | [衣柜](../../game/engine/avatar/wardrobe.js)使用稳定文本 ID。舟山、西溪、华家池和义乌的旧索引 0–2 不变，玉泉 0–7 映射到 3–10，之江 0–2 对应 `songfeng`、`maple-red`、`qiushi-blue`。毕业外套需要 `yuquan.finale` 成绩 |
| `portrait` | `state.portrait` 保存昵称、基础脸、五官、模板、身形与表情。`profile.portrait` 由 [portraitForFace](../../game/gameplay/profile.ts) 按当前脸型解析，可返回配对预设。换装或临时换脸不能丢掉原造型 |
| `camera` | 只保存跟随 0、第一人称 1。旧档的 2 由 [preferredView](../../game/engine/camera/views.ts) 按跟随读取。按 3 的临时构图不写入共享偏好。玉泉的本地编号和[之江存点](../../game/areas/zhijiang/src/journal.ts)中的航拍参数各自转换 |
| `keys`、`clock`、`autoTime`、`weather`、`season`、`sensitivity`、`volume`、`music` | 跨校共用偏好。自动时钟在保存点采样，点灯临时入夜不写入 |
| `journey` | [mergeJourney](../../game/gameplay/journey.ts) 合并到访、试驾、收藏及印章。时间取最快，分数取最高。下坡赛先比讲义页数，再比对应局用时。只汇总成绩与索引，照片和回放留在本区 |

### 共享键与冲突处理

- **角色选择与安装记录分开保存。** [形象数据](../../game/platform/identity.ts)中的 `guest` 是 `guestFiles` 的稳定下标，新增角色只能在末尾追加。0–8 对应 `classicGuestFiles` 九款合集。沧澜 9/10、青梧 11/12、栖霞 13/14，前者为学姐，后者为 Q 版。六款是独立的[工坊模块](../../game/gameplay/workshop/catalog.json)。[选角分组](../../game/ui/portraitMenu.ts)按造型排列，读写时使用 `item.guest`，不能按显示次序重新编号。
- **先看旧档如何合并。** 多校穿搭不同会进入 `choice: pending`，跳过后变为 `skipped`，仍按各校 `presets` 显示。大厅独立捏脸页未选新配色时保留原决定。游戏内确认统一穿搭后变为 `shared`，原搭配仍可选回。见[角色与菜单](../how-to/gameplay.md#修改角色与菜单)。
- **再看渲染时的选择。** 林川和苏禾没有 `guest` 下标，羽澄用 `hazumi` 标记。依次核对 `state.portrait`、`profile.portrait` 与 [visiblePortrait](../../game/engine/avatar/selection.ts) 的返回值。模块缺失或停用时只回退显示，不能自动下载或覆盖原选择。重新启用后换校复核[跨校形象](../../game/tests/naturalPortrait.test.ts)。
- **工坊按部署目录隔离。** [本机存储](../../game/platform/workshop/storage.ts)的库名与缓存名由 `qiushi.workshop.1:` 加游戏根地址组成，七校共用。IndexedDB 的 `modules:web` 和 `modules:source` 分别保存成品和开发服务的开关、设置和安装清单。首次读取兼容旧键 `modules`。两种模式只接受各自的资源入口。关闭总开关不清除单项选择，卸载保留设置。到「管理 → 空间管理」单独确认清空设置。遇到文件缺失先按[工坊验收步骤](../how-to/workshop.md#验收)复现，避免清空整个站点。

- `qiushi.avatar.v1` 与 `qiushi.sky.v1` 是[旧角色与天气](../../game/platform/identity.ts)的只读迁移来源。没有 `portrait` 字段时可导入旧脸型，显式 `null` 表示没有捏脸，不再导入。只在初始化时采用旧天气。保存捏脸用 `profile.sculpt()`，打开编辑器时保留档案快照，防止旧草稿覆盖另一页的更新。
- `qiushi.graphics.v1` 保存[画面偏好](../../game/platform/graphics.ts)。玉泉另有流畅与均衡选项。之江的流畅选项保存为 `qiushi.zhijiang.light.1`，回到标准或精细时关闭，其他校区沿用共享偏好。天气使用共享档案中的 `weather`。
- `qiushi.last-area.1` 只保存最后实际进入的校区 ID。未登记的标识、当前校区与单文件版都不显示跨区续玩入口。删除这个偏好不会删除进度。
- [七校拼景](../../game/gameplay/postcards.ts)按[有效的履历记录](../../game/gameplay/journey.ts)决定上色。越界的玉泉收集号、缺前站的之江映后记录或义乌回信不计入进度。独立键 `qiushi.postcards.1` 只存所选时段和晨光、晚霞、夜色三套环线各七块景片的方向，按校区 ID 读取 0 至 5 的整数。逐块回退异常值，重新计算连通性和可下载状态。没有七张可达地图时隐藏入口。跨页冲突优先保留另一页的拼景，禁用存储时仅在当前标签页继续。见[拼景回归](../../game/tests/postcards.test.ts)。

[本地存储](../../game/platform/storage.ts)返回 `ok` 表示原文一致或保存成功，`changed` 表示发现冲突，`blocked` 表示无法读写。存储暂时不可用时可继续在本页游玩。恢复后用原快照重试，冲突时保留另一页的写入。只读刷新不能丢弃本页未保存的变更。

首次加载时，`null` 表示读到空键，`undefined` 表示没能读取。恢复访问后，独立存档只在确认空键时允许补存，发现既有内容时提示刷新。共享档案会补读缺失的穿搭、捏脸与设置，再与当前选择和其他页面的记录合并。已成功读取的旧预设保持不变，避免把本局新产生的锚点当成历史穿搭。

[会话测试](../../game/tests/campus-session.test.ts)覆盖退出补存与标题换校，[档案测试](../../game/tests/profile.test.ts)覆盖跨页冲突、旧档和不可写状态。[四校旅行](../../game/tests/world-trip.mjs)与[七校往返](../../game/tests/campus-exchange.mjs)检查实际换校、取消、重试与恢复。旧版写回存档时可能丢失新增字段，切包前按[回退步骤](../how-to/deploy.md#4-更新与回退)检查。

### 各校区原有键

**舟山**　[起点](../../game/gameplay/explorer.js)使用 `zhoushan.explorer.3`，记录旧脸型、造型、锚点与自定坐标。[地点下标](../../game/areas/zhoushan/src/locations.js)从 0 起，菜单编号从 1 起。图书馆仍为 1，遵义北楼、校医院、大学精神石追加为 15、16、17。旧客户端若从默认起点重新保存，会替换无法识别的新锚点。

- [委托](../../game/areas/zhoushan/src/missionJournal.js)在 `zhoushan.missions.1` 下按已知任务 ID 保存正的有限秒数。积分由完成项推算，重玩不重复加分。点亮灯塔沿用 `beacon` 与启真塔下标 2，`zhoushan.tower.1` 和旧委托键内的 `beacon` 取有效最小值。
- [自由划艇](../../game/areas/zhoushan/src/kayakHud.js)用 `zhoushan.paddle.six.1` 保存正数秒数，结算时重新比较本机最佳。
- [蓝眼泪夜航](../../game/areas/zhoushan/src/glowRun.js)用 `zhoushan.glow.1` 另存本机最高整数分。只在本局绘制航迹，不存坐标，不影响六门挑战及四项委托。

**西溪与华家池**　出生锚点分别存入 `xixi.explorer.3` 与 `huajiachi.explorer.3`，地点下标只在所属校区有效。[西溪手记](../../game/areas/xixi/src/gameRules.js)使用 `xixi.adventure.1`，[华家池手记](../../game/areas/huajiachi/src/gameRules.js)使用 `huajiachi.adventure.1`。`next` 为三站中的下一站序号（0 至 2），未接或结束时为 -1。`best` 按支线顺序保存三个最高分，`practice` 单独保存试玩最高分。修改站点顺序时要考虑已保存的成绩与进度。

华家池步道改线后，[锚点读取](../../game/gameplay/explorer.js)校验原坐标和人物碰撞后的落点。旧版可抵达、新版无法落脚的[和平岛旧岸及桥面](../../game/areas/huajiachi/src/island.js)存点就近移到新桥或步道，保留视角方向。换装和跨校时继续保存原坐标，玩家主动设置新锚点时才替换。未开放水域中的无效点不参与迁移。

**之江**　[zhijiang.journal.1](../../game/areas/zhijiang/src/journal.ts) 保存起点、存点、旧三色编号、校时、骑行、复拍、山居、借版、压印、放映等本区进度。`leaves` 只接收 `sweetgum` 和 `camphor`，不保存笔迹。

- `bookmark` 若因模型艇桌、桥廊栏杆、报摊或树干变化而不再可站，读取时尝试移到旁边的安全点并保留朝向。只有视角 3 接受合法的 [flight](../../game/areas/zhijiang/src/flight.ts) 取景参数，坏取景数据不会抹掉有效的地面存点。
- [voyage](../../game/areas/zhijiang/src/voyage.ts) 保存最快完航的秒数、里程、桥孔和最多 180 个坐标点，`surveyed` 最多 16 个桥孔编号。读到损坏的航迹时独立恢复其他字段。
- [校刊](../../game/areas/zhijiang/src/gazette.ts)的 `paper` 保存一份可选草稿和各题材最近的刊稿，只保留题材、问答、机位、版式和标题选项。临时观光车、借入图版和个人坐标不跨区。

**义乌**　[起点与护照](../../game/areas/yiwu/README.md#存档兼容)沿用 `yiwu.explorer.3` 的出生点和旧造型，`yiwu.adventure.1` 保存语种、护照、分数与回信。正式成绩和关联回信进入履历，自由练习不影响「四城笔友」。[四城风筝会](../../game/areas/yiwu/src/kiteRules.js)另用 `yiwu.kites.1` 保存 `bridge`、`shore`、`tower` 三处的最高分，每项由五次命中累加，失手得 0，命中一次得 16 至 20 分。读取时只接受可能出现的总分，例如 60 有效、61 无效。达到 48 分才为该处点亮印记。[伙伴同行](../../game/areas/yiwu/src/walkRules.js)用 `yiwu.walks.1` 保存 `pending` 与 `finished`，分别记录三条路线中途和完成时的左右选择。重走时保留上次作品。

**海宁**　[记录簿](../../game/areas/haining/src/book.js)用 `haining.adventure.1` 保存 `anchor`、`visited`、个人存点 `pin` 和灯影成绩。`best` 依次保存启尔桥、钟楼、惟学书院的最高分。有效成绩为 40 至 100 之间的 4 的倍数，0 表示未完成。仅有效成绩进入履历。可选的 `egrets` 只收录拍到的姿态 `still`、`dip`、`fly`，不保存原图。旧存点与南门柱脚、前庭灯杆、大讲堂扶手、斜撑或河岸新树重合时，[定位函数](../../game/areas/haining/src/ground.js)寻找邻近空地，保留原坐标。湖桥映灯的选孔、播放进度、夜色和机位均不写入。遇到未知版本时拒绝覆盖。

**玉泉**　[save.ts](../../game/areas/yuquan/src/save.ts) 对两个 `localStorage` 键分别处理。读入时先建立默认值，再逐字段校验，旧档缺字段时保留默认值。未知字段如早期的 `units` 会被忽略。个人存点写入原记录簿的可选字段 `pin`，只接受校区范围内的水平坐标和有限朝向。实际返回时重新检查落脚点，不保存车辆和高度。

| 键 | 类型与默认值 | 读写入口 |
| --- | --- | --- |
| `yuquan.v1.journal` | `Journal`、`fresh()` | 游戏通过 `openJournal()` 持有 `state`、`status()` 和 `save()`。单次读取可用 `restore(SAVE, fresh())` |
| `yuquan.v1.options` | `Options`、`defaults()` | `openOptions()` 给出 `state` 与 `save()`，保留老存档的精简格式和未知字段，默认值只在读取时补足。时间与自动流转一起保存。旧预览首次改方向键或鼠标时同时写入两项。写入前再核对原文，其他页已更新时留待重试 |

### 哪些值标识同一项内容

玉泉的下标从 0 开始。按下标保存的集合应在末尾追加，调整顺序会让旧编号指向别的内容。按名称或字符串标识保存的项目，改名时需要在校验过滤前迁移旧值。

| 进度字段 | 编号或名称的来源 |
| --- | --- |
| `places`、`photos`、`seals`、`cats`、`buddy` | [places.ts](../../game/areas/yuquan/src/world/places.ts) 的 `PLACES`、`PHOTOS`、`SEALS`、`CATS` 下标。`places` 始终包含正大门 0，`buddy` 是猫的下标，-1 表示未选择 |
| `outfit`、`rides` | [content.ts](../../game/areas/yuquan/src/content.ts) 中的服装下标和 `rideOrder` 中的载具字符串 |
| `jobs` | `JobId` 字符串映射到 `time`、`best`、`medal`、`count`。仅恢复 `JOBS` 内已知委托。[badgeCount](../../game/areas/yuquan/src/progress.ts) 统计不同的常规委托，排除 `finale` |
| `achievements` | [progress.ts](../../game/areas/yuquan/src/progress.ts) 中的成就名。`badgeStatus().earned` 包括已获的旧奖，`complete` 只看当前目标是否达成 |
| `aerial` | [航拍机位 frames](../../game/areas/yuquan/src/activities/flight/shots.ts) 的下标，与普通相册独立。六格小图只存内存，回标题清空 |
| `teas`、`dishes`、`canteen` | [杯贴](../../game/areas/yuquan/src/activities/delivery/errands.ts)与[节气菜](../../game/areas/yuquan/src/activities/dining/seasons.ts)用下标。[怡膳堂](../../game/areas/yuquan/src/activities/dining/tables.ts)用去重后的窗口名，两处怡家馆共用一枚章 |
| `latte` | 按[图案顺序](../../game/areas/yuquan/src/activities/dining/latte.ts)保存各图案最高分，当前为三个 0 到 100 的整数。端走才结算，草稿和导出图片不入档 |
| `bookBest`、`bookNotes` | 按[图书馆故事](../../game/areas/yuquan/src/activities/study/margins.ts)顺序保存成绩和书签，分别由 `validBest`、`validNotes` 校验 |
| `lap`、`hillLap` | 竞速和长板下坡回放，每秒采样 10 次。帧损坏或长度越界时丢弃整段回放，已通过校验的成绩保留 |
| `rc`、`bikeRuns` | [遥控车](../../game/areas/yuquan/src/activities/remote/rcCourse.ts)按赛道标识校验成绩和轨迹。[骑行](../../game/areas/yuquan/src/activities/sports/cycling.ts)按委托标识校验分段时间和轨迹，分段数须与旗门数一致 |
| `swimBest`、`gigs` | [游泳](../../game/areas/yuquan/src/activities/sports/swim.ts)按 `sprint`、`practice` 记录时间，[演出](../../game/areas/yuquan/src/activities/concert/encore.ts)按 `groove`、`solo` 记录成绩 |

完整字段以 [save.ts](../../game/areas/yuquan/src/save.ts) 的 `Journal` 和 `Options` 为准。旧档样例见[存档测试](../../game/areas/yuquan/tests/save.test.ts)，扩充集合后保留奖项的样例见[成就测试](../../game/areas/yuquan/tests/progress.test.ts)。

## 坐标与高度

各校区独立定义空间。舟山以[图书馆](../../game/areas/zhoushan/README.md)为原点。[西溪](../map/xixi.md)和[华家池](../map/huajiachi.md)各用独立的 WGS84 原点，投影后以米为单位，+X 向东，+Z 向南。[之江](../map/zhijiang.md)投影后旋转校园轴线，[义乌](../map/yiwu.md)使用学院图上的相对位置。[海宁](../../game/areas/haining/src/model.js)的本地坐标乘以 `metres`（57 / 27.5）转为世界坐标，调用[通行与车队](../../game/areas/haining/src/streets.js)时注意反向换算。

### 玉泉空间约定

世界距离用米，`yaw` 用弧度。正大门附近为原点，面朝图书馆为 −Z，右侧为 +X，向上为 +Y。[move](../../game/areas/yuquan/src/math.ts) 中 `yaw = 0` 朝 −Z，`π/2` 朝 +X。局部轴沿大草坪布置，地理投影的 20.1° 旋转见 [bake_map.py](../../game/areas/yuquan/tools/map/bake_map.py) 的 `project`。车身使用另一套局部轴，车头为 +Z，驾驶员左侧为 +X。

| 接口 | 高度基准 |
| --- | --- |
| [padY、abovePad](../../game/areas/yuquan/src/world/grades.ts) | `padY(x,z)` 从拟合网格插值得到建筑基面。`abovePad(p)` 等于脚底世界高度减去当地基面 |
| [groundY](../../game/areas/yuquan/src/world/relief.ts) | 室外地表的世界高度，包括局部台阶、池岸、折桥和山路。可能低于相邻建筑基面 |
| [Campus](../../game/areas/yuquan/src/world/campus.ts) | `solid` 的顶和底相对指定的 `datum`，默认用判定点的 `padY`。`post` 从 `groundY` 起算。`roof` 和 `ceiling` 接收世界高度。`hit` 的可选 `y` 也用世界高度，省略则取 `padY` |
| [placeOnGrades](../../game/areas/yuquan/src/art/core/grading.ts) | 普通静态模型按基面抬高。已用绝对高度定位的根节点标记 `userData.surveyed = true`。实例化网格在生成时处理高度 |

### 地点与镜头

[places.ts](../../game/areas/yuquan/src/world/places.ts) 中，`PLACES` 是可站立的到达点，`PINS` 是同编号的地图图钉，`driveEntrances` 列出部分驾驶入口。`PHOTOS` 有独立编号、目标和取景位，不能用地点下标代替。

- 常用地点包括田径场 8、二食堂 12、四食堂 57、怡膳堂 59、民族餐厅 60、乒乓球房 63、教十八 65、校庆倒计时 148。
- 图书馆北池「团结」是地点 29、影集 9，南池「向上」是地点 30、影集 10。[屋顶](../../game/areas/yuquan/src/world/buildings/libraryCrown.ts)、[花境](../../game/areas/yuquan/src/world/buildings/libraryGarden.ts)和[两池](../../game/areas/yuquan/src/world/buildings/libraryPools.ts)提供空间参数，[可见模型](../../game/areas/yuquan/src/art/library/)与声音共用 `poolShow` 的时间和座位判定。
- 碧玉池是地点 28、影集 7。[jadePond.ts](../../game/areas/yuquan/src/world/scenery/jadePond.ts) 提供碰撞、喷口速度、落点和浅水判定。[景观模型](../../game/areas/yuquan/src/art/landscape/)中的 `jadeStone`、`jadeGarden`、`jadeWater`、`jadeOptics` 分管石雕、绿化、水珠与水面。许愿倒计时只在当前局内生效。

实景依据见[地图校核](../map/README.md)，落点、楼层和镜头的复测步骤见[修改地图](../how-to/modify-map.md)。

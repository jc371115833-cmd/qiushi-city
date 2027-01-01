# 游戏架构与运行循环

[文档首页](../README.md) · [源码和数据速查](../reference/codebase.md) · [修改玩法](../how-to/gameplay.md)

## 区域与平台

网页按校区分入口。同一站点内换校会加载新的页面，只创建目标校区的场景、模拟、音频和输入。同源页面可以读取共享档案。地图、坐标、楼层和局内活动归各校区，跨区只传目的地标识。连续步行可达的街区应留在同一张地图里。

| 归属 | 管什么 | 依赖范围 |
| --- | --- | --- |
| [玉泉](../../game/areas/yuquan/README.md)、[舟山](../../game/areas/zhoushan/README.md)、[西溪](../../game/areas/xixi/README.md)、[华家池](../../game/areas/huajiachi/README.md)、[之江](../../game/areas/zhijiang/README.md)、[义乌](../../game/areas/yiwu/README.md)、[海宁](../../game/areas/haining/README.md) | 游戏入口、坐标、高度、模型、交互、活动与存档格式 | 本区代码、本区资源与下列共享层，禁止导入另一校区 |
| [界面](../../game/ui/) | 标题、游玩界面、操作指南、暂停、地图、世界手册与场景组装 | 玩法、引擎、平台、资源 |
| [玩法](../../game/gameplay/) | 人物偏好、履历、签章、存档协调、旅行与追逐 | 引擎、平台、资源 |
| [引擎](../../game/engine/) | 动作映射、固定步长、人物骨架、驾驶与场景绘制 | 平台、资源 |
| [平台](../../game/platform/) | 启动恢复、校区切换、画布、横屏和渲染节奏、存储容错与统计 | 资源和浏览器接口 |
| [资源](../../game/assets/) | 人物、头像、共享材质及字体，含来源与许可 | 文件和构建时 URL |
| [可选扩展](../../game/expansions/) | 机甲、人物的模块入口、专属资源、许可和测试 | 模块内部和共享层。基础游戏只能通过[指定适配器](#可选扩展)访问入口 |
| [工程工具](../../game/tools/) | 从名单生成页面、检查依赖与文档、编排测试、构建和打包 | 可调用各区约定的工具入口。运行时不引用工具、测试或部署脚本 |
| [公共测试](../../game/tests/) | 平台单元测试、跨校区真实操作 | 可以组合各区测试助手。各区玩法测试保留在自己的目录 |

[依赖检查](../../game/tools/runtime-graph.mjs)按 `layers` 限制导入方向。共享层通常只引用本层和更底层。读取校区登记表和加载扩展的例外都在 `checkBoundary` 内显式列出。各校区彼此独立，这条边界也适用于静态资源、动态加载和类型导入。公共层需要地形、活动或存档时，由校区传数据或回调。

## 校区登记与会话

[登记表](../../game/areas.json)提供公开顺序、入口、站点、调车和解锁信息。网页默认打开玉泉，其余六校位于站点下的 `<id>/`。单文件版只含玉泉。[校区目录](../../game/gameplay/campuses.ts)是运行时读取登记表的唯一入口，标题、世界手册与落点转换都用它。目录不引入校区模型、碰撞或任务代码。

[createSession](../../game/ui/session/index.ts) 在一页里只组装一次世界手册、到站解析和[游玩状态](../../game/ui/session/play.ts)。一页可以经历多局游戏。

- 首次进入一局才记录到访，更新「继续上次」所用的校区 ID。换装和重选起点延续本局。地图和暂停清空输入并挂起模拟。
- 回标题时先存本区进度和共享档案。另一页已写入新进度时留在场景并提示刷新。浏览器不允许持久化时提示玩家，仍可在本页继续使用。
- [标题换校](../../game/ui/menu/home.ts)与「继续上次」先执行 `checkpointTitle()` 和手册的 `checkpoint()`。它们会重试退出时未写入的进度、义乌标题页语言、共享档案和七校拼景。浏览标题不会新建本地游玩记录或推进时钟。

## 一次跨校旅行

1. 玩家从世界手册选择一站。[手册](../../game/ui/world.ts)打开时暂存校园时间并暂停移动、活动计时与活跃统计。选择站点和确认出发时都会检查追逐限制和是否要放弃当前活动。
2. [depart](../../game/gameplay/travel.ts) 依次检查本区进度、拼景和共享档案。取消、保存失败或浏览器当场拒绝跳转，都会保留当前场景和借用的车船。导航请求被接受后才结束本局。
3. 目标地址取自当前页面内的同源校区链接。旅行参数只带校区和站点，例如 `?travel=zhoushan&anchor=dock`。`session.arrival()` 仅消费一次匹配的参数，尝试从地址栏移除它们，保留其他参数和片段。陌生站点回 `gate`，没有旅行时返回 `null`。地点下标 `0` 也可能是合法落点。
4. 目标校区按本地规则放置步行角色。原场景的速度、乘客、临时夜景和未完成的一局活动不随行。浏览器后退若恢复了缓存页，重新读取档案、撤销旧出发确认并清空模拟累积时间。字段约定见[存档兼容](../reference/codebase.md#存档兼容)。

## 七校共享界面

| 玩家操作 | 共用组件与校区分工 |
| --- | --- |
| 进入、暂停、查按键 | [标题](../../game/ui/menu/home.ts)、[暂停](../../game/ui/pause.ts)、[指南](../../game/ui/guide.ts)、[快捷栏](../../game/ui/hud/toolbar.ts)读取当前键位方案。义乌提供双语选角和[英文手册](../../game/ui/worldEnglish.ts)，之江提供观光车与放映说明 |
| 移动、骑行、切换面板 | [摇杆](../../game/engine/controls/pointer.ts)处理移动和转向，[地图手势](../../game/ui/map/gesture.ts)处理拖动和缩放。之江和海宁共用[骑行仪表](../../game/ui/hud/cycle.ts)。切面板时释放触点与按键 |
| 树木 | [普通树与批量绘制](../../game/engine/scene/landscape.js)共用树形，[风动](../../game/engine/scene/vegetation.ts)沿用各校场景时钟。校区提供种植坐标和避让，玉泉保留遮挡裁剪与古樟，之江的山脊和古树单独绘制 |
| 单车、电动车与长板 | 七校共用[车轮模拟](../../game/engine/physics/wheels.ts)与[握把、踏板尺寸](../../game/engine/vehicles/cycleFit.ts)。车轮跟随位移，单车曲柄按 `cadence` 积分，松脚、倒车或复位时可独立停转。踏频只存在本次骑行，旧档缺省为零。玉泉保留叫车、腾空特技和[本地骑姿](../../game/areas/yuquan/src/art/people/people.ts)，其余六校共用[车架](../../game/engine/vehicles/personal.ts)与[骑姿](../../game/engine/avatar/cycling.js)，按车位分配车型，调用 `ridePersonal` 驱动，切航拍或复位时用 `parkPersonal` 清空速度与离地状态。车型读 `kind`，`bike` 布尔值仅区分小型载具与汽车的通行规则 |
| 角色与步态 | [学生骨架](../../game/engine/avatar/studentModel.ts)并发加载时共享模型，每人单独克隆。精细玩家的 [步态](../../game/engine/avatar/walker.js)按实际米速更新，短暂停步时落脚。玉泉保留轻量人物和手持道具姿态，近处优先分配精细角色 |
| 打招呼、挥拳与飞踢 | [动作判定](../../game/gameplay/interaction.ts)统一时间、米制距离与朝向。校区提供行人和遮挡查询，每帧依次计时、按本地碰撞移动、结算。行人拒绝回应时返回 false，只有实际命中的拳脚才回调 onStrike。离开步行状态时取消动作。[动作按钮](../../game/ui/hud/gestures.ts)读取同一份按键表 |
| 查地点、预览与快旅 | [地图外框](../../game/ui/map/atlas.ts)、[坐标变换](../../game/ui/map/surface.ts)、[目录](../../game/ui/map/directory.ts)、[雷达](../../game/ui/map/radar.ts)和[图钉](../../game/ui/map/markers.ts)共享。四区使用[漫游地图](../../game/ui/map/roaming.js)，[玉泉](../../game/areas/yuquan/src/ui/map/map.ts)、[之江](../../game/areas/zhijiang/src/atlas.ts)和[海宁](../../game/areas/haining/src/map.js)各自适配楼层与地形。预览地点与确认快旅分开，参考点不能快旅 |
| 寻路、跟随任务 | [通行与转向](../../game/engine/navigation/)提供网格寻路和碰撞检测，[路线引导](../../game/gameplay/navigation/)协调手动导航和任务目标。各区提供边界、门厅、道路、楼层和载具限制 |
| 查看任务与收集 | [任务板](../../game/ui/tasks/board.ts)接收摘要、步骤和操作回调。预览不会接取任务。奖励与结算留在本区。[七校拼景](../../game/ui/postcards.ts)根据[共享记录](../../game/gameplay/postcards.ts)上色，无需加载其他地图 |
| 取景与下载 | [取景框](../../game/ui/photo/view.ts)共用快门与预览。进入时清空输入、挂起模拟和活跃计时，退出后还原镜头和人物。[玉泉摄影](../../game/areas/yuquan/src/ui/media/photo.ts)判定影集与春樱，其余六校使用[漫游相机](../../game/ui/photo/roaming.ts)。之江古建复拍与放映剧照归本区，图片在本地生成和下载 |

## 可选扩展

[工坊](../how-to/workshop.md)面向项目随包提供的可选内容。七校读取同一份安装状态，页面切换时只重建当前校区的表现和输入。单文件玉泉保留基础玩法。

1. [构建脚本](../../game/tools/workshop.mjs)根据[登记表](../../game/gameplay/workshop/catalog.json)生成资源清单，写入各入口页面。扩展文件随站点发布，未安装时浏览器不请求模块脚本、人物模型或机甲录音。
2. 玩家确认后，[队列](../../game/gameplay/workshop/index.ts)调用[下载与存储](../../game/platform/workshop/storage.ts)。所有文件通过大小和 SHA-256 校验才切换安装记录。只下载时不挂接到场景。
3. [开关快照](../../game/platform/workshop/access.ts)通知[机甲](../../game/ui/workshop/flight.ts)、[羽澄](../../game/engine/avatar/hazumi.ts)和[整套人物](../../game/engine/avatar/guests.ts)适配器。它们只能加载各自获准的固定入口。存档不提供可执行脚本或导入路径。
4. 停用后释放实例、监听、镜头和音效，空中停用先安全着陆。玩家档案与安装记录[分开保存](../reference/codebase.md#共享键与冲突处理)。没有模型时用基础外观继续玩。

### 进校与换装

- **进校**　[preparePlayerOutfit](../../game/ui/session/outfit.ts)仅在档案选了扩展人物时等待工坊检查，设置等待上限，再准备已启用的目标模型。[玉泉](../../game/areas/yuquan/src/art/people/playerVisual.ts)准备整套角色时不等待基础脸贴图。[四校漫游](../../game/ui/roaming/play.js)、[之江](../../game/areas/zhijiang/src/actors.ts)和[海宁](../../game/areas/haining/src/main.js)并行准备玩家与[基础头像](../../game/engine/avatar/appearance.js)。
- **换装**　[bindPlayerOutfit](../../game/ui/session/outfit.ts) 保留当前可用角色，目标就绪后才替换。切换选择会让旧请求失效，停用当前造型则立即回退。编辑器的[试穿预览](../../game/ui/avatar/portrait.ts)等目标模型渲染后才撤掉角色卡。
- **失败与释放**　[学生骨架](../../game/engine/avatar/studentModel.ts)下载中断、文件截断或响应超时会重试一次。[可选模型](../../game/engine/avatar/characterAsset.ts)按安装版本共享资源，实例各自持有骨架。停用后停止新挂接，待最后一个使用者释放后回收。恢复时沿用[档案选择](../reference/codebase.md#共享键与冲突处理)。

## 七校操作约定

统一键位和原分校键位都从[动作表](../../game/engine/controls.ts)取值。键盘、触控和快捷栏发出相同动作。先处理已打开的窗口、输入框和专项活动，再按机甲、驾驶、步行选择响应。一个输入只交给当前状态，关闭面板、切校和失焦均需清空按住状态。

| 改动 | 先看这里 | 保留在校区的内容 |
| --- | --- | --- |
| 镜头和按键 | [镜头选择](../../game/engine/camera/views.ts)、[漫游输入](../../game/engine/controls/roaming.ts)、[界面骨架](../../game/ui/hud/shell.ts) | 玉泉的镜头编号顺序不同，先转换再写入偏好。3 的临时构图不跨校保存 |
| 人物和道具 | [步行](../../game/engine/physics/walking.ts)、[攻防](../../game/gameplay/interaction.ts)、[受击](../../game/gameplay/reaction.ts)、[步行道具](../../game/ui/roaming/footKit.js) | 场地可行走范围、剧情人物锚点、玉泉投掷蓄力和足球 |
| 车库和驾驶 | [会话](../../game/ui/session/index.ts)把借车、活动与存点交给[世界手册](../../game/ui/world.ts)，[动力学](../../game/engine/physics/wheels.ts)和[驾驶触控](../../game/ui/hud/driving.ts)负责共用行为 | 校区检查空地、可达性和任务条件，处理车身坐标与地形，保留原车型、专属线路与车辆解锁 |
| 生活和存点 | 9 进入履历中的校园生活，B 打开车库。O 和 Shift+R 与页面按钮走同一套保存、召回处理，R 在统一键位下只就近脱困 | 存点沿用各校存储槽，缺失或无效时保留其他进度。之江和海宁旧键位 R 仍可返回存点 |

普通游玩用 [bindPlayKeys](../../game/platform/gameKeys.ts) 接入全局键盘，标题页和活动用 bindScopedKeys 限定接管范围。项目检查会拒绝校区自行注册全局 keydown。新增活动如需接管按键，要限定生效状态并更新操作提示。在 [操控验收](../../game/tests/campus-controls.mjs) 和 [机甲验收](../../game/tests/lingxiao.mjs) 中检查对应状态的进出、切镜、触控中心和可点击性。

## 七个入口如何复用代码

每个游戏页面由一套 [GameLoop](../../game/engine/timing.ts) 驱动。[BrowserFrames](../../game/platform/frames.ts) 只安排一个待执行的动画帧。页面隐藏或进入往返缓存时取消这一帧、清空输入并暂停计时。恢复后先重新采样时间，避免将后台时间算进移动或活动。WebGL 上下文丢失会停机，浏览器恢复上下文后重新加载页面。

| 入口 | 校区负责的部分 |
| --- | --- |
| [玉泉](../../game/areas/yuquan/src/main.ts) | `Game.tick` 驱动移动、楼层、[下坡赛](../../game/areas/yuquan/src/activities/sports/downhillChallenge.ts)与委托。配餐、鹰眼和演出等活动可在主场景暂停时单独更新。动态画质与渲染间隔由本区决定 |
| [舟山](../../game/areas/zhoushan/src/main.js) | 向 [playRoaming](../../game/ui/roaming/play.js) 提供车库楼层、岛岸交通、水域、划艇、[蓝眼泪追光](../../game/areas/zhoushan/src/glowRun.js)、[地标视角](../../game/areas/zhoushan/src/arrivals.js)和[观景台](../../game/areas/zhoushan/src/lookout.js) |
| [西溪](../../game/areas/xixi/src/main.js)和[华家池](../../game/areas/huajiachi/src/main.js) | 通过 [playCampus](../../game/ui/notebook/play.js) 接入 `playRoaming`，保留各自的地标、陈设、路线与手记小游戏 |
| [义乌](../../game/areas/yiwu/src/main.js) | 复用 `playRoaming`，保留双语选角、[手册文案](../../game/ui/worldEnglish.ts)、交流护照、迎新伙伴、[每日寻书](../../game/areas/yiwu/src/bookHunt.js)和地球互动 |
| [之江](../../game/areas/zhijiang/src/main.ts) | [山地模拟](../../game/areas/zhijiang/src/game.ts)调用共用步行与骑行计算，[本区适配](../../game/areas/zhijiang/src/session.ts)处理时钟和按键。观光车、古建复拍、放映、叶拓、模型艇与校刊由本区管理 |
| [海宁](../../game/areas/haining/src/main.js) | 独立处理[湖桥通行](../../game/areas/haining/src/ground.js)、[书院灯影与镜阵](../../game/areas/haining/src/tasks.js)、[五景取景台](../../game/areas/haining/src/camera.js)、[湖桥映灯](../../game/areas/haining/src/showcase.js)、[河湾观鸟](../../game/areas/haining/src/birdwatch.js)和[本区记录](../../game/areas/haining/src/book.js)，复用漫游光照与骑行组件 |

[漫游循环](../../game/ui/roaming/loop.js)服务舟山、西溪、华家池和义乌。[到站视角](../../game/engine/scene/arrival.ts)定义普通起点、房间和锚点的构图，校区可按地标覆盖。[跟随镜头](../../game/engine/camera/chase.js)与角色移动共用分层碰撞。修改落点时也要复测原起点编号、链接直达、第一人称和墙边遮挡。

四校在[室内坐标与双室布局](../../game/engine/scene/rooms.js)、[家具](../../game/engine/scene/furniture.js)、[行人](../../game/gameplay/roaming/pedestrians.js)与[车流](../../game/gameplay/roaming/traffic.js)上复用同一套计算。校区提供停车位、路径、地面高度与陈设，舟山的地库坡道和义乌的双语展板都在本校实现。西溪、华家池与义乌还共用[路面与种植](../../game/engine/scene/gardens.js)。随机种子和种植顺序会改变树的位置与碰撞，改动后要复测三校通行。

- **计时**　`session.playing()` 表示一局尚未退出。`GameLoop` 的 `playing()` 决定是否按 1/60 秒步长推进模拟，`active()` 决定是否累计游玩时长。取景和菜单可以继续绘制，限时小游戏也可以单独计时。当前模拟步打开对话框时，放弃这一帧剩下的步数。例如之江放映时山路与骑行计时暂停，播放影片仍算游玩，暂停影片后才停止累计时长。
- **角色**　[外观表](../../game/engine/avatar/wardrobe.js)将稳定 ID 映射到衣服、面容和头像。[学生模型](../../game/engine/avatar/student.ts)与[步行驱动](../../game/engine/avatar/walker.js)各自接入玉泉动作与其他校区的骑行、划艇与投篮等动作。加载与失败恢复见[进校与换装](#进校与换装)。角色尺寸和碰撞由模拟决定。
- **运动**　[步行](../../game/engine/physics/walking.ts)和[车轮](../../game/engine/physics/wheels.ts)提供步幅、坡度、转向与制动。各区给出地面和碰撞。舟山、西溪、华家池、义乌与海宁复用[单车](../../game/gameplay/roaming/bikes.js)，舟山适配[车棚与停放位置](../../game/areas/zhoushan/src/bikes.js)。[行人击退](../../game/gameplay/roaming/knockback.js)与[追逐规则](../../game/gameplay/pursuit.ts)分开结算。只有实际命中和高速撞停进入公共时间窗，任务保护与视线查询由校区提供。玉泉沿用巡逻车，其余校区用[步行巡逻](../../game/gameplay/roaming/patrol.js)。
- **光照**　[世界时钟](../../game/engine/daylight.ts)按模拟时间推进，提供太阳高度与昼夜混合比例。[室外光照](../../game/engine/scene/lighting.ts)统一日光、天光、地面反射与雾色，各区按地形和全景设置方向、能见度与室内灯光。[漫游光照](../../game/ui/roaming/day.js)还要适配全景天空与[天气](../../game/engine/scene/weather.js)。雨滴和花瓣随昼夜调亮度，雾密度按镜头高度调整。[之江场景](../../game/areas/zhijiang/src/view.ts)保留山地夜空与室内灯光。舟山点灯与之江放映只覆盖当前场景的显示时间。
- **声音**　[环境声](../../game/platform/ambience.ts)按天气调节风和雨。玉泉沿用本地录音和道具音效，其余六校由会话创建滤波噪声，跟随游戏活动、静音与音量变化，退出后释放。

## 从登记到成品

1. [读取器](../../game/tools/areas.mjs)检查路径大小写、入口、署名和交接页。[开发服务](../../game/tools/dev.mjs)可以额外预览一个草稿，公开名单不变。
2. [Vite](../../game/vite.config.ts) 从每区的 `index.html` 生成相对链接，在外部脚本之前注入[启动恢复](../../game/platform/boot.js)。脚本、样式或关键资源失败时仍可刷新或转到另一区域。只有一个目的地时直接跳转，更多时由[切换器](../../game/platform/switcher.ts)打开选择框。浏览器支持导航记录且双方都标记安全返回时才复用相邻页面，否则打开目标地址。
3. [构建](../../game/tools/build.mjs)按入口核对 Vite 清单与延迟依赖。输出包含基础资源、可选扩展、`workshop-sw.js`、署名、地图导出和 `SITE-SHA256.txt`。先校验临时目录，再替换已有的构建目录。[打包](../../game/tools/pack.mjs)重新核对文件并生成 ZIP，另做一次只含玉泉的内联构建。分发与回退见[交付指南](../how-to/deploy.md)。
4. 可选[游玩统计](../reference/codebase.md#可选的游玩统计)按校区与区内编号记事件。统计服务读取生成的名称表，无需运行场景。统计不可用时游戏仍能运行。

## 以玉泉为例追踪一次互动

玩家按下互动键时，浏览器知道按了哪个键，游戏模拟知道附近有什么、当前能做什么。两者通过指令和事件协作。例如在怡膳堂，端起餐盘、找到同层的空位、坐下得章都可以在 Node 中验证。镜头有没有穿过隔断、手机上能否点到按钮，则需要浏览器验证。

### 浏览器和模拟共用一个校园

[入口页面](../../game/areas/yuquan/index.html)提供载入画面和画布。[entry.ts](../../game/areas/yuquan/src/entry.ts)按[启动地址](../reference/codebase.md#启动与返回)选择校园大厅或游戏。进入场景后，[main.ts](../../game/areas/yuquan/src/main.ts) 挂载界面模板、恢复画质设置，调用 [createCity](../../game/areas/yuquan/src/art/city.ts) 创建 Three.js 场景和 [Campus](../../game/areas/yuquan/src/world/campus.ts)。随后用 `city.world`、本页进度和设置创建 [Game](../../game/areas/yuquan/src/game.ts)。模拟测试可以直接构造 `new Game(new Campus())`，省去整个渲染过程。

渲染器成功创建后，[启动资源加载器](../../game/areas/yuquan/src/art/core/assets.ts)并行读取字体和地面纹理。贴图超时或解码失败时，网页包重试一次，再用近似颜色。字体可以退回系统字形。建筑图集和地图底图通过[画布分配函数](../../game/platform/drawing.ts)绘制。触屏设备会缩小大型静态画布的像素尺寸，用缩放变换保留绘制坐标。若直接操作像素或复制图集，应按画布实际宽高换算。排障步骤见[启动与显示](../how-to/testing.md#启动与显示排障)。

校园的空间规则保存在 `world/`。同一段楼梯的尺寸供模型、支撑面和室内地图使用。楼上和楼下能有相同的平面坐标，所以互动还要考虑脚底高度。[怡膳堂的座位判定](../../game/areas/yuquan/src/activities/dining/tables.ts)会检查楼层、接近方向和沿途遮挡。只挪动模型，玩家仍会在旧位置遇到障碍。

`Game` 组织活动、移动、导航和结算。活动可以调用游戏提供的能力，例如[课堂答辩](../../game/areas/yuquan/src/activities/study/seminar.ts)通过构造函数接收游戏实例，用 `import type` 引用它的类型。这样活动无需反向加载创建自己的模块，也无需访问 DOM。

### 一次互动如何变成画面

1. [Input](../../game/areas/yuquan/src/client/input.ts) 把键盘和触控的单次指令交给 `main.ts` 的 `act()`。例如按 E 时，当前模式决定它交给普通互动还是专用活动。在普通探索中，`Game.action()` 选择附近的操作，`Game.interact()` 执行它。
2. 移动和刹车等持续输入由 `Input.sample()` 生成 [Controls](../../game/areas/yuquan/src/state.ts)。普通游戏模式下，`GameLoop` 使用 `FixedClock` 每帧最多累积 0.1 秒，每满 1/60 秒执行一次 `update(step)`，由它调用 `Game.tick()`。渲染回调把当前帧交给 `paint`。因此一帧可以运行零个或多个模拟步。跳跃和松手信号采样一次就清除，补跑多个模拟步也只触发一次。
3. 游戏把声音、镜头、提示、结算和保存请求放入事件队列。`events()` 在指令处理后或模拟步之间消费一批事件。若结算打开面板，循环会清掉剩余时间并停止推进普通模拟，避免结算画面出现后角色还在移动。
4. 客户端更新镜头、天气、人物、特效、声音、屏幕提示和反射，再调用 `city.draw()`。普通拍照与航拍在绘制后读取当前画布，使导出内容对应刚刚取景的这一帧。

活动使用的时间来源取决于玩家在控制谁。游泳和遥控车在 `Game.tick()` 中接管输入。演出、摆波和航拍有各自的更新分支。比如航拍时地面角色停在教十八，[FlightStudio](../../game/areas/yuquan/src/ui/media/flightStudio.ts) 推进飞行并摆放相机，取景光线只影响这次航拍。面板也有例外，配餐和视力挑战由 `tickArcade()` 单独计时。

### 触控为什么要转换坐标

[GameDisplay](../../game/platform/viewport.ts) 在移动设备默认横屏入口尝试[请求全屏](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen)和[锁定方向](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock)。实际窗口可能依然是竖向，此时玉泉把游戏容器 `#viewport` 顺时针旋转 90°。窗口真正横过来后，页面撤掉旋转。主动选择竖屏只影响本局，回标题时释放游戏申请的方向锁和自动全屏。

这时屏幕上的右边缘对应游戏画面的上边缘。指针位置和控件边界要一起换算到游戏坐标，摇杆才会沿手指推动的方向移动。原生按钮点击由浏览器命中，导出照片来自画布，两者都无需再旋转。

同一个动作可能同时由键盘和多个触点按住。最后一个输入源正常松开时才结算投篮。系统取消最后一个触点、丢失捕获或窗口失焦时撤销蓄力。[地图手势](../../game/ui/map/gesture.ts)另行跟踪触点，第二根手指加入后即使没有移动，也会取消本次点选资格。

### 哪些状态会留下

| 状态 | 保留到什么时候 |
| --- | --- |
| 委托进度、借用载具、临时路线 | `leaveJob()` 按退出原因清理。纸翼委托成功可以继续滑翔，中止或失败会返回地面，换委托由下一项安排起点 |
| 餐盘、座位、起身位置等现场状态 | 传送和回标题都会调用 `leaveLocation()`。回标题还会重建玩家、恢复停车位及其导航障碍，清除剩余事件 |
| 已获印章、成绩、收藏和设置 | 存入浏览器的进度或设置。常规开局从正大门开始，无需重建上次的现场 |

以[怡膳堂](../../game/areas/yuquan/src/activities/dining/canteen.ts)为例，端盘是临时动作，坐下吃饭才把窗口名写入进度。刷新后即使餐盘消失，已获印章仍在。相同的窗口名也能让两条队伍共用一枚章。

`Game.save()` 先结算成就，再发保存事件。`main.ts` 合并同一批事件中的写入请求。游戏页隐藏时会清空输入、静音并尝试保存，空闲标题页跳过这次写入，避免刚打开的页面覆盖原有进度。

多个标签页可能各自持有不同进度。[openJournal()](../../game/areas/yuquan/src/save.ts) 通过 [openSlot()](../../game/platform/storage.ts) 在写前重新读取本地原文，与本页最近读入或成功写出的原文比较。这样即便浏览器还没通知本页，旧页面关掉时也能发现另一页已保存或删除的进度。发现差异后本页暂停写入，刷新才会载入新进度。具体字段和状态码见[存档兼容](../reference/codebase.md#存档兼容)。

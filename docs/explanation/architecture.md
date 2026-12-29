# 游戏架构与运行循环

[文档首页](../README.md) · [源码和数据速查](../reference/codebase.md) · [修改玩法](../how-to/gameplay.md)

## 区域与平台

网页按校区分入口。玉泉在 `/`，舟山在 `/zhoushan/`，西溪在 `/xixi/`，华家池在 `/huajiachi/`，之江在 `/zhijiang/`，义乌在 `/yiwu/`，海宁在 `/haining/`。每次加载只创建当前校区的场景、模拟、音频和输入。同源下切换页面可保留本地记录。西溪、华家池和义乌会保存手记或护照站点进度，之江会保存校时、筹备、叶拓和最快航迹，海宁会保存灯影成绩，正在进行的一局小游戏只在本页有效。浏览器可自行回收或缓存旧页面。仅需连续走过去的街区归同一世界管理。需要独立装载和存档的地图才另建区域。

| 归属 | 管什么 | 依赖范围 |
| --- | --- | --- |
| [玉泉](../../game/areas/yuquan/README.md)、[舟山](../../game/areas/zhoushan/README.md)、[西溪](../../game/areas/xixi/README.md)、[华家池](../../game/areas/huajiachi/README.md)、[之江](../../game/areas/zhijiang/README.md)、[义乌](../../game/areas/yiwu/README.md)、[海宁](../../game/areas/haining/README.md) | 游戏入口、坐标、高度、模型、交互、活动与存档格式 | 本区代码、本区资源与下列共享层，禁止导入另一校区 |
| [界面](../../game/ui/) | 标题、游玩界面、操作指南、暂停、地图、世界手册与场景组装 | 玩法、引擎、平台、资源 |
| [玩法](../../game/gameplay/) | 人物偏好、履历、签章、存档协调、旅行与追逐 | 引擎、平台、资源 |
| [引擎](../../game/engine/) | 动作映射、固定步长、人物骨架、驾驶与场景绘制 | 平台、资源 |
| [资源](../../game/assets/) | 人物、头像、共享材质及字体，含来源与许可 | 文件和构建时 URL |
| [平台](../../game/platform/) | 启动恢复、校区切换、画布、横屏和渲染节奏、存储容错与统计 | 平台内部和运行依赖。无校区引用，不解释地标或任务 |
| [工程工具](../../game/tools/) | 从名单生成页面、检查依赖与文档、编排测试、构建和打包 | 可调用各区约定的工具入口。运行时不引用工具、测试或部署脚本 |
| [公共测试](../../game/tests/) | 平台单元测试、跨校区真实操作 | 可以组合各区测试助手。各区玩法测试保留在自己的目录 |

[依赖检查](../../game/tools/runtime-graph.mjs)沿入口追踪静态、动态、类型和资源引用。类型引用也受校区边界约束，但不会产生运行时循环。依赖方向由 `layers` 决定，平台负责浏览器能力，公共层接收参数或回调。地图的专用数据留在本校区。

## 共享界面

新功能先在[共用界面](../../game/ui/)里选入口。[标题](../../game/ui/menu/home.ts)、[游玩面板](../../game/ui/hud/shell.ts)、[导览地图](../../game/ui/map/atlas.ts)、[暂停菜单](../../game/ui/pause.ts)和[操作指南](../../game/ui/guide.ts)负责结构、按键提示和风格。校区传递地名、状态或活动按钮，视图切换时保留原有场景，不重复注册全局事件。

- 玉泉、舟山、西溪、华家池和之江用同一套标题组件。义乌从[双语选角页](../../game/areas/yiwu/src/spawn.js)出发，保留语种和起点。按 Y 可在[世界手册](../../game/ui/world.ts)选站或返回校园大厅，按 K 进入[形象工作室](../../game/ui/avatar/studio.ts)。
- 场景用[虚拟摇杆](../../game/engine/controls/pointer.ts)处理镜头和移动，地图用[地图手势](../../game/ui/map/gesture.ts)处理缩放与拖动。横屏和竖持旋转都要验收，切面板时释放输入。
- 玉泉由[地图适配](../../game/areas/yuquan/src/ui/map/map.ts)和[地名搜索](../../game/areas/yuquan/src/ui/finder.ts)接入本区路网、楼层与收藏。舟山、西溪、华家池和义乌由[漫游地图](../../game/ui/map/roaming.js)接入地点、门厅与车队。之江的[地点目录](../../game/areas/zhijiang/src/directory.ts)和[山路计算](../../game/areas/zhijiang/src/route.ts)处理骑行转步行与楼门。地图共用[坐标变换](../../game/ui/map/surface.ts)和[列表检索](../../game/ui/map/directory.ts)。
- [路网与转向](../../game/engine/navigation/)提供网格寻路、通行检测和转向计算。漫游地图通过[路线引导](../../game/gameplay/navigation/)协调任务目标和手动导航。校区提供边界、碰撞、楼层、通行条件和落点。区分选中、导航和快旅，只有确认快旅才调用位移逻辑。手动目标不写入档案。
- [任务板](../../game/ui/tasks/board.ts)接收任务摘要、步骤和可用动作。[之江手记](../../game/areas/zhijiang/src/activities.ts)和[义乌护照](../../game/areas/yiwu/src/passportBoard.js)也用这套卡片。接取、放弃、奖励和存档均由各活动处理。切换预览不应启动活动或发出统计事件。
- [相机](../../game/ui/photo/view.ts)共用取景、快门和预览。进入时清空移动输入、挂起模拟和活跃计时，离开时还原视角和人物可见性。玉泉的摄影收录与春樱判定保留在[玉泉摄影](../../game/areas/yuquan/src/ui/media/photo.ts)，其余六校由[漫游相机](../../game/ui/photo/roaming.ts)处理人像、第一人称与航拍。之江古建复拍和放映剧照仍由本区处理。图片只在本地生成和下载。
- 菜单的「继续上次」只保存最近实际进入的校区标识。它只能打开当前构建列出的目标，不改变原有任务、照片和起点的存档格式。浏览器不能持久化时仍可进入游戏。

## 一次跨校旅行

1. 按 Y 后，玉泉的 [act](../../game/areas/yuquan/src/main.ts)、[之江主循环](../../game/areas/zhijiang/src/main.ts)、[海宁入口](../../game/areas/haining/src/main.js)或其余四区的 [campusSession](../../game/ui/roaming/session.js) 暂存校园时间并打开[手册](../../game/ui/world.ts)。面板暂停移动、活动计时与活跃统计，清除尚未释放的按键和触点。
2. 玩家选择站点，确认前后都检查追逐和当前活动。[depart](../../game/gameplay/travel.ts) 先检查本地存档，再保存共享档案。取消或写入失败就留在本区，不释放正在使用的车船。任务册保留已完成项目，跨区接力在每站手动盖章。
3. 目标 URL 从页面中已登记的相对链接生成。地址只传校区及站点 ID，例如 `?travel=zhoushan&anchor=dock`。目标地图就绪后解析站点、清掉旅行参数，在本区落点重新生成玩家。陌生站点回校门。车辆速度、乘客、坐标、临时夜景和局内操作均留在原场景。
4. 浏览器后退可能重新加载，也可能从往返缓存恢复。恢复时重读共享档案、撤销未确认的出发页并清掉模拟累积时间。新增字段先查[存档兼容](../reference/codebase.md#存档兼容)。

## 七个入口如何复用代码

每个游戏页面由一套 [GameLoop](../../game/engine/timing.ts) 驱动。[BrowserFrames](../../game/platform/frames.ts) 只安排一个待执行的动画帧。页面隐藏或进入往返缓存时取消这一帧、清空输入并暂停计时。恢复后先重新采样时间，避免将后台时间算进移动或活动。WebGL 上下文丢失会停机，浏览器恢复上下文后重新加载页面。

海宁维护湖桥可达面和灯影镜阵。[七校拼景](../../game/ui/postcards.ts)只读共享履历中的有效记录，不加载其他场景。每页只创建一套场景，浏览器换页是场景生命周期的边界。

| 入口 | 校区负责的部分 |
| --- | --- |
| [玉泉](../../game/areas/yuquan/src/main.ts) | `Game.tick` 驱动移动、楼层与委托。配餐、鹰眼和演出等活动可在主场景暂停时单独更新。动态画质与渲染间隔由本区决定 |
| [舟山](../../game/areas/zhoushan/src/main.js) | 向 [playRoaming](../../game/ui/roaming/play.js) 提供车库楼层、岛岸交通、水域、划艇、[地标视角](../../game/areas/zhoushan/src/arrivals.js)和[观景台](../../game/areas/zhoushan/src/lookout.js) |
| [西溪](../../game/areas/xixi/src/main.js)和[华家池](../../game/areas/huajiachi/src/main.js) | 通过 [playCampus](../../game/ui/notebook/play.js) 接入 `playRoaming`，保留各自的地标、陈设、路线与手记小游戏 |
| [义乌](../../game/areas/yiwu/src/main.js) | 复用 `playRoaming`，保留双语选角、[手册文案](../../game/ui/worldEnglish.ts)、交流护照、迎新伙伴和地球互动 |
| [之江](../../game/areas/zhijiang/src/main.ts) | [山地模拟](../../game/areas/zhijiang/src/game.ts)调用共用步行与骑行计算，[本区适配](../../game/areas/zhijiang/src/session.ts)处理时钟和按键。观光车、古建复拍、书票和放映仍由本区管理 |

[漫游循环](../../game/ui/roaming/loop.js)服务舟山、西溪、华家池和义乌。[到站视角](../../game/engine/scene/arrival.ts)定义普通起点、房间和锚点的构图，校区可按地标覆盖。[跟随镜头](../../game/engine/camera/chase.js)与角色移动共用分层碰撞。修改落点时也要复测原起点编号、链接直达、第一人称和墙边遮挡。

- **计时**　`playing()` 决定是否推进模拟，`active()` 决定是否累计游玩时长。取景和菜单可以继续绘制，限时小游戏也可以单独计时。当前模拟步打开对话框时，放弃这一帧剩下的步数。例如之江放映时山路与骑行计时暂停，播放影片仍算游玩，暂停影片后才停止累计时长。
- **角色**　[外观表](../../game/engine/avatar/wardrobe.js)将稳定 ID 映射到衣服、面容和头像。[学生模型](../../game/engine/avatar/student.ts)与[步行驱动](../../game/engine/avatar/walker.js)各自接入玉泉动作与其他校区的骑行、划艇与投篮等动作。玉泉在离线、低画质或加载失败时使用原骨架。角色尺寸和碰撞由模拟决定。
- **运动**　[步行](../../game/engine/physics/walking.ts)和[车轮](../../game/engine/physics/wheels.ts)提供步幅、坡度、转向与制动计算。各区给出可通行范围、地面和碰撞。舟山的[分层碰撞](../../game/engine/physics/levels.js)区分车库和地面，之江按山路和台阶限制骑行。玉泉的巡逻车与漫游四区的步行巡逻员共用[追逐规则](../../game/gameplay/pursuit.ts)和[提示](../../game/ui/hud/pursuit.ts)。
- **光照**　[世界时钟](../../game/engine/daylight.ts)按模拟时间推进，提供太阳高度与昼夜混合比例。各区按场景设置太阳方向、雾和灯光。[漫游光照](../../game/ui/roaming/day.js)还要适配全景天空与[天气](../../game/engine/scene/weather.js)。雨滴和花瓣随昼夜调亮度，雾密度按镜头高度调整。[之江场景](../../game/areas/zhijiang/src/view.ts)保留山地夜空与室内灯光。舟山点灯与之江放映只覆盖当前场景的显示时间。

## 从登记到成品

1. [登记表](../../game/areas.json)定义区域 ID、显示顺序、首页和离线区域。[读取器](../../game/tools/areas.mjs)检查路径大小写、入口、署名和交接页。[开发服务](../../game/tools/dev.mjs)可以额外预览一个草稿，公开名单不变。
2. [Vite](../../game/vite.config.ts)从每区的 `index.html` 生成相对链接，在外部脚本之前注入[启动恢复](../../game/platform/boot.js)。脚本、样式或关键资源失败时仍可刷新或转到另一区域。只有一个目的地时直接跳转，更多时由[切换器](../../game/platform/switcher.ts)打开选择框。浏览器支持导航记录且双方都标记安全返回时才复用相邻页面，否则打开目标地址。
3. [构建](../../game/tools/build.mjs)按入口核对 Vite 清单与延迟依赖。输出只含可达资源、署名、地图导出和 `SITE-SHA256.txt`。先校验临时目录，再替换已有的构建目录。[打包](../../game/tools/pack.mjs)重新核对文件并生成 ZIP，另做一次只含玉泉的内联构建。分发与回退见[交付指南](../how-to/deploy.md)。
4. [读写工具](../../game/platform/storage.ts)提供读写与保存前的原文比对。由各区决定如何验证或合并数据。统计只在显式启用的网页包中工作，按区域 ID 和区内编号记事件。[统计服务](../../deploy/analytics/)只读生成的名称表，无需运行 3D 场景。

新增区域见[接入步骤](../how-to/add-area.md)。以下以玉泉为例，沿一个操作追踪模拟、画面、输入和保存。

玩家按下互动键时，浏览器知道按了哪个键，游戏模拟知道附近有什么、当前能做什么。两者通过指令和事件协作。例如在怡膳堂，端起餐盘、找到同层的空位、坐下得章都可以在 Node 中验证。镜头有没有穿过隔断、手机上能否点到按钮，则需要浏览器验证。

## 浏览器和模拟共用一个校园

[入口页面](../../game/areas/yuquan/index.html)提供载入画面和画布。[entry.ts](../../game/areas/yuquan/src/entry.ts)按地址选择校园大厅或游戏。`#home`、`#studio` 和 `#campuses` 可进入大厅，旅行与续玩参数优先进入游戏。进入场景后，[main.ts](../../game/areas/yuquan/src/main.ts) 挂载界面模板、恢复画质设置，调用 [createCity](../../game/areas/yuquan/src/art/city.ts) 创建 Three.js 场景和 [Campus](../../game/areas/yuquan/src/world/campus.ts)。随后用 `city.world`、本页进度和设置创建 [Game](../../game/areas/yuquan/src/game.ts)。模拟测试可以直接构造 `new Game(new Campus())`，省去整个渲染过程。

渲染器成功创建后，[启动资源加载器](../../game/areas/yuquan/src/art/core/assets.ts)并行读取字体和地面纹理。贴图超时或解码失败时，网页包重试一次，再用近似颜色。字体可以退回系统字形。建筑图集和地图底图通过[画布分配函数](../../game/platform/drawing.ts)绘制。触屏设备会缩小大型静态画布的像素尺寸，用缩放变换保留绘制坐标。若直接操作像素或复制图集，应按画布实际宽高换算。排障步骤见[启动与显示](../how-to/testing.md#启动与显示排障)。

校园的空间规则保存在 `world/`。同一段楼梯的尺寸供模型、支撑面和室内地图使用。楼上和楼下能有相同的平面坐标，所以互动还要考虑脚底高度。[怡膳堂的座位判定](../../game/areas/yuquan/src/activities/dining/tables.ts)会检查楼层、接近方向和沿途遮挡。只挪动模型，玩家仍会在旧位置遇到障碍。

`Game` 组织活动、移动、导航和结算。活动可以调用游戏提供的能力，例如[课堂答辩](../../game/areas/yuquan/src/activities/study/seminar.ts)通过构造函数接收游戏实例，用 `import type` 引用它的类型。这样活动无需反向加载创建自己的模块，也无需访问 DOM。

## 一次互动如何变成画面

1. [Input](../../game/areas/yuquan/src/client/input.ts) 把键盘和触控的单次指令交给 `main.ts` 的 `act()`。例如按 E 时，当前模式决定它交给普通互动还是专用活动。在普通探索中，`Game.action()` 选择附近的操作，`Game.interact()` 执行它。
2. 移动和刹车等持续输入由 `Input.sample()` 生成 [Controls](../../game/areas/yuquan/src/state.ts)。普通游戏模式下，`GameLoop` 使用 `FixedClock` 每帧最多累积 0.1 秒，每满 1/60 秒执行一次 `update(step)`，由它调用 `Game.tick()`。渲染回调把当前帧交给 `paint`。因此一帧可以运行零个或多个模拟步。跳跃和松手信号采样一次就清除，补跑多个模拟步也只触发一次。
3. 游戏把声音、镜头、提示、结算和保存请求放入事件队列。`events()` 在指令处理后或模拟步之间消费一批事件。若结算打开面板，循环会清掉剩余时间并停止推进普通模拟，避免结算画面出现后角色还在移动。
4. 客户端更新镜头、天气、人物、特效、声音、屏幕提示和反射，再调用 `city.draw()`。普通拍照与航拍在绘制后读取当前画布，使导出内容对应刚刚取景的这一帧。

活动使用的时间来源取决于玩家在控制谁。游泳和遥控车在 `Game.tick()` 中接管输入。演出、摆波和航拍有各自的更新分支。比如航拍时地面角色停在教十八，[FlightStudio](../../game/areas/yuquan/src/ui/media/flightStudio.ts) 推进飞行并摆放相机，取景光线只影响这次航拍。面板也有例外，配餐和视力挑战由 `tickArcade()` 单独计时。

## 触控为什么要转换坐标

[GameDisplay](../../game/platform/viewport.ts) 在移动设备默认横屏入口尝试[请求全屏](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen)和[锁定方向](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock)。实际窗口可能依然是竖向，此时游戏把整个 `#viewport` 顺时针旋转 90°。窗口真正横过来后，页面撤掉旋转。主动选择竖屏只影响本局，回标题时释放游戏申请的方向锁和自动全屏。

这时屏幕上的右边缘对应游戏画面的上边缘。指针位置和控件边界要一起换算到游戏坐标，摇杆才会沿手指推动的方向移动。原生按钮点击由浏览器命中，导出照片来自画布，两者都无需再旋转。

同一个动作可能同时由键盘和多个触点按住。最后一个输入源正常松开时才结算投篮。系统取消最后一个触点、丢失捕获或窗口失焦时撤销蓄力。[地图手势](../../game/ui/map/gesture.ts)另行跟踪触点，第二根手指加入后即使没有移动，也会取消本次点选资格。

## 哪些状态会留下

| 状态 | 保留到什么时候 |
| --- | --- |
| 委托进度、借用载具、临时路线 | `leaveJob()` 按退出原因清理。纸翼委托成功可以继续滑翔，中止或失败会返回地面，换委托由下一项安排起点 |
| 餐盘、座位、起身位置等现场状态 | 传送和回标题都会调用 `leaveLocation()`。回标题还会重建玩家、恢复停车位及其导航障碍，清除剩余事件 |
| 已获印章、成绩、收藏和设置 | 存入浏览器的进度或设置。再次进入时从正大门开始，无需重建上次的现场 |

以[怡膳堂](../../game/areas/yuquan/src/activities/dining/canteen.ts)为例，端盘是临时动作，坐下吃饭才把窗口名写入进度。刷新后即使餐盘消失，已获印章仍在。相同的窗口名也能让两条队伍共用一枚章。

`Game.save()` 先结算成就，再发保存事件。`main.ts` 合并同一批事件中的写入请求。游戏页隐藏时会清空输入、静音并尝试保存，空闲标题页跳过这次写入，避免刚打开的页面覆盖原有进度。

多个标签页可能各自持有不同进度。[openJournal()](../../game/areas/yuquan/src/save.ts) 通过 [openSlot()](../../game/platform/storage.ts) 在写前重新读取本地原文，与本页最近读入或成功写出的原文比较。这样即便浏览器还没通知本页，旧页面关掉时也能发现另一页已保存或删除的进度。发现差异后本页暂停写入，刷新才会载入新进度。具体字段和状态码见[存档兼容](../reference/codebase.md#存档兼容)。

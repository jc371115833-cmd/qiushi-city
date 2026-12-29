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
| [game/ui/](../../game/ui/) | [标题与起点](../../game/ui/menu/)、[游玩界面](../../game/ui/hud/)、[地图与搜索](../../game/ui/map/)、[任务板](../../game/ui/tasks/)、[取景框与照片](../../game/ui/photo/)、[暂停](../../game/ui/pause.ts)、[世界手册](../../game/ui/world.ts)、[漫游场景装配](../../game/ui/roaming/play.js)、[漫游循环](../../game/ui/roaming/loop.js)、[西溪与华家池共用入口](../../game/ui/notebook/play.js) |
| [game/areas/yuquan/](../../game/areas/yuquan/README.md) | [玉泉入口](../../game/areas/yuquan/index.html)。 TypeScript、样式、已处理的地图和媒体资源。改模型、功能和数据都从源码开始 |
| [game/areas/zhoushan/](../../game/areas/zhoushan/) | [舟山入口](../../game/areas/zhoushan/src/main.js)、海岛路网、地下车库、划艇、实验馆、启真塔和测试。地图与操作见[舟山校核](../map/zhoushan.md) |
| [game/areas/xixi/](../../game/areas/xixi/) | [西溪入口](../../game/areas/xixi/src/main.js)、[南北园地标](../../game/areas/xixi/src/xixi.js)、[拾遗手记](../../game/ui/notebook/adventures.js)与[连字成诗](../../game/areas/xixi/src/games.js)。见[西溪校核](../map/xixi.md) |
| [game/areas/huajiachi/](../../game/areas/huajiachi/) | [华家池入口](../../game/areas/huajiachi/src/main.js)、[沿湖地标](../../game/areas/huajiachi/src/huajiachi.js)、[寻荷手记](../../game/ui/notebook/adventures.js)与[蜻蜓点水](../../game/areas/huajiachi/src/games.js)。见[华家池校核](../map/huajiachi.md) |
| [game/areas/zhijiang/](../../game/areas/zhijiang/) | [之江入口](../../game/areas/zhijiang/src/main.ts)、[山地路网](../../game/areas/zhijiang/src/route.ts)、[手记](../../game/areas/zhijiang/src/journal.ts)、[放映镜头](../../game/areas/zhijiang/src/cinema.ts)、[叶拓](../../game/areas/zhijiang/src/leaf-book.ts)、[巡桥](../../game/areas/zhijiang/src/voyage.ts)、[校刊](../../game/areas/zhijiang/src/newsroom.ts)和[地图校核](../map/zhijiang.md) |
| [game/areas/yiwu/](../../game/areas/yiwu/) | [义乌入口](../../game/areas/yiwu/src/main.js)、[双语界面](../../game/areas/yiwu/src/language.js)、[四城来信](../../game/areas/yiwu/src/letters.js)、[风筝](../../game/areas/yiwu/src/kiteFlight.js)、[建筑](../../game/areas/yiwu/src/district.js)、[伙伴同行](../../game/areas/yiwu/src/walks.js)和[地图校核](../map/yiwu.md) |
| [game/areas/haining/](../../game/areas/haining/) | [海宁入口](../../game/areas/haining/src/main.js)、[可走地面](../../game/areas/haining/src/ground.js)、[灯影](../../game/areas/haining/src/light.js)、[两岸放灯](../../game/areas/haining/src/showcase.js)和[地图校核](../map/haining.md) |
| [game/tests/](../../game/tests/) 与 [game/tools/](../../game/tools/) | 公共测试、[跨区往返](../../game/tests/campus-trip.mjs)、构建、打包与文档校验。区域内的 `tests/` 与 `tools/` 存放各自的模拟测试、浏览器用例和专用工具。命令见[测试指南](../how-to/testing.md) |
| [deploy/](../../deploy/) | 静态站点的容器模板、代理示例和发布工具。[analytics/](../../deploy/analytics/) 是独立的可选统计服务 |
| [docs/](../README.md) 与 [.github/](../../.github/) | 文档索引、地图依据和项目图片，以及协作模板和 CI 工作流 |
| 本地目录 | `game/node_modules/` 是依赖，`game/reference/` 是研究资料，`game/artifacts/` 是诊断输出，`game/dist/` 和根目录 `release/` 是构建产物。这些目录无需提交 |

## 源码入口

定位一次跨区操作时，先看 [controls.ts](../../game/engine/controls.ts) 的语义动作。玉泉由 [Input](../../game/areas/yuquan/src/client/input.ts) 交给 [act](../../game/areas/yuquan/src/main.ts)，之江由[本区键位适配](../../game/areas/zhijiang/src/session.ts)交给[之江入口](../../game/areas/zhijiang/src/main.ts)，其他四区由 [roamingControls](../../game/engine/controls/roaming.ts) 交给 [campusSession](../../game/ui/roaming/session.js)。各区都调用 [createWorldMenu](../../game/ui/world.ts)。除之江外，开发地址加 `?inspect` 可在 `window.client` 查 `profile`，舟山、西溪、华家池和义乌还提供 `session`、`rides`、`missions`、`pos` 和 `patrol`。生产构建关闭调试入口。

玉泉源码路径相对 [game/areas/yuquan/src/](../../game/areas/yuquan/src/)。在开发地址后加 `?inspect`，载入后可在浏览器控制台读取 `window.client.g`（游戏）、`rig`（镜头）、`city`（场景）、`mode()`（当前模式）及 `frameRate()`（帧率、像素比、帧率上限、三角面数与绘制调用数）。这些成员都在 `window.client` 下，生产包关闭该入口。

| 要找的内容 | 文件与符号 |
| --- | --- |
| 校园大厅、捏脸与分支剧情 | [入口](../../game/areas/yuquan/src/entry.ts)按地址选择[大厅](../../game/areas/yuquan/src/entrance/welcome.ts)或三维世界。大厅与手册共用[捏脸](../../game/ui/avatar/studio.ts)。[校园生活](../../game/areas/yuquan/src/ui/life.ts)驱动[剧情状态](../../game/areas/yuquan/src/activities/campusLife.ts) |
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

默认构建可独立运行。统计启用后，访问、进入校园和前台时长由 [main.ts](../../game/areas/yuquan/src/main.ts) 与 [analytics.ts](../../game/platform/analytics.ts) 记录。地标和委托沿 `Game` → [事件类型](../../game/areas/yuquan/src/state.ts)（`place`、`jobState`）→ `events()` 传递。不要在模拟循环里直接发网络请求。

- 客户端只向同源 `/_qiushi` 上报。[接收服务](../../deploy/analytics/server.mjs)负责请求和权限，[活动库](../../deploy/analytics/activity.mjs)负责校验、去重和聚合，[报表](../../deploy/analytics/dashboard.html)呈现结果。统计库不承担存档恢复。
- 上报校区 ID 与区内编号。玉泉地标用 `PLACES` 下标，委托用 `JobId`。舟山用 [stops](../../game/areas/zhoushan/src/locations.js) 下标（平面距离小于 12 米时只记最近一处）、[舟山委托](../../game/areas/zhoushan/src/missionJournal.js)的字符串 ID 和独立 [kayak](../../game/areas/zhoushan/src/kayakHud.js) 计时。接取六门挑战后，划艇结果只计入对应委托。[西溪](../../game/areas/xixi/tools/labels.ts)和[华家池](../../game/areas/huajiachi/tools/labels.ts)各登记十处地点，同样只记 12 米以内最近的一处。两区的手记成绩保存在本地，未列入统计活动。[之江](../../game/areas/zhijiang/tools/labels.ts)登记 32 处地点、校时和骑行，[义乌](../../game/areas/yiwu/tools/labels.ts)和海宁各登记 17 处地点。语言、来信、印章、拼景方向、航迹、借版、采访选择、同行作品和灯影成绩仅存本地。新增、改名或更改显示标题后，在 `game/` 执行 `npm run analytics:labels`，由[名称表工具](../../game/tools/analytics-labels.ts)从同一版本生成 `deploy/analytics/labels.json`。部署统计服务时用新名称表重建镜像。不要手改生成文件或把它、运行凭据、数据库加入版本库。
- 变更事件时运行[统计与隐私专项](../how-to/testing.md#统计与隐私)，核对[指标与隐私](../how-to/deploy.md#指标与隐私)。在已有站点更新两端时要能处理仍在运行的旧页面。

## 存档兼容

**先分清共享档案和本校进度。** [openProfile](../../game/gameplay/profile.ts) 读取 `qiushi.profile.2`，首次使用时从下列旧键收集穿搭、偏好与成绩。没有明确操作前只读。多套穿搭冲突时保留原组合，玩家可选定或跳过。仅在同一浏览器、同一来源共享，离线文件与网站各自保存。

| 字段 | 兼容要求 |
| --- | --- |
| `version`、`revision` | 格式为 2，每次变更后读回核对。发现未知格式或旧页发生冲突时保留原文，提示刷新 |
| `look`、`face`、`choice`、`presets` | [衣柜](../../game/engine/avatar/wardrobe.js)使用稳定文本 ID。旧三区造型索引 0–2 不变，玉泉旧档 0–7 对应共享索引 3–10。毕业外套需有毕业巡游成绩 |
| `portrait` | [形象数据](../../game/platform/identity.ts)含昵称、基础脸和五官等参数。`state.portrait` 保存自定义造型，`profile.portrait` 仅在当前基础脸匹配且启用自定义时生效。换衣服或暂时换脸都要保留原造型 |
| `keys`、`camera`、`clock`、`autoTime`、`weather`、`season`、`sensitivity`、`volume`、`music` | 镜头在世界档为跟随 0、第一人称 1、远景 2。玉泉在入口换算原来的 0、2、1。自动时钟在保存点采样，点灯临时入夜不写入 |
| `journey` | [mergeJourney](../../game/gameplay/journey.ts) 合并到访、试驾、收藏及印章。时间取最快，分数取最高。下坡赛先比讲义页数，再比对应局用时。只汇总成绩与索引，照片和回放留在本区 |

旧大厅的 `qiushi.avatar.v1` 和 `qiushi.sky.v1` 只用于读取。缺少 `portrait` 时可导入旧造型，已有的面容选择优先。初始化共享档案时才采用旧天气。保存捏脸时用 `profile.sculpt()` 一次写入共享档案，避免另一页的旧草稿覆盖已保存的新形象。禁用存储后，本页仍可临时使用。

[档案测试](../../game/tests/profile.test.ts)覆盖多窗口、旧档和不可写状态。[旅行测试](../../game/tests/world-trip.mjs)检查换区、取消、写入失败、照片与手记。[跨校往返](../../game/tests/campus-exchange.mjs)还检查自定义脸型、之江存点、校时、义乌语言与护照。回退到 v1.6.0 时保留所有键。旧版看不到新印章，仍可读取各区旧键。

标题菜单单独存储 `qiushi.last-area.1`，值为最后实际进入的校区标识。未登记的标识、当前校区与单文件版都不显示跨区续玩入口。删除这一个偏好不会删除游戏进度。

### 各校区原有键

舟山共有四个本区存档键。[选角页](../../game/ui/roaming/spawn.js)通过[锚点存储](../../game/gameplay/explorer.js) 用 `zhoushan.explorer.3` 保存脸型、造型、锚点及自定坐标。[划艇计时](../../game/areas/zhoushan/src/kayakHud.js) 用 `zhoushan.paddle.six.1` 保存正数秒数。保留已有锚点编号与存档键。其他窗口更新后，旧选角页会提示刷新，划艇结算时重新比较本机最佳。站点级偏好 `qiushi.stats.off` 与游戏进度分开。

[地标数组](../../game/areas/zhoushan/src/locations.js)的下标从 0 起，选择起点页的编号从 1 起。图书馆仍用下标 1，落点移到新台阶前。遵义北楼、校医院、大学精神石使用追加的下标 15、16、17，原有地标无需改号。回退到 v1.4.0 时，旧版不识别这三个新锚点，会在选角页默认选中南门。只打开页面再回到新版，新锚点仍在。若用旧版从南门出发并成功保存，下一次启动就以南门为准。新增地点时同步[统计名称表](#可选的游玩统计)。

[委托记录](../../game/areas/zhoushan/src/missionJournal.js)在 `zhoushan.missions.1` 下按任务 ID 保存最佳秒数，读档时只接受已知任务的正有限数值。小潮的对话与按 J 打开的[委托册](../../game/areas/zhoushan/src/missions.js)共用同一份记录。积分由已完成的任务计算。重玩和跨校区切换不会重复加分，进行中的任务只保留在内存。「点亮灯塔」保留任务 ID `beacon` 和启真塔下标 2（菜单 03）。v1.6.0 起用独立的 `zhoushan.tower.1` 保存最佳秒数。首次读取或结算时与开发版委托键内的 `beacon` 取较小的有效值，防止 v1.5.0 结算旧委托覆盖新纪录。旧版已覆盖且没有备份的纪录无法恢复。

西溪与华家池保留兼容旧版的造型编号，出生锚点分别存入 `xixi.explorer.3` 与 `huajiachi.explorer.3`，地点下标只在所属校区有效。[西溪手记](../../game/areas/xixi/src/gameRules.js)使用 `xixi.adventure.1`，[华家池手记](../../game/areas/huajiachi/src/gameRules.js)使用 `huajiachi.adventure.1`。`next` 为三站中的下一站序号（0 至 2），未接或结束时为 -1。`best` 按支线顺序保存三个最高分，`practice` 单独保存试玩最高分。修改站点顺序时要考虑已保存的成绩与进度。

之江用 [zhijiang.journal.1](../../game/areas/zhijiang/src/journal.ts) 保存出生点、自定存点、校时、骑行、复拍、山居、借版、压印与放映筹备。可选的 `leaves` 只收 `sweetgum` 和 `camphor` 两项，不保存笔迹。读到落在新树干内的旧存点时，移到旁边的安全位置，保留视角。可选的 [voyage](../../game/areas/zhijiang/src/voyage.ts) 记录最快完航的秒数、里程、桥孔和最多 180 个游戏坐标点。`surveyed` 至多保存 16 个成功靠泊的桥孔编号。读到旧档或损坏的航迹时，其他记录照常读取。[山窗校刊](../../game/areas/zhijiang/src/gazette.ts)的 `paper` 保存一份可选草稿和每个题材最近的一份已刊稿，仅保留题材、问答、机位和已刊的版式、标题选项。存点若落在新摊位内，会移到摊位正面。保留预览版三色编号。松青、朱砂和靛蓝分别对应公共衣柜的松风、枫叶红和求是蓝。之江只汇总有效的收藏编号和骑行纪录，临时观光车、借入的图版和个人坐标不跨区。

[义乌](../../game/areas/yiwu/README.md#存档兼容)保留 `yiwu.explorer.3` 的出生点和旧造型，`yiwu.adventure.1` 保存语种、护照、分数与回信。正式成绩和关联回信进入履历，自由练习不影响「四城笔友」。[四城风筝会](../../game/areas/yiwu/src/kiteRules.js)另用 `yiwu.kites.1` 保存 `bridge`、`shore`、`tower` 三处的最高分，每项 0 至 100 分。[伙伴同行](../../game/areas/yiwu/src/walkRules.js)用 `yiwu.walks.1` 保存 `pending` 与 `finished`，分别记录三条路线中途和完成时的左右选择。重走时保留上次作品。旧档不必转换。原四校接力与「诗与荷」的条件保持不变。

[海宁](../../game/areas/haining/src/book.js)用 `haining.adventure.1` 保存出发点、到访、个人存点和灯影三站的最高分。按启尔桥、钟楼、惟学书院的顺序读取 `best`，40 到 100 之间且为 4 的倍数才是正式成绩。零表示未完成。其他区域只读取有效的最高分。湖桥映灯沿用这三项成绩，临时的选孔、播放进度、夜色和机位不写入存档。

[七校拼景](../../game/gameplay/postcards.ts)按有效任务与收集记录决定上色。独立键 `qiushi.postcards.1` 只存所选时段和晨光、晚霞、夜色三套环线各七块景片的方向，按校区 ID 读取 0 至 5 的整数。逐块回退异常值，重新计算连通性和可下载状态。没有七张可达地图时隐藏入口。跨页冲突优先保留另一页的拼景，禁用存储时仅在当前标签页继续。见[拼景回归](../../game/tests/postcards.test.ts)。

玉泉的 [save.ts](../../game/areas/yuquan/src/save.ts) 对两个 `localStorage` 键分别处理。读入时先建立默认值，再逐字段校验，旧档缺字段时保留默认值。未知字段如早期的 `units` 会被忽略。

| 键 | 类型与默认值 | 读写入口 |
| --- | --- | --- |
| `yuquan.v1.journal` | `Journal`、`fresh()` | 游戏通过 `openJournal()` 持有 `state`、`status()` 和 `save()`。单次读取可用 `restore(SAVE, fresh())` |
| `yuquan.v1.options` | `Options`、`defaults()` | `openOptions()` 给出 `state` 与 `save()`，保留老存档的精简格式和未知字段，默认值只在读取时补足。时间与自动流转一起保存。旧预览首次改方向键或鼠标时同时写入两项。写入前再核对原文，其他页已更新时留待重试 |
| `qiushi.avatar.v1`、`qiushi.sky.v1` | [旧角色与天气](../../game/platform/identity.ts) | 首次迁移只读。新昵称、捏脸和天气进入共享档案，保留各校预设与旧选择。换装和捏脸在同一版档案中检查并发冲突 |
| `qiushi.graphics.v1` | [画面偏好](../../game/platform/graphics.ts) | 标准或高画质，玉泉保留原有流畅与均衡选项。天气仍用共享档案的 weather 字段。 |

进度的 `ok` 表示本地原文一致或保存成功，`changed` 表示原文已变化，`blocked` 表示无法读写。写入前的比对也可能受阻。恢复读取后，仍须用原快照校验并重试保存才能出发。发现其他页面改动时优先报告冲突。玉泉设置单独合并，无法读取时暂停写入，写完读回核对。

首次读档受限时，`undefined` 表示无法读取，`null` 表示空键。独立存档恢复后仅在确认空键时允许首次补存。共享档案会补读先前缺失的旧穿搭、捏脸和时间设置，保留已读取的预设。

### 哪些值标识同一项内容

下标从 0 开始。按下标保存的集合应在末尾追加，调整顺序会让旧编号指向别的内容。按名称或字符串标识保存的项目，改名时需要在校验过滤前迁移旧值。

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

以下为玉泉的空间约定。舟山另以图书馆为原点，参阅[舟山交接](../../game/areas/zhoushan/README.md)。[西溪](../map/xixi.md)和[华家池](../map/huajiachi.md)各用独立的 WGS84 原点，投影后以米为单位，+X 向东，+Z 向南。[之江](../map/zhijiang.md)投影后旋转校园轴线，[义乌](../map/yiwu.md)使用学院图上的相对位置。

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

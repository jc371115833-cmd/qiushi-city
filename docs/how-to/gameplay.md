# 修改玩法与界面

[文档首页](../README.md) · [运行原理](../explanation/architecture.md) · [源码和数据速查](../reference/codebase.md) · [专项测试表](../reference/test-suites.md)

从玩家能看到的动作开始，记下所在校区、位置、操作、预期结果和应当保留的进度。命令在 `game/` 执行。先跑本区最小用例，改完再按[测试指南](testing.md)验证。涉及真实位置、碰撞或楼层时参照[修改地图](modify-map.md)。

## 先确定改动范围

| 玩家想做什么 | 从哪里改 | 先验证什么 |
| --- | --- | --- |
| 修改七校共用的捏脸、服装或外观 | [修改角色与菜单](#修改角色与菜单)、[场景同步](../../game/ui/session/outfit.ts)、[共享档案](../../game/gameplay/profile.ts) | 大厅和快捷键直达、切换服装与角色、旧档、跨校、停用与恢复、离线玉泉 |
| 调整机甲、羽澄或整套人物 | [工坊接入指南](workshop.md)、[模块入口](../../game/expansions/)、[机甲接线](../../game/ui/workshop/flight.ts) | 未安装时无专属请求，只下载时不接管输入，启用后可用，禁用或卸载后恢复原操作 |
| 在玉泉接委托、参加现场活动或推进校园生活 | [委托配置](../../game/areas/yuquan/src/content.ts)、[活动](../../game/areas/yuquan/src/activities/)、[模拟](../../game/areas/yuquan/src/game.ts) | 到达、接取、失败重试、首次奖励、回标题 |
| 在舟山送件、划艇或点灯 | [委托记录](../../game/areas/zhoushan/src/missionJournal.js)、[委托册](../../game/areas/zhoushan/src/missions.js)、[划艇计时](../../game/areas/zhoushan/src/kayakHud.js) | 自由计时和委托各自结算，点灯后恢复原时段 |
| 在西溪拾遗或华家池寻荷 | [手记流程](../../game/ui/notebook/adventures.js)、[西溪规则](../../game/areas/xixi/src/gameRules.js)、[华家池规则](../../game/areas/huajiachi/src/gameRules.js) | 试玩、三站推进、刷新续玩、明信片 |
| 在之江校时、拓叶、巡桥或编校刊 | [活动规则](../../game/areas/zhijiang/src/activities.ts)、[面板](../../game/areas/zhijiang/src/panels.ts)、[手记](../../game/areas/zhijiang/src/journal.ts) | 预览与接取分开，旧站号不变，退场恢复人物与镜头 |
| 在义乌用中英文集章、同行或放风筝 | [护照](../../game/areas/yiwu/src/passportBoard.js)、[双语](../../game/areas/yiwu/src/language.js)、[同行规则](../../game/areas/yiwu/src/walkRules.js)、[风筝规则](../../game/areas/yiwu/src/kiteRules.js) | 换语保留选择，练习与正式成绩分开，同行可以续走 |
| 在海宁解灯影、看湖桥映灯 | [任务板](../../game/areas/haining/src/tasks.js)、[灯影](../../game/areas/haining/src/light.js)、[灯影记录](../../game/areas/haining/src/book.js)、[演出](../../game/areas/haining/src/showcase.js) | 三站分别计分，解锁后可重播，退出恢复时段与视角 |

改七校都要用的行为时，从[共享接口](../explanation/architecture.md#七校共享界面)入手。校区自己决定任务条件和奖励。共享界面接收摘要、状态和操作回调，避免导入本区代码。用 `npm run test:area -- zhijiang` 这样的命令只测一校，其他校区替换最后的 ID。

## 修改角色与菜单

1. 先对照[启动入口](../reference/codebase.md#启动与返回)。`#studio` 是独立页面，保存后进入选校页。游戏中按 K（[原分校键位](../../game/engine/controls.ts)用 C），由[世界手册](../../game/ui/world.ts)直接打开[角色与穿搭](../../game/ui/avatar/studio.ts)弹窗。从[暂停](../../game/ui/pause.ts)进入设置或角色页，关闭后应回到暂停菜单，游戏保持暂停。
2. [编辑草稿](../../game/ui/avatar/wardrobeDraft.ts)保留昵称、脸型、造型与配色。试穿后撤销，核对服装和脸型一起恢复。在旋转展台按 Esc 先退出展台，再取消弹窗。只有确认才用 `profile.sculpt()` 提交，传入打开时的快照以检测[跨页冲突](../reference/codebase.md#共享键与冲突处理)。
3. 分别从角色卡和工坊[发起试穿](workshop.md#入口与返回)。已有编辑器时保留原草稿，取消临时试穿时回到原工坊页面。若[预览](../../game/ui/avatar/portrait.ts)正确、进校显示错误，按[进校与换装](../explanation/architecture.md#进校与换装)核对模型加载。

先跑 `node --import tsx --test tests/wardrobeDraft.test.ts tests/profile.test.ts` 与 `npm run test:browser -- entrance`。菜单返回用 `npm run test:interface` 跨校检查，延迟加载与缓存失效按[工坊验收](workshop.md#验收)复测。

## 给地点加互动

先决定玩家在什么位置、哪种状态下能互动。提示和实际触发共用同一套判定，执行时再检查一次。多个目标重叠时还要验证步行、上下车、楼层、遮挡和离开后的提示。之江的[校刊桌前判定](../../game/areas/zhijiang/src/game.ts)同时供[提示](../../game/areas/zhijiang/src/hud.ts)和[操作入口](../../game/areas/zhijiang/src/main.ts)使用，[校刊测试](../../game/areas/zhijiang/tests/gazette.test.ts)覆盖桌后遮挡、起跳、落地和骑行。

玉泉怡膳堂的奖励只在玩家端盘并坐到空位后发放。这类现场活动无需注册委托。

1. 在 [state.ts](../../game/areas/yuquan/src/state.ts) 的 `Action` 增加操作种类。在 [Game.action()](../../game/areas/yuquan/src/game.ts) 按距离、楼层和玩家状态返回提示，检查它与附近的座位、商店、载具哪个应该优先。
2. 在 `Game.interact()` 处理操作，把规则放进[对应活动目录](../../game/areas/yuquan/src/activities/)。参照 [Canteen.sit()](../../game/areas/yuquan/src/activities/dining/canteen.ts)，执行时再检查一次目标是否可用。需要切换界面时，在 `Event` 增加事件，交给 [main.ts](../../game/areas/yuquan/src/main.ts) 的 `events()` 处理。
3. 明确何时给奖励，重复互动不得重发首次奖励。活动中的道具和座位留在本局。沿 `leaveLocation()`、`rescue()`、`returnToTitle()` 检查离场后能否移动，确认传送后能立即起跳。
4. 参照[用餐测试](../../game/areas/yuquan/tests/canteen.test.ts)，覆盖隔层、被占用、正常离开、传送和复位。下面两条命令复测这个例子，其他活动按专项表替换。

```sh
node --import tsx --test areas/yuquan/tests/canteen.test.ts areas/yuquan/tests/session.test.ts
npm run test:browser -- table
```

## 新增委托

1. 先确定稳定 ID、接取条件、目标顺序、成功与失败判定。沿[本区入口](#先确定改动范围)接入，列清哪些步骤能续玩、哪些要在离开后重来。
2. 用[任务板](../../game/ui/tasks/board.ts)展示卡片、步骤和可用动作。预览、搜索、换语和关闭都应保留原任务。检查[地图目录](../../game/ui/map/directory.ts)的预览、导航、取消和快旅，特别是个人导航与任务目标的切换。
3. 按[游戏循环](../../game/engine/timing.ts)区分是否推进模拟、是否累计活跃时间、是否继续绘制。测试暂停、切后台、返回、重试、改起点和离校。旅行会中断活动时在会话中提供 `abandon` 提示，确认出发后再释放现场。
4. 将成绩写入本校进度。涉及跨校解锁、七校拼景或统计时，按[存档兼容](../reference/codebase.md#存档兼容)和[统计词典](../reference/codebase.md#可选的游玩统计)核对编号及取值范围。

### 玉泉的常规委托

1. 在 [content.ts](../../game/areas/yuquan/src/content.ts) 扩展 `JobId`，在 `JOBS` 的 **`finale` 之前**加入新常规委托。[整局浏览器测试](../../game/areas/yuquan/tools/qa/end-check.mjs) 跑到毕业巡游就进入合影验证。保留已有字符串标识，同步[履历](../../game/gameplay/journey.ts)的 `yuquanJobs` 和[玩家指南的玉泉放学路线](../player/guide.md#玉泉放学路线)中的委托总数。若发布带统计的版本，还要更新[委托名称表](../reference/codebase.md#可选的游玩统计)。
2. 分开填写接单位置 `x,z` 和开始挑战的 `starts`（`x,z,yaw`），配置载具、时限、奖励和目标。普通途经点可沿用 `morning` 的判定，送达或接人参照 `soup`、`finale` 的低速停靠。若有独立状态，参照[叉车](../../game/areas/yuquan/src/activities/delivery/loader.ts)接入 `Season`。
3. 在 [Game](../../game/areas/yuquan/src/game.ts) 中沿 `start()` → `activities()` → `advance()` → `end()` 检查进度和结算。核对 `lockedIn`、`target`、`updateRoute()` 和 `rescue()`。在 `leaveJob()` 分别处理胜利、失败、中止和换任务。复查[菜单](../../game/areas/yuquan/src/ui/panels.ts)的重试按钮及[屏幕提示](../../game/areas/yuquan/src/ui/hud.ts)。
4. 用 [Driver](../../game/areas/yuquan/tests/driver.ts) 通过操纵输入完成新路线。[整局模拟](../../game/areas/yuquan/tests/game.test.ts) 会逐项和连续跑完 `JOBS`。另测超时或失败后立即重试、主动离开、切换委托和回标题。确认首次完成增加一枚签名，重复完成只更新记录，不多给签名。

```sh
node --import tsx --test areas/yuquan/tests/game.test.ts areas/yuquan/tests/session.test.ts
npm run test:browser -- end
```

## 调整载具和第一人称

[车轮计算](../../game/engine/physics/wheels.ts)处理动力与制动，[公共单车](../../game/gameplay/roaming/bikes.js)处理车队与上下车，[漫游车流](../../game/gameplay/roaming/traffic.js)按本校配置计算行车、停靠与地面倾斜，[跟随镜头](../../game/engine/camera/chase.js)提供跟随、第一人称和航拍构图。各区提供路面、车辆与碰撞。修改共用逻辑后，分别检查之江坡道与观光车、海宁桥面、舟山车库与登艇，以及西溪、华家池、义乌路口的上下车。检查转屏、进菜单、下车后有没有残留输入。车库可见车型与解锁条件由[登记表](../../game/areas.json)声明。

跨校视角先看 [chooseView 与 preferredView](../../game/engine/camera/views.ts)。C 只切换跟随和第一人称。按 3 临时构图，再按 3 或 C 应恢复之前的偏好。用旧档 `camera: 2` 换校应回到跟随，之江的本地航拍存点仍可单独恢复。

玉泉的车内视角还要核对仪表、驾驶员和后视镜。

1. 调极速、动力、倒车、转向和抓地力时，从 [rides](../../game/areas/yuquan/src/content.ts) 跟到 [motion.ts](../../game/areas/yuquan/src/simulation/motion.ts)。改车身碰撞范围或座位时从 [vehicleSpecs](../../game/areas/yuquan/src/simulation/vehicleSpecs.ts) 入手。
2. 用 [driverView.ts](../../game/areas/yuquan/src/client/driverView.ts) 的车身局部轴和侧倾计算眼位。检查 [Cockpit](../../game/areas/yuquan/src/art/vehicles/cockpit.ts) 将内饰挂在车体和转向关节上。[后视镜](../../game/areas/yuquan/src/art/vehicles/rearView.ts)刷新时需隐藏本车。
3. 在正门骑车，从跟随视角按 C 切到第一人称（原分校键位用 V），转弯、回头、换车，再进出相机。检查手和车把方向、坡上视线、玻璃与角色几何能否恢复。回标题后重新进入，原车位应再次阻挡导航。

```sh
node --import tsx --test areas/yuquan/tests/driverView.test.ts areas/yuquan/tests/session.test.ts
npm run test:browser -- cockpit
```

## 调整教十八航拍

纸翼委托的标识是 `flight`，教十八航拍则看 `Game.aerial`。改机位和光线预设从 [shots.ts](../../game/areas/yuquan/src/activities/flight/shots.ts) 开始，保留既有机位下标。改自动航线、手动接管、避障和取景判定看 [Flight](../../game/areas/yuquan/src/activities/flight/flight.ts)，改镜头看 [flightCamera](../../game/areas/yuquan/src/client/flightCamera.ts)，导出看 [FlightStudio.after()](../../game/areas/yuquan/src/ui/media/flightStudio.ts)。

机位数量变化时，同步检查[数字键范围](../../game/areas/yuquan/src/client/input.ts)和[六格排版](../../game/areas/yuquan/src/ui/media/airPrint.ts)。从教十八起飞，切换光线，手动接管后拍照。返航时人物仍应在起点，天气恢复。再起飞应能续拍，回标题再进入则只保留已收录的机位编号。

```sh
node --import tsx --test areas/yuquan/tests/flight.test.ts
npm run test:browser -- flight
```

## 修改存档和成就

角色、天气和偏好走[共享档案](../../game/gameplay/profile.ts)，跨校成绩与印章走[履历](../../game/gameplay/journey.ts)。坐标、任务草稿及本校成绩按[各校区原有键](../reference/codebase.md#各校区原有键)读取。给新记录补默认值、校验和迁移，先将旧标识转换为新标识，再过滤无效值。扩充衣柜时在[外观表](../../game/engine/avatar/wardrobe.js)追加稳定 ID，保留旧下标映射，核对头像、完整模型、轻量骨架和离线页。

用旧档覆盖缺字段、重复领奖、跨标签页换装、关掉旧页和存储写入失败。重读时核对其他活动未丢失，保存失败后旅行应留在原地，恢复存储后可重试。七校拼景的进度由[有效记录](../../game/gameplay/postcards.ts)推导，拼图旋转单独保存。

### 玉泉进度与成就

1. 对照[存档兼容](../reference/codebase.md#存档兼容)判断旧值按下标还是名称识别。在 [save.ts](../../game/areas/yuquan/src/save.ts) 同步修改类型、默认值和恢复逻辑。进度对应 `Journal`、`fresh()`、`journal()`，设置对应 `Options`、`defaults()`、`settings()`。
2. 新成就在 [progress.ts](../../game/areas/yuquan/src/progress.ts) 集中定义名称、说明、目标和计数函数。更新进度后调用 `Game.save()` 触发奖励检查，避免在界面里重复加分。移动中的里程和速度也会触发成就检查。
3. 在[存档测试](../../game/areas/yuquan/tests/save.test.ts)构造缺字段、非法值和旧编号，验证读取、保存、重读后其他字段不变。在[成就测试](../../game/areas/yuquan/tests/progress.test.ts)检查扩充收藏后旧奖仍在、达标不会再领奖。

```sh
node --import tsx --test areas/yuquan/tests/save.test.ts areas/yuquan/tests/progress.test.ts
npm run test:browser -- storage weather
```

## 改界面、按键和触控

1. 从[动作表](../../game/engine/controls.ts)和[按键解析](../../game/platform/gameKeys.ts)找语义动作，检查统一和原分校两套键位。快捷栏使用 [`data-hud-action`](../../game/ui/hud/toolbar.ts)，按[本区接线](../reference/codebase.md#源码入口)分发。普通按钮、长按与任务内按键分别测试。搜索框输入、中文输入法和已聚焦的按钮应优先收到操作。
2. 手势先查[摇杆与长按](../../game/engine/controls/pointer.ts)和[地图手势](../../game/ui/map/gesture.ts)。按所在场景容器和安全区布局。手动命中检测用 [`viewport.point()` 与 `viewport.box()`](../../game/platform/viewport.ts)统一换算指针与边界。测试原生横屏、竖持自动旋转和主动竖屏。移动时开菜单、取消触点或转屏，回来后应停下。双指缩放结束不应误选地点。
3. 改[地图](../../game/ui/map/)时用 `npm run test:routes` 核对可达性，再用 `npm run test:interface` 实际选点。改[取景框](../../game/ui/photo/view.ts)时用 `node tests/photo.mjs` 验证变焦、重拍、下载与退出。另查之江复拍、玉泉教十八航拍和海宁五景取景台。
4. 玉泉的普通面板用 `data-act` 交给 `act()`，持续按键由 [Input](../../game/areas/yuquan/src/client/input.ts) 处理。查[模板](../../game/areas/yuquan/src/ui/templates.ts)、[菜单](../../game/areas/yuquan/src/ui/panels.ts)、[样式](../../game/areas/yuquan/src/ui/styles/)和[成绩图](../../game/areas/yuquan/src/ui/media/)。新增素材同步[来源与许可](../reference/assets.md)。

```sh
node --import tsx --test tests/viewport.test.ts tests/mapGesture.test.ts tests/mapAtlas.test.ts tests/hud.test.js tests/ride.test.js
npm run test:interface
node tests/campus-controls.mjs
npm run test:browser -- touch landscape finder court
```

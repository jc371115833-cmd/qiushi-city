# 修改玩法与界面

[文档首页](../README.md) · [运行原理](../explanation/architecture.md) · [源码和数据速查](../reference/codebase.md) · [专项测试表](../reference/test-suites.md)

以下命令在 `game/` 执行。先选与改动相关的小节，复现一次，再改代码和测试。专项验证后按[测试指南](testing.md)运行 `npm run verify`。涉及真实位置或楼层时，另按[修改地图](modify-map.md)处理。

## 先确定改动范围

- 调整活动计时前先看[游戏循环](../../game/engine/timing.ts)。分别决定活动中是否推进世界、是否记录活跃时长、是否要继续绘制。切后台、回到页面和从往返缓存恢复后都要检查输入与剩余时间。
- 改默认按键或旧键位时同步[按键表](../../game/engine/controls.ts)与[触控映射](../../game/engine/controls/roaming.ts)。检查玉泉键盘、分校原生对话框、小游戏专用按键以及移动端的同时移动和互动。
- 新增服装时给[衣柜](../../game/engine/avatar/wardrobe.js)追加稳定 ID，验证解锁条件、头像与驾驶舱挂点。测试完整 GLB、轻量骨架和离线页，保留旧数字下标映射。
- 改跨校接力或成就时检查[履历](../../game/gameplay/journey.ts)，用模拟旧档验证重玩和多页合并。记录本区最佳成绩的回调须能在旅行前重试。各区积分单位不同，分别显示。
- 改[任务板](../../game/ui/tasks/board.ts)时区分选中卡片与真正接取。只预览步骤、搜索或切换语言时，任务进度和统计应保持不变。
- 改[地图](../../game/ui/map/)时分别验证预览、导航、取消和快旅。跟随任务中途再选私人路线，确认两种目标可以区分。用 `npm run test:routes` 检查路径，再用 `npm run test:interface` 实际选点。
- 改[取景框](../../game/ui/photo/view.ts)后用 `node tests/photo.mjs` 验证变焦、重拍、下载与恢复。另检查玉泉春樱、航拍和之江古建复拍、放映剧照的专用操作。
- 只改一个校区的任务时，保留本校的结算和临时状态。以下用玉泉举例。

## 给地点加互动

以怡膳堂为例，玩家可以在窗口端盘，坐到空位才获得印章。这样的现场活动无需注册委托。

1. 在 [state.ts](../../game/areas/yuquan/src/state.ts) 的 `Action` 增加操作种类。在 [Game.action()](../../game/areas/yuquan/src/game.ts) 按距离、楼层和玩家状态返回提示，检查它与附近的座位、商店、载具哪个应该优先。
2. 在 `Game.interact()` 处理操作，把规则放进[对应活动目录](../../game/areas/yuquan/src/activities/)。参照 [Canteen.sit()](../../game/areas/yuquan/src/activities/dining/canteen.ts)，执行时再检查一次目标是否可用。需要切换界面时，在 `Event` 增加事件，交给 [main.ts](../../game/areas/yuquan/src/main.ts) 的 `events()` 处理。
3. 明确何时给奖励，重复互动不得重发首次奖励。活动中的道具和座位留在本局。沿 `leaveLocation()`、`rescue()`、`returnToTitle()` 检查离场后能否移动，确认传送后能立即起跳。
4. 参照[用餐测试](../../game/areas/yuquan/tests/canteen.test.ts)，覆盖隔层、被占用、正常离开、传送和复位。下面两条命令复测这个例子，其他活动按专项表替换。

```sh
npx tsx --test areas/yuquan/tests/canteen.test.ts areas/yuquan/tests/session.test.ts
npm run test:browser -- table
```

## 新增委托

1. 在 [content.ts](../../game/areas/yuquan/src/content.ts) 扩展 `JobId`，在 `JOBS` 的 **`finale` 之前**加入新常规委托。[整局浏览器测试](../../game/areas/yuquan/tools/qa/end-check.mjs) 跑到毕业巡游就进入合影验证。保留已有字符串标识，同步[首页](../../README.md)的委托总数。若发布带统计的版本，还要更新[委托名称表](../reference/codebase.md#可选的游玩统计)。
2. 分开填写接单位置 `x,z` 和开始挑战的 `starts`（`x,z,yaw`），配置载具、时限、奖励和目标。普通途经点可沿用 `morning` 的判定，送达或接人参照 `soup`、`finale` 的低速停靠。若有独立状态，参照[叉车](../../game/areas/yuquan/src/activities/delivery/loader.ts)接入 `Season`。
3. 在 [Game](../../game/areas/yuquan/src/game.ts) 中沿 `start()` → `activities()` → `advance()` → `end()` 检查进度和结算。核对 `lockedIn`、`target`、`updateRoute()` 和 `rescue()`。在 `leaveJob()` 分别处理胜利、失败、中止和换任务。复查[菜单](../../game/areas/yuquan/src/ui/panels.ts)的重试按钮及[屏幕提示](../../game/areas/yuquan/src/ui/hud.ts)。
4. 用 [Driver](../../game/areas/yuquan/tests/driver.ts) 通过操纵输入完成新路线。[整局模拟](../../game/areas/yuquan/tests/game.test.ts) 会逐项和连续跑完 `JOBS`。另测超时或失败后立即重试、主动离开、切换委托和回标题。确认首次完成增加一枚签名，重复完成只更新记录，不多给签名。

```sh
npx tsx --test areas/yuquan/tests/game.test.ts areas/yuquan/tests/session.test.ts
npm run test:browser -- end
```

## 调整载具和第一人称

1. 调极速、动力、倒车、转向和抓地力时，从 [rides](../../game/areas/yuquan/src/content.ts) 跟到 [motion.ts](../../game/areas/yuquan/src/simulation/motion.ts)。改车身碰撞范围或座位时从 [vehicleSpecs](../../game/areas/yuquan/src/simulation/vehicleSpecs.ts) 入手。
2. 用 [driverView.ts](../../game/areas/yuquan/src/client/driverView.ts) 的车身局部轴和侧倾计算眼位。检查 [Cockpit](../../game/areas/yuquan/src/art/vehicles/cockpit.ts) 将内饰挂在车体和转向关节上。[后视镜](../../game/areas/yuquan/src/art/vehicles/rearView.ts)刷新时需隐藏本车。
3. 在正门骑车，按 C 切到第一人称，转弯、回头、换车，再进出相机。检查手和车把方向、坡上视线、玻璃与角色几何能否恢复。回标题后重新进入，原车位应再次阻挡导航。

```sh
npx tsx --test areas/yuquan/tests/driverView.test.ts areas/yuquan/tests/session.test.ts
npm run test:browser -- cockpit
```

## 调整教十八航拍

纸翼委托的标识是 `flight`，教十八航拍则看 `Game.aerial`。改机位和光线预设从 [shots.ts](../../game/areas/yuquan/src/activities/flight/shots.ts) 开始，保留既有机位下标。改自动航线、手动接管、避障和取景判定看 [Flight](../../game/areas/yuquan/src/activities/flight/flight.ts)，改镜头看 [flightCamera](../../game/areas/yuquan/src/client/flightCamera.ts)，导出看 [FlightStudio.after()](../../game/areas/yuquan/src/ui/media/flightStudio.ts)。

机位数量变化时，同步检查[数字键范围](../../game/areas/yuquan/src/client/input.ts)和[六格排版](../../game/areas/yuquan/src/ui/media/airPrint.ts)。从教十八起飞，切换光线，手动接管后拍照。返航时人物仍应在起点，天气恢复。再起飞应能续拍，回标题再进入则只保留已收录的机位编号。

```sh
npx tsx --test areas/yuquan/tests/flight.test.ts
npm run test:browser -- flight
```

## 修改存档和成就

1. 对照[存档兼容](../reference/codebase.md#存档兼容)判断旧值按下标还是名称识别。在 [save.ts](../../game/areas/yuquan/src/save.ts) 同步修改类型、默认值和恢复逻辑。进度对应 `Journal`、`fresh()`、`journal()`，设置对应 `Options`、`defaults()`、`settings()`。重排或改名时先把旧值转为新标识，再过滤无效值。
2. 新成就在 [progress.ts](../../game/areas/yuquan/src/progress.ts) 集中定义名称、说明、目标和计数函数。更新进度后调用 `Game.save()` 触发奖励检查，避免在界面里重复加分。移动中的里程和速度也会触发成就检查。
3. 在[存档测试](../../game/areas/yuquan/tests/save.test.ts)构造缺字段、非法值和旧编号，验证读取、保存、重读后其他字段不变。在[成就测试](../../game/areas/yuquan/tests/progress.test.ts)检查扩充收藏后旧奖仍在、达标不会再领奖。
4. 用两个标签页打开同一地址。一页取得新进度后关掉旧页，刷新确认新进度仍在。若改设置，再检查天气和音量等选项能单独恢复。

```sh
npx tsx --test areas/yuquan/tests/save.test.ts areas/yuquan/tests/progress.test.ts
npm run test:browser -- storage weather
```

## 改界面、按键和触控

1. 载入页、页签和分享摘要改 [index.html](../../game/areas/yuquan/index.html)。游戏内从[模板](../../game/areas/yuquan/src/ui/templates.ts)或[菜单](../../game/areas/yuquan/src/ui/panels.ts)找到元素，再改[样式](../../game/areas/yuquan/src/ui/styles/)。成绩图在 [ui/media/](../../game/areas/yuquan/src/ui/media/)。新增素材同步[资源与署名](../reference/assets.md)。
2. 单次点击用 `data-act` 对接 `act()`。持续按住的按钮要检查 [Input](../../game/areas/yuquan/src/client/input.ts) 中的 `data-key` 监听范围与释放逻辑。打开面板或切换模式时清除持续输入，保留搜索框中文输入和按钮的键盘操作。
3. 按 `#viewport` 的 `@container`、`cqw`、`cqh` 和安全区变量布局。手动命中检测时用 [viewport.point(event)](../../game/platform/viewport.ts) 和 `viewport.box(element)` 对齐指针与控件。
4. 分别用键鼠、原生横屏、竖持自动旋转和主动竖屏操作。按住移动时切换面板，返回后应停下。投篮时取消触点应撤销蓄力，地图双指缩放结束后不应误选地点。

```sh
npx tsx --test tests/viewport.test.ts tests/mapGesture.test.ts
npm run test:browser -- touch landscape finder court
```

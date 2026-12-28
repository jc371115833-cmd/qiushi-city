# 开发指南

[交接入口](index.md) · [测试指南](testing.md) · [地图校核](../game/地图校核.md)

本文的代码路径从 `game/` 开始。先在该目录运行 `npm ci` 和 `npm run dev`。模拟层可以在 Node 下运行，浏览器负责接收输入、显示游戏和存盘。

## 一帧如何运行

1. [index.html](../game/index.html) 提供载入页和 WebGL 画布。[main.ts](../game/src/main.ts) 挂载 [HTML 模板](../game/src/ui/templates.ts)，读画质，调用 [createCity](../game/src/art/city.ts) 创建场景、地形和 `Campus`，再以同一世界创建 [Game](../game/src/game.ts)。
2. [Input](../game/src/client/input.ts) 汇总键鼠、手柄式触屏摇杆和按钮。按键与持续控制分开处理。`act` 派发离散指令，`sample()` 为每个物理步生成 [Controls](../game/src/state.ts)。相机状态来自 [CameraRig](../game/src/client/camera.ts)。
3. `main.ts` 的 `render` 消耗累积时间，以 1/60 秒步长调用 `Game.tick`。帧间隔最多计入 0.1 秒。玩法、计时、人物与车辆碰撞归模拟层。面板、相机、演出、合影有自己的更新分支，离开页面时暂停或静音。
4. 游戏发送 [Event](../game/src/state.ts)。`main.ts` 的 `events()` 消费消息，处理镜头、弹窗、声音、存档、庆祝和结算。进入面板或模式切换时清除持续输入，防止松手后继续跑。`Game.returnToTitle()` 退出挑战，恢复停放车辆，再重建导航索引。
5. 场景根据时间、天气、位置和画质刷新。最后绘制角色、特效、HUD 和反射，调用 `city.draw`。下载照片要在绘制后、浏览器丢弃帧缓冲前读取画布。

## 按职责找文件

| 目录或文件 | 负责什么 |
| --- | --- |
| [state.ts](../game/src/state.ts)、[content.ts](../game/src/content.ts)、[save.ts](../game/src/save.ts)、[progress.ts](../game/src/progress.ts) | 状态与事件、委托和解锁、存档及成就。纯数值工具见 [math.ts](../game/src/math.ts)、[format.ts](../game/src/format.ts) |
| [world/](../game/src/world/) | 可复用的楼层、边界、路段、门洞和设施布局。`campus.ts` 注册碰撞，`places.ts` 维护导航点与取景位，[shelter.ts](../game/src/world/shelter.ts) 共享室内判定，[access.ts](../game/src/world/access.ts) 配置取车提示和复位出口 |
| [simulation/](../game/src/simulation/) | `motion.ts` 处理步行、车和滑翔，`vehicleSpecs.ts` 定义车辆物理参数，`crowd.ts` 管人车，`pursuit.ts` 管追逐，`playground.ts` 管球与道具 |
| [activities/](../game/src/activities/) | `sports` 运动、`delivery` 快递与叉车、`dining` 食堂、`study` 借书与答辩、`remote` 遥控车、`concert` 演出、`flight` 教十八航拍 |
| [navigation/](../game/src/navigation/) | `directory.ts` 搜索，`navigation.ts` 路径与障碍，`directions.ts` 转向，`roomRoute.ts` 室内，`trailMap.ts` 山路换乘 |
| [art/](../game/src/art/) | `city.ts` 组装，`architecture.ts` 挂建筑，`ground.ts` 铺地，`actors.ts` 管动态人物与车。`core/` 放网格、材质、光照、天空等共用部件，其他子目录按场景分组 |
| [client/](../game/src/client/) | 输入、摄像机、驾驶视角、渲染节奏与音频。天气和画质选项见 [environment.ts](../game/src/environment.ts) |
| [ui/](../game/src/ui/) | `hud.ts`、`panels.ts`、`map/`、`games/`、`media/` 和 `styles/` 分别处理提示、菜单、地图、活动、相机与成绩卡、样式 |
| [distribution.ts](../game/src/distribution.ts) | [网页构建](../game/tools/build.mjs)和[手册下载](../game/src/ui/handbook.ts)共用的署名、地图数据序列化。保持独立于 Node 和 DOM |
| [tests/](../game/tests/)、[tools/](../game/tools/) | 模拟测试和测试页面。`tools/qa/` 是浏览器专项，`tools/views/` 是复拍机位，`tools/map/` 是数据生成脚本 |

空间尺寸和判定放在 `world/`，模型和室内图从那里读同一个参数。模拟层避免依赖 Three.js、DOM 和界面代码。活动需要游戏对象时用 `import type` 描述依赖，例如 [Seminar](../game/src/activities/study/seminar.ts)。调试可在开发地址后加 `?inspect`，查看 `window.client.g`、`window.client.rig`、`window.client.city` 和 `window.client.frameRate()`。

## 手机横屏与触控

[GameDisplay](../game/src/client/viewport.ts) 在触屏设备点击开始时请求[全屏](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen)和[横屏锁定](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock)。是否旋转由实际窗口宽高决定。若窗口仍是竖向，`#viewport` 顺时针转 90°。浏览器转成横向后即撤掉这层变换。回标题释放游戏请求的方向锁和自动全屏。竖屏入口只影响当前一局。

- 画布、相机和界面读 `viewport.width` 和 `viewport.height`。新增界面按 `#viewport` 的 `@container`、`cqw`、`cqh` 及安全区变量布局。
- 用 `viewport.point(event)` 和 `viewport.box(element)` 把指针和控件边界转成同一套坐标。不要对浏览器的点击事件或导出的照片再做旋转。
- 联调时跑 `npm run test:browser -- touch landscape`，同时测横屏进入、锁定失败、切换方向与主动竖屏。

## 地图、坡度与楼层

场景使用米和弧度。正大门附近为原点，面朝图书馆为 `-Z`，右侧 `+X`，向上 `+Y`。`yaw = 0` 朝 `-Z`，`π/2` 朝 `+X`。校园局部坐标相对地理方向有 20.1° 旋转。使用 [bake_map.py](../game/tools/map/bake_map.py) 中的投影。

| 高度 | 约定 |
| --- | --- |
| 建筑基面 | [padY(x,z)](../game/src/world/grades.ts) 从拟合后的网格插值。`abovePad(p)` 返回脚底相对基面的高度 |
| 室外地面 | [groundY(x,z)](../game/src/world/relief.ts) 还考虑台阶、池岸、折桥和山路。池边可低于相邻建筑基面 |
| 楼层和遮挡 | [Campus](../game/src/world/campus.ts) 的 `roof`、`ceiling` 接收世界高度。`solid` 的顶、底相对 `padY`，`post` 高度从 `groundY` 起算。`hit` 显式传入的 Y 是世界高度 |
| 模型贴地 | [placeOnGrades](../game/src/art/core/grading.ts) 处理普通静态模型。已按绝对高度放置的根节点标记 `userData.surveyed = true`，实例化网格在生成时处理高度 |

**修一座建筑**。先读[对应分册](../game/地图校核.md)。在 `world/` 定义平面和高度，替换通用整楼时同步让出门洞与可走空间。在 `art/` 实现模型，并核对 `Campus`、[脚下支撑](../game/src/simulation/motion.ts)、[遮雨](../game/src/world/shelter.ts)、[室内地图](../game/src/ui/map/indoorMap.ts)、相机和复位。多层建筑需要携带脚底高度，不能只用平面坐标判断玩家在哪一层。

**修一个地标**。[PLACES](../game/src/world/places.ts) 是可站立的到达点，`PINS` 为地图图钉，`PHOTOS` 含独立镜头。更改后核对别名、导航、实际走近与传送落点。地点 8 是田径场，12 是二食堂，57 是四食堂，59 是怡膳堂，60 是民族餐厅，63 是乒乓球房，148 是校庆装置。编号以源码为准。

**玉泉分馆外观**。`world/buildings/libraryCrown`、`libraryGarden` 和 `libraryPools` 分管屋顶高度、花境和两池。对应模型在 `art/library`。双泉由 `poolShow` 统一定时和判断座位，控制声音与 `doubleFountain`，不写存档。位置变化要同步核对地点 29、30 和影集 9、10。

**碧玉池**。地点 28、影集 7。[池体尺寸与碰撞](../game/src/world/scenery/jadePond.ts)同时提供喷口速度、落点和浅水判定。石雕、绿化、水珠与水面分别由 `art/landscape/jadeStone`、`jadeGarden`、`jadeWater` 和 `jadeOptics` 生成。改动水线后同时复核镜像高度、浅水落地、关水过渡和纸翼。许愿倒计时只在当前游戏中保留。

## 会话与输入的边界

- `Game.leaveJob` 清理委托。中止和失败要恢复可操作状态，成功时允许继续滑翔。换任务和回标题由接收方安排出生点。`leaveLocation` 处理位置相关的活动，`travel` 清掉跳跃、道具和救援冷却。增添临时状态时同时检查[会话回归](../game/tests/session.test.ts)。
- [Input](../game/src/client/input.ts) 分别记录键盘和各个触点。最后一个输入源正常松开才结算投掷。系统取消触点或丢失捕获要撤销蓄力。地图点选和双指缩放由 [MapGesture](../game/src/ui/map/gesture.ts) 单独判定，开关面板清除旧触点。
- [crowd.ts](../game/src/simulation/crowd.ts) 的步行路线与玩家导航分开。修改路障、绿化、闸机和行人折点后，同时跑 [survey.test.ts](../game/tests/survey.test.ts) 和 `npm run test:routes`。

## 常见改动

- **加入委托**。先在 `content.ts` 定义 `JobId` 和 `JOBS`，在 `activities/` 写目标、计时、失误与得分。接入 `Game.start`、更新、失败、重试、`abort`、`end` 和奖励，核对地图、触屏、成绩和存档。给 [Driver](../game/tests/driver.ts) 加一条能完成该委托的路线，再跑 `npm run test:browser -- end`。加入普通活动无需占用委托 ID。
- **调整航拍**。地面人物保留在教十八，飞行期间暂停常规模拟。[Flight](../game/src/activities/flight/flight.ts) 计算航线、避障、光线和取景，[flightCamera](../game/src/client/flightCamera.ts) 摆放镜头，[FlightStudio](../game/src/ui/media/flightStudio.ts) 在渲染后取图。`journal.aerial` 只存机位编号，按原顺序追加。六格小图留在内存，回标题清空。
- **调整驾驶**。驾驶座眼位和车身共用 [driverView.ts](../game/src/client/driverView.ts) 的局部轴与侧倾，车头为 +Z，左手为 +X。[cockpit.ts](../game/src/art/vehicles/cockpit.ts) 在实际车体和转向关节挂载内饰。换车、回头或进相机时卸载配件并恢复玻璃与角色几何。后视镜刷新时隐藏本车。
- **改存档**。进度键 `yuquan.v1.journal`，设置键 `yuquan.v1.options`。`fresh` 和 `defaults` 提供默认值，`restore` 按字段恢复，再由活动校验自己的成绩与回放。`openJournal()` 持有本页最近成功读取或写入的原文，每次自动保存和关闭前先比对本地存档。发现其他页改写就返回 `changed`，写入失败返回 `blocked`，设置另走 `persistOptions`。新字段同步加默认值、恢复逻辑和[回归测试](../game/tests/save.test.ts)。地点、取景、纪念章、猫、服装、故事和菜谱按下标保存，新增尽量追加，改顺序要有显式迁移。委托使用稳定字符串 ID。怡膳堂的 `canteen` 按窗口名去重保存，两个怡家馆共用一枚章。改名时迁移旧印章。二食堂 `latte` 按[图案顺序](../game/src/activities/dining/latte.ts)记录三个 0 到 100 的整数最高分，端走咖啡才结算，草稿和导出图不写入进度。局内位置和进行中的委托不会作为完整现场恢复。1.0.0 中无实际用途的 `units` 标志读取时会被忽略。
- **改成就**　在 [progress.ts](../game/src/progress.ts) 把名称、说明、目标和计数函数写在一起。旧档用名称标记已获奖项，改名要迁移。`Game.save()` 在发送存档事件前检查并结算奖励，行程和时速另在移动中检查。`main.ts` 在同一批事件结束时写一次。空闲标题页不写默认设置或空进度。重跑[成就测试](../game/tests/progress.test.ts)和 `npm run test:browser -- storage weather`。
- **改视觉与文案**。从 `ui/templates.ts`、`ui/panels.ts`、`ui/styles/` 追到对应元素。浏览器页签、分享摘要和载入态在 [index.html](../game/index.html)，成绩图在 [ui/media/](../game/src/ui/media/)。新资源记入[素材记录](assets.md)。

## 重算地形时的 Python 环境

常规开发直接读取 [data/](../game/src/data/) 中的成品。离线重算 `levels.json` 时，在独立 Python 3.12 环境和单独的工作分支里，从 `game/` 执行以下命令。脚本会写回入库数据。

```sh
python -m pip install numpy==2.3.5 scipy==1.17.1 shapely==2.2.0
python tools/map/bake_grades.py
npm run test:browser -- grade
npm run test:routes
```

[bake_grades.py](../game/tools/map/bake_grades.py) 用 `yuquan.json` 和 `relief.json` 拟合校内地基。仅当确实要更新源数据时，按顺序检查 [bake_map.py](../game/tools/map/bake_map.py) 和 [bake_relief.py](../game/tools/map/bake_relief.py)。它们可能联网并使用本机 `reference/` 缓存。保留输入来源、日期和前后差异，核对建筑 ID、校界及地形接缝，再重做坡度与导航测试。

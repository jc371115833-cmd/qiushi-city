# 测试与排障

[项目文档](../README.md) · [开发指南](../reference/codebase.md) · [打包与回退](deploy.md)

除特别标注外，命令均在 `game/` 下执行。按 [.nvmrc](../../.nvmrc) 使用 Node.js 24，首次拉取或锁文件改变后运行 `npm ci`。Windows PowerShell 可用 `npm.cmd` 和 `npx.cmd`。

## 每次改代码

先用[症状索引](../README.md#从症状找到代码)选择专项，改前复现、改后复测。再运行 `npm run verify` 完成下列检查。它不启动浏览器。

| 检查 | 覆盖范围 |
| --- | --- |
| `npm run check:project` | 核对版本与许可、各校旅行落点与[玩家选站表](../player/guide.md#选站和出发)的名称和顺序、入口、文档路径与标题锚点、示例脚本、机位名与浏览器组、测试工具的导入、重复导入、运行时循环依赖、跨校区引用和未连接的源码或资源 |
| `npm run test:tools` | 测试提交说明校验和 AI 指南里的提交范例、文档链接、浏览器组和用例筛选、打包目录与成品校验清单 |
| `npm run test:analytics` | 独立验证可选统计服务的事件校验、去重与报表，见[统计与隐私](#统计与隐私) |
| `npm run build` | 先用 `npm run check` 检查公开区域、平台、测试、TS 工具和 Vite 配置，再生成 `dist/`、署名、地图数据库与逐文件清单 |
| `npm test` | 依次运行公共 `tests/`、`expansions/` 和各公开校区 `tests/` 下的 `.test.ts` 与 `.test.js`。校区内的测试可以模拟玩法、地图和存档，无需绘制场景 |
| `npm run test:routes` | 依次执行已登记校区的 `route-audit.ts`，按当地路网检查步行、载具或楼门接驳。具体范围见[地图和建模](#地图和建模) |

失败时按第一条错误和执行目录单独重跑。通过后重新运行 `npm run verify`，确认后续步骤也实际执行。

## 多校区变更

改公共层时先按下表复现。`node --import tsx --test` 可带一个或多个测试文件。浏览器实测准备见[下节](#浏览器实测)。

| 范围 | 最小复测 |
| --- | --- |
| 站点、旅程、成就、七校拼景与标题换校 | `node --import tsx --test tests/campuses.test.ts tests/campus-session.test.ts tests/journey.test.ts tests/postcards.test.ts`。检查站名与落点、任务解锁、旧档、写入失败后重试和取消出发 |
| 跨页换装、捏脸和存档冲突 | `node --import tsx --test tests/profile.test.ts tests/identity.test.ts tests/wardrobeDraft.test.ts tests/storage.test.ts`。检查旧外观迁移、撤销重做、过期草稿和存储禁用。用 `npm run test:browser -- entrance` 验收[大厅](../../game/tests/campus-entrance.mjs)和 [K 直达编辑器](../../game/tests/avatar-studio.mjs)。运行成品工坊专项另测仅下载、取消、试穿和模型切换时的逐帧显示。检查进校第一帧、慢网切换、禁用后恢复和头像反复试穿时，加跑 `node --import tsx --test tests/characterAsset.test.ts tests/naturalPortrait.test.ts tests/portraitFallback.test.ts areas/yuquan/tests/portrait.test.ts` |
| 页面隐藏、恢复和 WebGL 异常 | `node --import tsx --test tests/gameLoop.test.ts`。检查帧调度、输入释放和计时。另在浏览器切到后台再返回，检查镜头与移动 |
| 人物与动作 | `node --import tsx --test tests/interaction.test.ts tests/avatar.test.ts tests/personal.test.ts`。检查换脸、目标移开、隔墙、实际命中、脚踏相位与下车复位。游戏中用键盘和触屏各试一次招呼、挥拳、飞踢 |
| 骑乘与视角 | `node --import tsx --test tests/avatar.test.ts tests/arrival.test.ts tests/ride.test.js areas/yuquan/tests/driverView.test.ts areas/zhijiang/tests/explore.test.ts`。键盘和触屏各试转弯与切视角。手握把、脚贴踏板、地平线不偏转，松脚后车轮继续转、曲柄停转，刹车和倒退不倒踩，下车后恢复待机与步行 |
| 步行与纸飞机接力 | `node --import tsx --test tests/interaction.test.ts tests/footKit.test.js` 检查时机、遮挡、离场与飞行轨迹。`node tests/paper-rally.mjs` 实测七校回传、加速包、手机横竖屏与义乌英文，可在末尾加校区 ID 单独运行。改按键也要跑 `node tests/campus-controls.mjs` |
| 移动、载具与追逐 | `node --import tsx --test tests/physics.test.ts tests/ride.test.js tests/pursuit.test.ts`。再用 `npm run test:browser -- cycle pursuit zhoushan:tour` 检查骑行、刹车、追逐和下车。改任务豁免或拦停时补测 [玉泉](../../game/areas/yuquan/tests/pursuit.test.ts)、[之江](../../game/areas/zhijiang/tests/patrol.test.ts)和[海宁](../../game/areas/haining/tests/walk.test.js) |
| 近树与远景 | `node --import tsx --test areas/yuquan/tests/streetTrees.test.ts areas/zhijiang/tests/woods.test.ts areas/zhoushan/tests/landscapeMovement.test.js areas/zhoushan/tests/foliage.test.js`。核对碰撞位置、古树避让、倒伏、变焦和远景切换 |
| 建筑与拍照 | `node --import tsx --test areas/zhoushan/tests/facades.test.js` 核对远处窗棂。再跑 `node tests/photo.mjs zhoushan xixi huajiachi yiwu haining`，检查变焦、导出与返回 |
| 起点镜头、昼夜与天气 | `node --import tsx --test tests/arrival.test.ts tests/daylight.test.js tests/weather.test.js tests/graphics.test.ts`。再用 `npm run test:browser -- light weather zhijiang:cinema` 检查能见度、光照与放映结束后的恢复 |
| 导览、手势与导航 | `node --import tsx --test tests/mapAtlas.test.ts tests/mapGesture.test.ts tests/mapProjection.test.ts tests/navigation.test.ts`。核对预览、快旅、触点取消与目标优先级 |

改入口、平台或构建时另跑 `npm run test:expansion`。[演练脚本](../../game/tools/test-expansion.mjs)在临时副本内检查名单外预览、独立测试、登记、打包与撤回，加入前和撤回后的成品须逐字节一致。`npm run test:expansion -- --browser` 还会检查实际切换与取消。接入步骤见[新增校区](add-area.md)。

## 浏览器实测

改工坊时从 `node tests/workshop.mjs --lobby` 开始，检查取消、重试、合集和设置。去掉 `--lobby` 可覆盖义乌英文界面和旋转视口。要验证正式资源、缓存或旧人物存档，请用[成品验收](#交付包与七校旅行)。

改凌霄机甲、人物装配或飞行输入时，在 `game/` 运行 `node tests/lingxiao.mjs`，逐校从校门穿甲、起飞、蓄力发射胸炮、空中卸甲、回穿拉起和落地。触屏专项可用 `node tests/lingxiao.mjs --touch yuquan zhoushan zhijiang haining`，省略校区参数覆盖七校。

[测试入口](../../game/tools/browser-tests.mjs) 按顺序启动独立的 Vite 和 Playwright 会话，无需预开服务或固定端口。优先使用 Playwright 对应的 Chromium，Windows 可以回退到本机 Edge。没有可用浏览器时执行 `npx playwright install chromium`。各专项按需在 `artifacts/` 留图。有些下载仅在临时目录校验。之江和海宁的常规截图需先设置 `QIUSHI_SCENERY=1`。

```sh
npm run test:browser
npm run test:browser -- --list
npm run test:browser -- clock meal end
npm run test:browser -- --all
```

默认跑玉泉 `smoke`、`touch`、`landscape`、`end` 和其他已登记的 `smoke` 组。`--list` 只列名称，短名指玉泉。`--all` 覆盖[专项表](../reference/test-suites.md)中的全部校区组。每组单独输出 PASS 或 FAIL，任一组失败则整轮返回非零。避免并行争用显卡，重跑时保留首轮结果。

### 共用界面与单校玩法

- `npm run test:interface` 在[七校界面](../../game/tests/interface.mjs)模拟竖持手机横屏游玩，检查起点、快捷栏、地图搜索、任务预览、导航、指南、旅行与暂停。可用 `npm run test:interface -- zhijiang yiwu` 只测指定校区。
- 七校界面专项在骑行中同时按住摇杆与刹车，再切回横屏，确认旧触点失效且新触点可用。玉泉骑行、横屏或触控改动另跑 `npm run test:browser -- cycle landscape touch`。
- `node tests/photo.mjs` 逐校验收[取景与下载](../../game/tests/photo.mjs)，包括键盘、触控、变焦、隐藏人物、重拍、JPG 与 PNG 及退出恢复。`node tests/photo.mjs yiwu` 只测义乌。
- 这两个入口独立于 `test:browser -- --all`。单校逻辑用 `npm run test:area -- zhijiang`，把末尾换成表中校区 ID。只查一个文件可用 `node --import tsx --test areas/yuquan/tests/session.test.ts`。

| 校区 | 选择合适的实测组 | 重点观察 |
| --- | --- | --- |
| [玉泉](../../game/areas/yuquan/README.md) `yuquan` | `npm run test:browser -- entrance hud meal cockpit end` | 大厅与捏脸、手机接力和长板提示、怡膳堂窗口与座位、驾驶舱、委托终章 |
| [舟山](../../game/areas/zhoushan/README.md) `zhoushan` | `npm run test:browser -- zhoushan:smoke zhoushan:tour` | 码头、车库、试驾、登艇与镜头。另按[登塔路线](../map/zhoushan.md)核对步道与点灯 |
| [西溪](../../game/areas/xixi/README.md#最短复测) `xixi`、[华家池](../../game/areas/huajiachi/README.md#最短复测) `huajiachi` | `npm run test:browser -- xixi:adventure huajiachi:adventure` | 各自三站手记、刷新读档、小游戏与明信片下载 |
| [之江](../../game/areas/zhijiang/README.md#最短复测) `zhijiang` | `npm run test:browser -- zhijiang:smoke zhijiang:adventure zhijiang:photos zhijiang:cinema zhijiang:prints zhijiang:grove zhijiang:voyage zhijiang:gazette` | 起点与键位、校时、复拍、放映计时、压印、转屏中断叶拓、模型艇过桥和航迹、校刊撤稿与上架。用 `QIUSHI_SCENERY=1` 保存机位截图 |
| [义乌](../../game/areas/yiwu/README.md) `yiwu` | `npm run test:browser -- yiwu:adventure yiwu:kites yiwu:walks` | 双语护照、四城来信、三处风筝台、伙伴同行、暂停与中途返回 |
| [海宁](../../game/areas/haining/README.md) `haining` | `npm run test:browser -- haining:smoke` | 取景、骑行、河湾观鸟、三站灯影、纪念卡、两岸放灯与返回视角 |

### 交付包与七校旅行

`npm run release` 先运行 `npm run package:local`（含 `verify`），再做浏览器隐私检查和[成品验收](../../game/tools/release-test.mjs)。它在本机子路径运行解包后的网页，断网打开玉泉单文件版，不会发布到服务器。

有本次构建的 `release/` 成品后，可单独重跑以下检查。源码、资源或打包脚本有变化时，先运行 `npm run package:local` 更新两份成品。单独验收不会重新构建。

| 命令 | 使用场景 |
| --- | --- |
| `node tools/release-test.mjs --smoke` | 与 CI 相同，检查七校启动、缺失样式时的恢复、玉泉大厅与离线版 |
| `node tools/release-test.mjs --workshop` | 从 ZIP 启动工坊，测试下载、损坏或清除缓存、更新失败后保留旧版、禁用服务工作线程、快速选角时的缓存校验、旧安装记录迁移、旧档人物回退，以及[整模首帧与解码失败后的本地重试](../../game/tests/character-entry.mjs) |
| `node tools/release-test.mjs` | 完整成品验收，包含工坊、操作与旅行，耗时更长。单独的 `npm run test:privacy` 检查统计隐私 |

- [启动与重试](../../game/platform/boot.js)的样式随入口内嵌。成品测试逐校拦截外部样式，在 320 × 480 和 568 × 320 下确认重试和换校入口可点。玉泉还会在鼠标锁定时模拟图形上下文丢失，确认能释放鼠标。
- [跨区测试](../../game/tests/campus-trip.mjs)检查延迟加载、照片、换装、出生点和驾驶舱。另核对西溪、华家池的触屏换校和「继续上次」。
- [邀请卡](../../game/tests/invitation.mjs)在完整打包测试中用本地 ZIP 模拟带子目录的站点，检查剪贴板拒绝、分享取消、隐藏参数清除和舟山到西溪的链接落点。测试替代剪贴板和系统分享面板，不会发送内容。本机纪念卡与返回操作由七校界面测试覆盖。修改卡片图案或二维码时，另用独立识别器读取桌面和触屏导出的 PNG，对照「复制链接」。
- [四校旅行](../../game/tests/world-trip.mjs)覆盖玉泉、舟山、西溪与华家池，检查拒绝存储、取消出发、两地手记、跨标签换装与天气冲突、后退和前进。模拟恢复不保证真机一定命中往返缓存，以实际记录为准。
- [七校往返](../../game/tests/campus-exchange.mjs)先检查义乌标题换语失败与补存，再从空白档出发，核对骑行中取消、捏脸、天气、校时、书签与语言。按[七站操作](../../game/tests/circuit-stops.mjs)实玩各校活动，验证还差海宁时不能导出、补齐后可导出三套拼景，再核对「风与叶」。
- [舟山专项](../../game/areas/zhoushan/tools/release.mjs)覆盖直达上艇、触屏刹车、六门挑战、跨页写入和资源故障。[窄屏点按](../../game/tests/compact-toolbar.mjs)在舟山、西溪和华家池验证 480、550、551、568、844 像素宽及旋转视图。

## 启动与显示排障

先记录设备、系统、浏览器或内置网页窗口、视口、画质和错误原文。保留存档，避免用清空站点数据代替排查。对比同一设备的独立浏览器、开发服务和本地成品，只改一个条件。记录控制台第一条异常、失败的请求与出现阶段，分享前移除凭据和个人信息。

| 现象 | 优先检查 |
| --- | --- |
| 脚本或样式未载入 | 看当前区的入口页，如[玉泉入口](../../game/areas/yuquan/index.html)和浏览器网络面板，核对 HTML 引用的文件、响应类型与[静态站点配置](deploy.md#2-准备站点)。服务器返回成功状态仍需检查解码与执行 |
| 个别材质或字体异常 | 玉泉从[资源加载](../../game/areas/yuquan/src/art/core/assets.ts)追到[场景创建](../../game/areas/yuquan/src/art/city.ts)。外部贴图失败会重试，仍失败使用近似颜色。字体超时或加载失败时检查系统字体能否继续显示 |
| 手机无法创建画布、WebGL 2 不可用或黑屏 | 分清 [2D 画布](../../game/platform/drawing.ts)分配失败与 WebGL 上下文失败。在真机关闭其他占用内存的页面后重试，记下出现问题的浏览器和方向。桌面模拟触控无法覆盖手机的内存、发热或锁屏行为 |
| 触控选点偏移 | 先用 `npm run test:interface` 复现。玉泉再比较 `landscape` 和 `finder`，记录物理窗口方向、游戏逻辑宽高和相机状态 |
| 单元测试通过但浏览器操作失败 | 先看失败日志和控制台，有截图时对照 `artifacts/` 核对面板焦点和按键时序。确认是否只有打包后的版本出错，再用[成品测试](../../game/tools/release-test.mjs)复查 |

### 弱网与资源回退

在 `game/` 运行 `node --import tsx --test tests/studentModel.test.ts tests/graphics.test.ts areas/haining/tests/pavement.test.js`。另用浏览器拦截实际的图片和模型请求，保留 Vite 的模块导入。下表记录 2026-12-31 在本地开发服务、Chromium 和 Intel UHD 上的抽测，耗时只用于对照，触控使用浏览器模拟。

| 对象 | 故障与复查结果 |
| --- | --- |
| [基础学生模型](../../game/engine/avatar/studentModel.ts) | 七校分测 503、连接重置、200 返回 HTML、无响应和正常加载。成功开局只传输一份完整 GLB，舟山、西溪、华家池、义乌的进度条递增到 100%。支持流式读取时连续 6.5 秒无进展便中止，单次传输上限 22 秒，至多重试一次。西溪首次挂起约 11 秒后进入，义乌两次挂起约 18 秒后可点「重新载入」恢复。离线玉泉使用轻量人物 |
| [海宁地坪](../../game/areas/haining/src/pavement.js) | 首帧前请求 3 张色图，约 4.19 MB。标准触屏保留这 3 张并使用本地法线和粗糙度。桌面标准和精细画质首帧后分别按 2、3 张一批补齐到约 12.34 MB，省流和 2G 跳过细节。单张色图 404 或三张均挂起仍能游玩，检查雨天南门和求真湖西岸的湿路、水面与玻璃 |
| [可选贴图](../../game/engine/scene/scenery.js) | 在网页构建中暂挂 `sky-*.jpg`，看到校园生活按钮再放行。进入场景前留给未完成贴图的等待窗口是 240 毫秒。先用渐变天光和材质底色，图片到达后应在同一局中恢复云层和反射。观察控制台无 WebGL 纹理尺寸错误，另测两次 404 后仍能走动。离线内嵌图无需重试 |
| [之江材质](../../game/areas/zhijiang/src/art.ts) | 同时拦截七张图，检查标题和入场不等后台 6 秒加 3 秒的两次网络尝试。单独拦截红砖图返回 404，核对钟楼仍可见 |

## 统计与隐私

```sh
node --import tsx --test tests/analytics.test.ts
npm run test:analytics
npm run test:privacy
```

前两项随 `verify` 执行。第一项检查[游玩事件](../../game/tests/analytics.test.ts)，第二项使用内存数据库和本机回环地址验证[报表](../../deploy/analytics/activity.test.mjs)与[收集和鉴权接口](../../deploy/analytics/server.test.mjs)，无需 Docker 或账号。若提示找不到 `node:sqlite`，核对 [Node 引擎要求](../../game/package.json)。第三项是[浏览器隐私检查](../../game/tools/analytics-privacy.mjs)，拦截本地测试页面的网络请求，检查跨标签开关、隐私偏好、请求内容，以及退出或登录过期后清除报表。它随 `npm run release` 执行。

核对实际上报时，按[统计包构建方法](deploy.md#验证与构建)为本次进程设置 `VITE_ANALYTICS=1`，在本机运行 `npm run release`。成品验收会检查进入、暂停、退出和地标事件。单独运行 `npm run test:interface` 会跳过这些上报断言。

修改[统计链路](../reference/codebase.md#可选的游玩统计)时，另在隔离环境核对隐藏页面、恢复、重复委托和地标去重。[四校旅行](../../game/tests/world-trip.mjs)会在统计包中核对同一访客的五次开局、四次出发和一次放弃划艇委托。切换页面可能让浏览器放弃等待请求响应，应以本地接收端实际收到的事件为准。检查关闭统计后没有上报，断开收集服务后仍能游玩和保存。真实登录权限和网关转发按[部署指南](deploy.md)另测，不往线上报表写测试数据。

## 地图和建模

先用 `npm run test:routes` 跑七校路线，也可单独执行某校脚本。按本区交接页复查实景、可见模型、碰撞、层高、导航、快旅和取景，模拟测试无法验证镜头遮挡。

- 玉泉从出生点与五个地标出发，步行和驾驶各检查 `6 × PLACES.length` 条路线。
- 舟山、西溪、华家池、义乌用[场景路线检查](../../game/tests/navigationScene.js)对照建好的模型与碰撞。西溪、华家池的 `npm run test:area -- <校区>` 另覆盖[进楼、骑车和试驾](../../game/tests/notebookScene.js)与[手记存取](../../game/tests/notebookProgress.js)。
- `node --import tsx areas/zhijiang/tools/route-audit.ts` 检查 32 站到各站与 8 个楼门的通行，步行和骑行各 1,280 条。
- `node --import tsx areas/haining/tools/route-audit.ts` 检查 18 站间步行。另用 `npm run test:area -- haining` 检查 10 个车位到各站的车身净空、下车位置、步行接驳以及观鸟取景。

远近切换可对照 [西溪世纪之光](../map/xixi.md)和[华家池和平岛](../map/huajiachi.md)的固定起点。先走近行人与树木，再退远、切长焦、拍照并退出。注意脸型、发型和树干能否还原。对比性能时固定时间、天气、视角、设备和画质，记录实际画布宽高。动态分辨率可能让同一窗口绘制不同数量的像素。

### 玉泉到达点与固定机位

```sh
node areas/yuquan/tools/arrivals.mjs 8 12 59 63 148 shot2 shot32 shot33 shot34
node areas/yuquan/tools/arrivals.mjs all album
node areas/yuquan/tools/scenery.mjs --list
node areas/yuquan/tools/scenery.mjs clockAxis laneTiers ysDoor msTop --people
node --import tsx --test areas/yuquan/tests/athletics.test.ts areas/yuquan/tests/pingHall.test.ts areas/yuquan/tests/yishan.test.ts areas/yuquan/tests/fourth.test.ts
```

- [到达与取景](../../game/areas/yuquan/tools/arrivals.mjs)使用从零开始的地点编号，`shotN` 是摄影点编号。`all album` 遍历所有地点和取景点，结束时应看到 `issues []`。先检查照片中是否有遮挡，再核对实际走近、上下车和 NPC。
- [固定机位](../../game/areas/yuquan/tools/scenery.mjs) 无参数只拍五处常用视角，`--all` 才拍全部。`--people` 带车辆与人物，`--pair` 对比后期，`--terrain` 对比地形及遮挡建筑裁剪。机位数据在 [views/](../../game/areas/yuquan/tools/views/) 按区域分组。位置与目标高度都相对当地 `padY`。
- `node areas/yuquan/tools/qa/light-check.mjs all` 用固定镜头和全校到达点比较开启与关闭裁剪时的画面。`normal` 和 `visible` 计三角面总数，`maxDelta` 是单帧中任一通道差值超过阈值的最大像素数。出现异常时先用 `node areas/yuquan/tools/scenery.mjs poolNorth poolBank --terrain` 这类命令复拍对应位置，再查[地形窗口](../../game/areas/yuquan/src/art/landscape/terrainView.ts)和[建筑包围盒](../../game/areas/yuquan/src/art/core/hiddenBuildings.ts)。三角面数不能直接换算为帧率。
- 地点与别名见 [places.ts](../../game/areas/yuquan/src/world/places.ts) 和 [directory.ts](../../game/areas/yuquan/src/navigation/directory.ts)。实景依据、未核实项和各处可重拍的机位在[地图校核](../map/README.md)。
- 改委托时用 `npx tsx areas/yuquan/tools/pilot.ts race downhill cargo` 观察路线与耗时，再跑 `npm run test:browser -- end`。驾驶脚本只供诊断，不代替手动操作和带断言的测试。

## 本机启动脚本

修改[Windows 启动脚本](../../求是之城-本机启动.cmd)后，双击检查浏览器是否打开当前源码。在 PowerShell 执行 `Get-NetTCPConnection -LocalPort 8765 -State Listen`，确认只有 `127.0.0.1`，按 Ctrl+C 后不再监听。缺少源码依赖时，用已打包的玉泉单文件复测。另在 `game/` 下执行 `python tools/test_campus_preview.py -v`，核对本机地址限制、请求路径、主机名、压缩与重新打包。

## 交付前

- 纯文档修改按[维护约定](../README.md#维护这套文档)检查。修改检查脚本本身要跑完整 `npm run verify`。提交说明和历史区间按[协作流程](../../CONTRIBUTING.md#验证与提交)及[说明工具](develop-with-ai.md#工具怎样工作)核对。
- 交付候选包时按[打包与验收步骤](deploy.md#构建和验收)运行 `npm run release`。[成品测试](../../game/tools/release-test.mjs)使用真实 ZIP 和断网单文件。另按[玩家指南](../player/guide.md)实走，覆盖完赛、主动退出、返回标题和刷新。常用尺寸为桌面 1440 × 850、手机竖屏 390 × 844 和横屏 844 × 390。另记实际设备覆盖范围。
- [GitHub Actions](../../.github/workflows/verify.yml) 检查提交说明、依赖安装、本机预览并运行 `npm run package:local`。随后用 Chromium 运行 `npm run test:privacy` 和 `node tools/release-test.mjs --smoke`，检查断网单文件及 ZIP 的各区启动。完整游玩验收仍需本地运行，CI 不部署。到[运行历史](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml)查看错误步骤。

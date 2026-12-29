# 测试与排障

[项目文档](../README.md) · [开发指南](../reference/codebase.md) · [打包与回退](deploy.md)

除特别标注外，命令均在 `game/` 下执行。按 [.nvmrc](../../.nvmrc) 使用 Node.js 24，首次拉取或锁文件改变后运行 `npm ci`。Windows PowerShell 可用 `npm.cmd` 和 `npx.cmd`。

## 每次改代码

先用[症状索引](../README.md#从症状找到代码)选择专项，改前复现、改后复测。再运行 `npm run verify` 完成下列检查。它不启动浏览器。

| 检查 | 覆盖范围 |
| --- | --- |
| `npm run check:project` | 核对版本与许可、首页游戏数据、入口、文档路径与标题锚点、示例脚本、机位名与浏览器组、测试工具的导入、重复导入、运行时循环依赖、跨校区引用和未连接的源码或资源 |
| `npm run test:tools` | 测试提交说明校验和 AI 指南里的提交范例、文档链接、浏览器组和用例筛选、打包目录与成品校验清单 |
| `npm run test:analytics` | 独立验证可选统计服务的事件校验、去重与报表，见[统计与隐私](#统计与隐私) |
| `npm run build` | 先用 `npm run check` 检查公开区域、平台、测试、TS 工具和 Vite 配置，再生成 `dist/`、署名、地图数据库与逐文件清单 |
| `npm test` | 公共模块和各校区的无渲染模拟、地图和存档测试。用 `npm run test:area -- yuquan` 只跑一个区域，也可换成 `zhoushan`、`xixi`、`huajiachi`、`zhijiang`、`yiwu` 或 `haining`。可用 `npx tsx --test areas/yuquan/tests/session.test.ts` 重跑单个文件 |
| `npm run test:routes` | 按登记表加载区域路线检查。玉泉从出生点及五个地标出发，分别检查步行、驾驶到每个目的地的净空和接驳。每种方式的路线数为 6 × `PLACES.length`，以本次输出的 `count` 为准。其余校区按实际碰撞与可达区域审查地标、楼宇和车辆附近的路线 |

失败时按第一条错误和执行目录单独重跑。通过后重新运行 `npm run verify`，确认后续步骤也实际执行。

## 多校区变更

修改标题、摇杆、地图、任务板、拍照、暂停或键位时，运行 `npm run test:interface`。[七校界面回归](../../game/tests/interface.mjs)逐校模拟竖持手机默认横屏，检查起点、楼宇和车辆列表、空搜索结果与键盘选点、导航时预览任务、取消导航、拍照、旅行和暂停返回。骑车时还会模拟同时按住摇杆和刹车再旋转屏幕，确认旧触点不会继续操控车辆。完整发布测试会在成品上重跑。调试时可限定校区。

| 要查的问题 | 在 `game/` 运行 |
| --- | --- |
| 切后台、返回缓存中的页面、WebGL 上下文丢失与恢复 | `npx tsx --test tests/gameLoop.test.ts` 验证单次帧调度、清空操作和暂停计时。另用浏览器实际切到后台再返回，检查画面与输入 |
| 骑行、刹车、追逐和下车后的惯性 | `npx tsx --test tests/physics.test.ts tests/ride.test.js tests/pursuit.test.ts`，再用 `npm run test:browser -- cycle pursuit zhoushan:tour` 核对浏览器中的实际操作 |
| 起点镜头、遮挡、昼夜和天气 | `npx tsx --test tests/arrival.test.ts tests/daylight.test.js tests/graphics.test.ts`，核对黄昏、地面和高空能见度、室内恢复与画质上限。另跑 `npm run test:browser -- light weather zhijiang:cinema` |
| 山地和双语入口的横屏菜单、任务与导航 | `npm run test:interface -- zhijiang yiwu` |
| [取景回归](../../game/tests/photo.mjs)中的触屏与键盘、变焦、隐藏人物、重拍、JPG 和 PNG 下载、退出恢复 | `node tests/photo.mjs`。只测义乌可加 `yiwu`，其余校区同理 |
| [档案](../../game/tests/profile.test.ts)与[形象](../../game/tests/identity.test.ts)迁移、跨页冲突、禁用存储 | `npx tsx --test tests/profile.test.ts tests/identity.test.ts` |
| [大厅](../../game/tests/campus-entrance.mjs)与[捏脸编辑器](../../game/tests/avatar-studio.mjs)的取消、保存、昵称与造型数据保护 | `npm run test:browser -- entrance`，另用 `npm run release` 检查成品和离线入口 |
| 海宁路网、书院灯影、湖桥映灯 | `npm run test:area -- haining`、`npm run test:browser -- haining:smoke` |

改入口、平台或构建时，在常规验证外执行 `npm run test:expansion`。[演练脚本](../../game/tools/test-expansion.mjs)在临时目录模拟新增校区，检查预览、独立测试、打包、登记和移除。临时区域加入前和移除后的成品必须逐字节一致。带 `-- --browser` 时还实测校区切换菜单。临时区域不会进入本地 `release/` 或正式词典。具体接入方式见[新增校区](add-area.md)。

改校园手记或通行路线时，分别运行 `npm run test:area -- xixi` 和 `npm run test:area -- huajiachi`，检查直达点、门厅及房间、驾驶与骑行、支线续玩和小游戏规则。运行 `npm run test:browser -- xixi:adventure huajiachi:adventure` 检查三站通关、刷新读档和明信片下载。按[西溪](../../game/areas/xixi/README.md#最短复测)和[华家池](../../game/areas/huajiachi/README.md#最短复测)的路线手动复查触控、夜景和跨校区存档。舟山灯塔另按[登塔路线](../map/zhoushan.md)核对步道、夜间照明与任务结算。

[之江](../../game/areas/zhijiang/README.md#最短复测)用 `npm run test:area -- zhijiang` 核对坡道、32 个地点、楼门、家具、画面构图和旧档。运行 `npm run test:browser -- zhijiang:smoke zhijiang:adventure zhijiang:photos zhijiang:cinema zhijiang:prints zhijiang:grove zhijiang:voyage zhijiang:gazette` 检查两种键位、骑行、校时、复拍、压印、放映、转屏中断叶拓、模型艇过桥与航迹导出，以及采访、取景、撤稿重编和报摊上架。`zhijiang:cinema` 在本地拦截测试请求，检查影片暂停和继续时活跃计时是否同步。设置 `QIUSHI_SCENERY=1` 可保存机位截图。

[义乌](../../game/areas/yiwu/README.md)用 `npm run test:area -- yiwu` 检查校园边界、路网、楼宇、小游戏和跨日时差。运行 `npm run test:browser -- yiwu:adventure yiwu:kites yiwu:walks` 走完双语护照、四城来信、三处风筝台与伙伴同行，检查横竖屏摇杆、暂停与中途返回。

[海宁](../../game/areas/haining/README.md)用 `npm run test:area -- haining` 检查桥面、书院、站间步行、170 条骑行路线的车身净空与下车位置，以及灯影成绩。用 `npm run test:browser -- haining:smoke` 检查取景、骑行、三站灯影、纪念卡、两岸放灯与返回后的视角。跨校拼景另用 `node --import tsx --test tests/postcards.test.ts tests/journey.test.ts` 检查旧档、错误分值、错位、换版和多窗口写入。

## 浏览器实测

[测试入口](../../game/tools/browser-tests.mjs) 按顺序启动独立的 Vite 和 Playwright 会话，无需预开服务或固定端口。优先使用 Playwright 对应的 Chromium，Windows 可以回退到本机 Edge。没有可用浏览器时执行 `npx playwright install chromium`。截图与下载保存在本地 `artifacts/`。

```sh
npm run test:browser
npm run test:browser -- --list
npm run test:browser -- clock meal end
npm run test:browser -- --all
```

默认跑玉泉 `smoke`、`touch`、`landscape`、`end` 和其他已登记 `smoke` 的公开区域。直接指定可用 `npm run test:browser -- yuquan:smoke zhoushan:smoke`。`--list` 只列组名，也可用[专项表](../reference/test-suites.md)挑选场景。`--all` 包含长时间演出、竞速和触控测试。每组单独输出 PASS 或 FAIL，任一失败整轮返回非零。避免多组同时争用同一块显卡。仅重跑失败组时保留首轮结果。

多校区发布前运行 `npm run release`。[成品验收](../../game/tools/release-test.mjs)在子路径加载 ZIP，并断网打开玉泉单文件版。重点核对以下场景。

- [跨区测试](../../game/tests/campus-trip.mjs)阻塞角色模型请求检查返回入口与键盘，再往返检查照片、服装和出生点，试驾冰蓝跑车并切换驾驶舱。
- [四校旅行](../../game/tests/world-trip.mjs)用公开界面换装、拍照、调时，验证存储拒绝和取消出发，实玩两地手记，在手机竖持、游戏横屏的条件下通过手记关卡，再后退、前进核对照片与分数。用玉泉、舟山两个标签页同时修改形象和天气，检查过期选择会提示、刷新并允许重选。另模拟带缓存标志的页面恢复，核对旧形象选择、未完成任务和艇上状态。是否命中浏览器往返缓存以输出为准。
- [跨校往返](../../game/tests/campus-exchange.mjs)从窄屏菜单和空白档出发，取消一次骑行中的旅行，复核捏脸、天气、校时、书签与语言。用[玩家操作](../../game/tests/circuit-stops.mjs)完成义乌护照第一站、之江叶拓、舟山观测、西溪拾遗、华家池寻荷、玉泉正门照和海宁灯影。先在六校上色时接好金线，确认不能提前导出。再通过拼景前往海宁，验收三套纪念画。最后导入两张叶拓和三站放鸢成绩，复核「风与叶」。
- [舟山触屏与容错](../../game/areas/zhoushan/tools/release.mjs) 检查小潮迎新、直达上艇、摇杆加速、失焦解除刹车、退出计时、六门挑战、横竖屏、跨窗口更新、存储不可用、贴图重试以及模块、样式、模型和 WebGL 故障。[窄屏点按检查](../../game/tests/compact-toolbar.mjs)在舟山、西溪和华家池验收 480、550、551、568、844 像素宽和旋转视图，实际打开帮助。统计版另核对各校区开关、暂停演出、重新同意后的会话及委托与自由计时的独立记录。跨校往返会检查骑行中止与开始使用同一次计时编号、义乌到访点和上报字段，确保语言和信件留在本地。浏览器仿真通过后仍需单独记录真机体验。

## 启动与显示排障

先记录设备、系统、浏览器或内置网页窗口、视口、画质和错误原文。保留存档，避免用清空站点数据代替排查。对比同一设备的独立浏览器、开发服务和本地成品，只改一个条件。记录控制台第一条异常、失败的请求与出现阶段，分享前移除凭据和个人信息。

| 现象 | 优先检查 |
| --- | --- |
| 脚本或样式未载入 | 看[入口页](../../game/areas/yuquan/index.html)和浏览器网络面板，核对 HTML 引用的文件、响应类型与[静态站点配置](deploy.md#2-准备站点)。服务器返回成功状态仍需检查解码与执行 |
| 个别材质或字体异常 | 从[资源加载](../../game/areas/yuquan/src/art/core/assets.ts)追到[场景创建](../../game/areas/yuquan/src/art/city.ts)。外部贴图失败会重试，仍失败使用近似颜色。字体超时或加载失败时检查系统字体能否继续显示 |
| 手机无法创建画布、WebGL 2 不可用或黑屏 | 分清 [2D 画布](../../game/platform/drawing.ts)分配失败与 WebGL 上下文失败。在真机关闭其他占用内存的页面后重试，记下出现问题的浏览器和方向。桌面模拟触控无法覆盖手机的内存、发热或锁屏行为 |
| 触控选点偏移 | 比较 `landscape` 和 `finder`，记录物理窗口方向、游戏逻辑宽高和相机状态 |
| 单元测试通过但浏览器操作失败 | 查看 `artifacts/` 的截图，核对面板焦点、按键时序与控制台。确认是否只有打包后的版本出错，再用[成品测试](../../game/tools/release-test.mjs)复查 |

## 统计与隐私

```sh
npx tsx --test tests/analytics.test.ts
npm run test:analytics
npm run test:privacy
```

前两项随 `verify` 执行。第一项检查[游玩事件](../../game/tests/analytics.test.ts)，第二项使用内存数据库和本机回环地址验证[报表](../../deploy/analytics/activity.test.mjs)与[收集和鉴权接口](../../deploy/analytics/server.test.mjs)，无需 Docker 或账号。若提示找不到 `node:sqlite`，核对 [Node 引擎要求](../../game/package.json)。第三项是[浏览器隐私检查](../../game/tools/analytics-privacy.mjs)，拦截本地测试页面的网络请求，检查跨标签开关、隐私偏好、请求内容，以及退出或登录过期后清除报表。它随 `npm run release` 执行。

修改[统计链路](../reference/codebase.md#可选的游玩统计)时，用隔离环境核对进入、暂停、隐藏页面、恢复、结束、重复委托和地标去重。检查关闭统计后没有上报，断开收集服务后仍能游玩和保存。真实登录权限和网关转发按[部署指南](deploy.md)另测，不往线上报表写测试数据。

## 地图和建模

```sh
node areas/yuquan/tools/arrivals.mjs 8 12 59 63 148 shot2 shot32 shot33 shot34
node areas/yuquan/tools/arrivals.mjs all album
node areas/yuquan/tools/scenery.mjs --list
node areas/yuquan/tools/scenery.mjs clockAxis laneTiers ysDoor msTop --people
npx tsx --test areas/yuquan/tests/athletics.test.ts areas/yuquan/tests/pingHall.test.ts areas/yuquan/tests/yishan.test.ts areas/yuquan/tests/fourth.test.ts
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

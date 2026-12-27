# 测试与排障

[项目文档](index.md) · [开发指南](development.md) · [打包与回退](deployment.md)

除注明仓库根目录的命令外，均从 `game/` 执行。首次拉取或锁文件改变后运行 `npm ci`。使用 Node.js 24。Windows PowerShell 可以用 `npm.cmd` 和 `npx.cmd`。

## 每次改代码

```sh
npm run verify
```

| 检查 | 覆盖范围 |
| --- | --- |
| `npm run check:project` | 核对版本与许可、入口、文档路径与标题锚点、npm 脚本与浏览器组、测试工具的导入、机位、重复导入、循环依赖和未连接的源码模块 |
| `npm run check` | TypeScript 检查游戏、测试、TS 工具和 Vite 配置，包含未使用参数、局部变量、缺失返回、分支穿透和无法到达的代码 |
| `npm run build` | 先跑类型检查，再生成 `dist/` 和网页署名文件 |
| `npm test` | 无渲染模拟、地图和存档测试。可用 `npx tsx --test tests/session.test.ts` 重跑单个文件 |
| `npm run test:routes` | 从出生点及五个地标出发，分别检查步行、驾驶到每个目的地的净空和接驳。当前为每种方式 894 条路线 |

`verify` 依次运行项目检查、构建、模拟测试和导航检查。失败时先看第一条错误和执行目录。纯文档改动至少复查正文与 `npm run check:project`，记录哪些测试未做。

## 浏览器实测

[测试入口](../game/tools/browser-tests.mjs) 按顺序启动独立的 Vite 和 Playwright 会话，无需预开服务或固定端口。优先使用 Playwright 对应的 Chromium，Windows 可以回退到本机 Edge。没有可用浏览器时执行 `npx playwright install chromium`。截图与下载保存在本地 `artifacts/`。

```sh
npm run test:browser
npm run test:browser -- --list
npm run test:browser -- clock meal end
npm run test:browser -- --all
```

第一条默认跑 `smoke`、`touch`、`landscape` 和 `end`。第二条列出当前测试名。第三条只跑指定场景。最后一条跑所有已注册的浏览器组，包含有实际时长的演出、竞速和触控测试，可能需要较长时间。每组单独输出 PASS 或 FAIL，任一失败会使整轮返回非零状态。相同命令可直接用于复测失败项。

| 改动范围 | 选择的组 | 重点观察 |
| --- | --- | --- |
| 标题、面板、存档 | `smoke touch end storage` | 正门骑车、手册、返回标题、读档。`storage` 检查空闲标题页、刷新及两页并发存档保护。`end` 用模拟驾驶跑完整局，核对毕业合影和重看 |
| 手机方向与输入 | `touch landscape` | `touch` 测主动竖屏与原生横向窗口。`landscape` 点默认入口，模拟锁定获准与被拒，检验转屏、摇杆、视角、选点、相机与退出时释放锁定 |
| 地图、导视、坡地 | `finder street turn grade stair hike` | 中文输入和别名、导航转向、上下坡、教七外梯与山脚下车 |
| 校庆倒计时、教学楼 | `clock bme research` | 北京日期、取景、门洞、楼前高差和通行 |
| 校医院、商店、取件 | `eagle shop parcel` | 进门与柜台、取件往返、挑战退出、触控和长焦解锁 |
| 怡膳堂、二食堂、民族餐厅、四食堂 | `meal lunch season` | 一二楼、折返梯、咖啡、明档和称重。检查楼层与室内图一致 |
| 运动、驾驶、追逐 | `stadium court cockpit pursuit cycle roll fork rc` | 看台就座、投篮、第一人称、失去视线、上坡、换道、码放、遥控车计时 |
| 读书与课堂 | `library defense wave` | 楼层导览、进度恢复、座位、飞行、暂停和成绩图 |
| 剧场和音乐 | `theatre concert` | 前厅到舞台、楼座、两档节奏、音画同步、暂停与离场 |
| 天气和画面 | `weather light` | 晴雨切换、菜单快捷键与读档、夜景、灯光、反射、室内遮挡 |

额外的 `node tools/qa/roll-input.mjs` 用真实时间和移动控件跑长板下坡。`node tools/qa/peek.mjs phone` 留下触控布局截图。`node tools/qa/perf.mjs`、`node tools/qa/render-budget.mjs` 和 `node tools/qa/draw-profile.mjs` 提供分析数据，需在同一设备、相同机位和画质下对照。模拟触控与桌面帧率不能代替手机真机验收。

## 地图和建模

```sh
node tools/arrivals.mjs 8 12 59 63 148 shot2 shot32 shot33 shot34
node tools/arrivals.mjs all album
node tools/scenery.mjs --list
node tools/scenery.mjs clockAxis laneTiers ysDoor msTop --people
npx tsx --test tests/athletics.test.ts tests/pingHall.test.ts tests/yishan.test.ts tests/fourth.test.ts
```

- [到达与取景](../game/tools/arrivals.mjs)使用从零开始的地点编号，`shotN` 是摄影点编号。`all album` 遍历所有地点和取景点，结束时应看到 `issues []`。先检查照片中是否有遮挡，再核对实际走近、上下车和 NPC。
- [固定机位](../game/tools/scenery.mjs) 无参数只拍五处常用视角，`--all` 才拍全部。`--people` 带车辆与人物，`--pair` 对比后期，`--terrain` 对比地形裁剪。机位数据在 [views/](../game/tools/views/) 按区域分组。位置与目标高度都相对当地 `padY`。
- 地点与别名见 [places.ts](../game/src/world/places.ts) 和 [directory.ts](../game/src/navigation/directory.ts)。实景依据、未核实项和各处可重拍的机位在[地图校核](../game/地图校核.md)。
- 改委托时用 `npx tsx tools/pilot.ts race downhill cargo` 观察路线与耗时，再跑 `npm run test:browser -- end`。驾驶脚本只供诊断，不代替手动操作和带断言的测试。

## 校园网预览脚本

单独改动[Windows 预览](../求是之城-启动校园网分享.cmd)时，在 `game/` 执行 `python tools/test_campus_preview.py -v`。只使用 Python 标准库，在回环地址和随机端口测试模拟单文件、请求路径、主机名、压缩与重新打包。测试不会在校园网上分享。

## 交付前

1. 在仓库根运行 `node --test game/tools/commit-note.test.mjs`，按 [AI 开发指南](ai-development.md) 对照实际暂存路径。已提交的区间可用 `node game/tools/commit-note.mjs range <基准编号> <本次编号>` 检查。
2. 在全新目录按锁文件安装，运行 `npm run release`。它在断网状态打开单文件，再从 `/yuquan/` 提供真实 ZIP 内容，检查标题、许可和地图导出、拍照、驾驶、存档、字体与音乐。另模拟脚本、样式和 WebGL 不可用。详见 [release-test.mjs](../game/tools/release-test.mjs)。
3. 在普通浏览器按[玩家指南](play.md)从正大门出发自由探索，试一场完赛、一次主动退出、一次返回标题和刷新。手机竖屏 390 × 844、横屏 844 × 390 与桌面 1440 × 850 是常用对照尺寸。动过性能或触控时另记真机覆盖范围。
4. [GitHub Actions](../.github/workflows/verify.yml) 在面向 `main` 的 PR 和 `main` 推送时检查提交说明、说明工具、安装、验证和打包。[运行历史](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml) 可查失败步骤。当前工作流不跑 Playwright，不自动部署。

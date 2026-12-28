# 测试与排障

[项目文档](../README.md) · [开发指南](../reference/codebase.md) · [打包与回退](deploy.md)

除注明仓库根目录的命令外，均从 `game/` 执行。首次拉取或锁文件改变后运行 `npm ci`。使用 Node.js 24。Windows PowerShell 可以用 `npm.cmd` 和 `npx.cmd`。

## 每次改代码

```sh
npm run verify
```

| 检查 | 覆盖范围 |
| --- | --- |
| `npm run check:project` | 核对版本与许可、首页游戏数据、入口、文档路径与标题锚点、示例脚本、机位名与浏览器组、测试工具的导入、重复导入、循环依赖和未连接的源码模块 |
| `npm run test:tools` | 测试提交说明校验和 AI 指南里的提交范例、文档链接、浏览器组和用例筛选、打包目录与成品校验清单 |
| `npm run check` | TypeScript 检查游戏、测试、TS 工具和 Vite 配置，包含未使用参数、局部变量、缺失返回、分支穿透和无法到达的代码 |
| `npm run build` | 先跑类型检查，再生成 `dist/` 和网页署名文件 |
| `npm test` | 无渲染模拟、地图和存档测试。可用 `npx tsx --test tests/session.test.ts` 重跑单个文件 |
| `npm run test:routes` | 从出生点及五个地标出发，分别检查步行、驾驶到每个目的地的净空和接驳。每种方式的路线数为 6 × `PLACES.length`，以本次输出的 `count` 为准 |

`verify` 依次运行项目检查、工具测试、构建、模拟测试和导航检查。失败时先看第一条错误和执行目录。

## 浏览器实测

[测试入口](../../game/tools/browser-tests.mjs) 按顺序启动独立的 Vite 和 Playwright 会话，无需预开服务或固定端口。优先使用 Playwright 对应的 Chromium，Windows 可以回退到本机 Edge。没有可用浏览器时执行 `npx playwright install chromium`。截图与下载保存在本地 `artifacts/`。

```sh
npm run test:browser
npm run test:browser -- --list
npm run test:browser -- clock meal end
npm run test:browser -- --all
```

第一条默认跑 `smoke`、`touch`、`landscape` 和 `end`。第二条列出当前测试名。第三条只跑指定场景。最后一条跑所有已注册的浏览器组，包含有实际时长的演出、竞速和触控测试，可能需要较长时间。每组单独输出 PASS 或 FAIL，任一失败会使整轮返回非零状态。相同命令可直接用于复测失败项。

对照[浏览器专项表](../reference/test-suites.md)选择与问题相关的组。想先定位失败原因，按输出中的名称仅重跑失败组。每组自动启动自己的开发服务。

**常见故障**

| 现象 | 检查方法 |
| --- | --- |
| 页面卡在载入阶段 | 先看控制台第一条错误，核对运行目录和 WebGL 2。仅发布包有问题时检查[静态站点配置](deploy.md#2-准备站点) |
| 只有触控选点偏移 | 比较 `landscape` 和 `finder`，分别记录窗口方向、逻辑宽高和相机状态。模拟触控不能证明实体手机的发热、内存或锁屏行为 |
| 游戏逻辑测试通过，浏览器操作失败 | 查看 `artifacts/` 的对应截图，核对面板焦点、按键时序与控制台。等同一设备上的其他图形测试结束后单独复测，记录首次失败和复测结果 |

## 地图和建模

```sh
node tools/arrivals.mjs 8 12 59 63 148 shot2 shot32 shot33 shot34
node tools/arrivals.mjs all album
node tools/scenery.mjs --list
node tools/scenery.mjs clockAxis laneTiers ysDoor msTop --people
npx tsx --test tests/athletics.test.ts tests/pingHall.test.ts tests/yishan.test.ts tests/fourth.test.ts
```

- [到达与取景](../../game/tools/arrivals.mjs)使用从零开始的地点编号，`shotN` 是摄影点编号。`all album` 遍历所有地点和取景点，结束时应看到 `issues []`。先检查照片中是否有遮挡，再核对实际走近、上下车和 NPC。
- [固定机位](../../game/tools/scenery.mjs) 无参数只拍五处常用视角，`--all` 才拍全部。`--people` 带车辆与人物，`--pair` 对比后期，`--terrain` 对比地形及遮挡建筑裁剪。机位数据在 [views/](../../game/tools/views/) 按区域分组。位置与目标高度都相对当地 `padY`。
- `node tools/qa/light-check.mjs all` 用固定镜头和全校到达点比较开启与关闭裁剪时的画面。`normal` 和 `visible` 计三角面总数，`maxDelta` 是单帧中任一通道差值超过阈值的最大像素数。出现异常时先用 `node tools/scenery.mjs poolNorth poolBank --terrain` 这类命令复拍对应位置，再查[地形窗口](../../game/src/art/landscape/terrainView.ts)和[建筑包围盒](../../game/src/art/core/hiddenBuildings.ts)。三角面数不能直接换算为帧率。
- 地点与别名见 [places.ts](../../game/src/world/places.ts) 和 [directory.ts](../../game/src/navigation/directory.ts)。实景依据、未核实项和各处可重拍的机位在[地图校核](../map/README.md)。
- 改委托时用 `npx tsx tools/pilot.ts race downhill cargo` 观察路线与耗时，再跑 `npm run test:browser -- end`。驾驶脚本只供诊断，不代替手动操作和带断言的测试。

## 校园网预览脚本

单独改动[Windows 预览](../../求是之城-启动校园网分享.cmd)时，在 `game/` 执行 `python tools/test_campus_preview.py -v`。只使用 Python 标准库，在回环地址和随机端口测试模拟单文件、请求路径、主机名、压缩与重新打包。测试不会在校园网上分享。

## 交付前

- 纯文档修改复核正文与外部来源，运行 `npm run check:project` 和 `npm run test:tools`。修改检查脚本本身要跑完整 `npm run verify`。提交说明和历史区间按[协作流程](../../CONTRIBUTING.md#验证与提交)及[说明工具](develop-with-ai.md#工具怎样工作)核对。
- 发版时从干净目录按[打包与验收步骤](deploy.md#构建和验收)运行 `npm run release`。[成品测试](../../game/tools/release-test.mjs)使用真实 ZIP 和断网单文件。另按[玩家指南](../player/guide.md)实走，覆盖完赛、主动退出、返回标题和刷新。常用尺寸为桌面 1440 × 850、手机竖屏 390 × 844 和横屏 844 × 390。另记实际设备覆盖范围。
- [GitHub Actions](../../.github/workflows/verify.yml) 检查说明、依赖安装、校园网预览、验证和打包。它不运行 Playwright，也不会部署。到[运行历史](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml)查看错误步骤。

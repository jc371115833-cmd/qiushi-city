# 测试与本地打包

[文档目录](index.md) · [开发指南](development.md) · [提交前检查](../CONTRIBUTING.md)

除特别标注外，在仓库的 `game/` 下运行。首次安装或锁文件改变时用 `npm ci`。Windows PowerShell 可以用 `npm.cmd`、`npx.cmd`。

## GitHub 上会运行什么

[verify.yml](../.github/workflows/verify.yml) 在指向 `main` 的 PR 及 `main` 推送上触发。[检查历史](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml)列出运行结果。Linux 作业会核对本批提交说明，运行 5 组说明工具测试、`npm ci` 与 `npm run package:local`。打包文件只存在于临时工作目录。

界面、交互或资源加载变更仍需本机浏览器复测。首次通过的[完整快照](https://github.com/jc371115833-cmd/qiushi-city/tree/23f95d5489e5ede9aee8baed12bdd8836d42978d)可用于对照回归。要验证旧版本，在仓库根目录执行下列命令，在旁边的新目录中打开游戏即可。不要在已有文件的同名目录上操作。

```sh
git worktree add --detach ../qiushi-baseline 23f95d5489e5ede9aee8baed12bdd8836d42978d
cd ../qiushi-baseline/game
npm ci
npm run dev
```

## 选择检查范围

| 改动 | 命令 | 应关注的结果 |
| --- | --- | --- |
| 业务逻辑或页面 | `npm run verify` | TypeScript、Vite 正式构建和 `tests/*.test.ts` 都成功 |
| 坡度或台阶 | `npx tsx --test tests/grades.test.ts tests/hollow.test.ts tests/hillHalls.test.ts tests/west.test.ts` | 上下行高程、桥面、楼层和轮胎支撑连续 |
| 校门或道路 | `npx tsx --test tests/perimeter.test.ts tests/urbanRoute.test.ts` | 车辆不会穿墙，路线经过可用校门 |
| 委托 | `npx tsx tools/pilot.ts downhill finale` | 两项都输出 `win`，检查 `unsticks` 和日志。此工具用于诊断，不能仅靠退出码判定通关 |
| 整局剧情 | `node tools/end-check.mjs` | 逐项通关，验证摄影、结局和重载存档 |
| 地图、地标和搜索 | `node tools/arrivals.mjs 18 135 137 shot24` 与 `node tools/finder-check.mjs` | 到达位置正确，脚下无障碍，目标能被镜头识别，输入法和结果列表正常 |
| 全地图 | `node tools/arrivals.mjs all album` | 所有地标与拍摄点的 `issues` 均为空。编号从 0 开始 |
| 画面与性能 | `node tools/scenery.mjs westBasin chemEight d8Photo --people` 与 `node tools/perf.mjs auto basin seven dorm8` | 眼看模型与碰撞是否错位。同一设备、同一分辨率对照帧间隔和 95 分位耗时 |
| 协作工具 | `node --test tools/commit-note.test.mjs` | 不完整说明、漏文件、未替换的占位内容应被拒绝 |

### 浏览器测试

项目使用 [Playwright 启动脚本](../game/tools/live.mjs)。已安装对应 Chromium 时用它，Windows 也可用本机 Edge。需要 Chromium 时在 `game/` 执行 `npx playwright install chromium`。测试需要 WebGL 2，使用软件渲染时耗时可能较长。开发版以 `?inspect` 打开时才暴露测试接口，成品不会提供 `window.client`。

大部分脚本自带本地服务器，建议依次运行。只有 [smoke.mjs](../game/tools/smoke.mjs) 和 [touch.mjs](../game/tools/touch.mjs) 等直接调用默认地址的脚本需要另一终端先启动 `npm run dev -- --port 5176 --strictPort`。生成的截图在 `game/artifacts/`，不会提交。手机模拟用例只能覆盖触控事件与布局，无法代替真实设备上的温升和长时间流畅性测试。

| 专项脚本 | 操作 |
| --- | --- |
| [grade-check](../game/tools/grade-check.mjs)、[stair-check](../game/tools/stair-check.mjs)、[hike-check](../game/tools/hike-check.mjs) | 求是北路坡度与导航、教七上楼和纸翼、老和山登阶 |
| [roll-input](../game/tools/roll-input.mjs)、[roll-check](../game/tools/roll-check.mjs) | 键盘与触屏换道接纸、纪录回放、重赛与成绩卡 |
| [eagle-check](../game/tools/eagle-check.mjs)、[shop-check](../game/tools/shop-check.mjs)、[parcel-check](../game/tools/parcel-check.mjs) | 校医院、饮品和商店、驿站取件 |
| [season-check](../game/tools/season-check.mjs)、[lunch-check](../game/tools/lunch-check.mjs)、[court-check](../game/tools/court-check.mjs) | 节气菜、打饭、投篮 |
| [weather-check](../game/tools/weather-check.mjs)、[peek](../game/tools/peek.mjs) | 昼夜天气、入口、上车与地图。`node tools/peek.mjs phone` 检查触屏布局 |

## 交给同学前走一遍

1. 从正大门骑到图书馆，打开地图看爬升曲线。回程松开加速，观察下坡滑行，检查轮胎与路面接触。
2. 快旅至「教七外梯」，按 E 后向前走，中途向左接管，再按 E 继续。到顶收住脚，取板、收板，最后展开纸翼。人物和载具应停在相应屋面。
3. 快旅至「情人坡小桥」，看水面、桥头和倒影。步行往返，坐下、起身，按 P 拍照，确认照片进入相册。
4. 按 J 选「老师说最后一页」。换道、跳接、暂停、重试、完成并存成绩卡。刷新后检查纪录。退出后步行与镜头应恢复正常。

## 生成本地成品

- `npm run package:local` 执行验证，再用 [pack.mjs](../game/tools/pack.mjs) 生成根目录的 `求是之城-双击游玩.html` 和 `求是之城-网页包.zip`。这一步不要求安装测试浏览器。
- `npm run release` 包含上一步，再执行 [release-test.mjs](../game/tools/release-test.mjs)。检查 HTML 在断网模式下的 HTTP 请求数为 0，ZIP 挂在 `/yuquan/` 时能加载音频和字体、导出照片、驾驶和恢复存档。测试仅监听本机临时端口。
- 保留文件名、相对路径、`YUQUAN.txt` 和 `yuquan-osm-odbl.json`。构建目录可能有旧哈希文件，打包脚本通过当前 manifest 筛选资源。避免手工压缩整个 `dist/`。以上命令都不会将游戏传到服务器。

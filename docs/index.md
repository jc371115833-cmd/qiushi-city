# 项目交接指南

[游戏首页](../README.md) · [玩家指南](play.md) · [开发指南](development.md) · [测试与排障](testing.md) · [版本记录](../CHANGELOG.md)

**GTA：求是之城** 是一款单人 3D 校园游戏。TypeScript 负责模拟，Three.js 绘制场景，Vite 构建静态网页。运行只需浏览器，进度保存在本地。已交付的可玩地图是玉泉，紫金港、西湖和杭州市区尚未开放。无需后台、地图密钥、原始照片或额外下载模型。

## 先确定手上的版本

在仓库根目录执行以下只读命令。AI 开发者先读 [AGENTS.md](../AGENTS.md)、[协作流程](../CONTRIBUTING.md)和 [AI 开发指南](ai-development.md)。

```sh
git rev-parse --show-toplevel
git status --short --branch
git diff --stat
git diff --cached --name-status
git log -1 --oneline --decorate
git describe --tags --always --dirty
```

| 想做什么 | 应选的代码 |
| --- | --- |
| 继续别人交接的工作 | 保留当前工作区及已有差异。检查未跟踪文件。源码 ZIP 没有 Git 历史，另记下载来源和版本 |
| 开发或提交贡献 | 从更新后的 `main` 开始。`main` 是唯一长期分支。Fork、临时分支与合并后的清理见[协作流程](../CONTRIBUTING.md#开始一项修改) |
| 复现指定版本 | 查[版本记录](../CHANGELOG.md)，在单独的目录按[标签检出](deployment.md#选择源码)。从 [v1.2.0](https://github.com/jc371115833-cmd/qiushi-city/tree/v1.2.0) 起，打包脚本生成 `release/` 目录和校验清单 |
| 排查旧部署版 | [v1.1.1+deploy.20261228](https://github.com/jc371115833-cmd/qiushi-city/tree/v1.1.1%2Bdeploy.20261228) 指向 `8939b18`，和 [v1.1.1](https://github.com/jc371115833-cmd/qiushi-city/tree/v1.1.1) 包内版本号相同。请用标签和提交号区分 |

## 从检出到复现

使用 [Node.js 24](../.nvmrc)。在源码根目录执行下列命令。首次安装和锁文件变化时需要 `npm ci`。Windows PowerShell 可用 `npm.cmd`、`npx.cmd`。

```sh
cd game
npm ci
npm run dev
```

1. 打开终端打印的本机地址，进入校园。在正门按 F 骑车。按 M 打开地图，再按 `/` 搜「怡膳堂」，按 Enter 选中。关闭地图后按 J，选「早八，林荫道见」并点击「接受委托」。按 Esc，选「离开委托」。
2. 要看状态，在开发地址后加 `?inspect`。控制台的 `window.client.g` 是 [Game](../game/src/game.ts) 实例，`window.client.frameRate()` 提供渲染统计。生产包关闭调试入口。
3. 按下表选择测试，先记录可复现的症状再改动。命令均在 `game/` 运行。代码变更至少通过 `npm run verify`，浏览器专项另跑。截图和日志放在 `game/artifacts/`。
4. 交接时写下基准提交、修改范围、运行过的命令、失败或未测项和下一步。提交前按[提交说明流程](ai-development.md)逐条核对。没有授权时将改动留在工作区。

## 从症状找到代码

| 症状或任务 | 先看哪里 | 最短复测路径 |
| --- | --- | --- |
| 卡在载入、黑屏、掉帧 | [入口](../game/src/main.ts) → [场景](../game/src/art/city.ts) → [网格](../game/src/art/core/mesh.ts) | `npm run test:browser -- smoke light` |
| 退出后仍在飞、坐着或充能 | [会话切换](../game/src/game.ts) → [移动](../game/src/simulation/motion.ts) → [活动](../game/src/activities/) | `npx tsx --test tests/session.test.ts` |
| 触控、转屏、误选地点 | [输入](../game/src/client/input.ts) → [视口](../game/src/client/viewport.ts) → [地图手势](../game/src/ui/map/gesture.ts) | `npm run test:browser -- touch landscape finder court` |
| 搜不到、寻路绕远或 NPC 卡住 | [地名和别名](../game/src/navigation/directory.ts) → [导航](../game/src/navigation/) → [行人](../game/src/simulation/crowd.ts) | `npm run test:routes` 和 `npx tsx --test tests/directory.test.ts tests/survey.test.ts` |
| 校门、店面、坡道或碰撞偏差 | [地图校核分册](../game/地图校核.md) → [空间数据](../game/src/world/) → [场景模型](../game/src/art/) | [复拍地点](testing.md#地图和建模)，实走、快旅、楼层、相机一起核对 |
| 加委托、调驾驶或追逐 | [委托定义](../game/src/content.ts) → [模拟](../game/src/simulation/) → [模拟驾驶](../game/tests/driver.ts) | `npm run test:browser -- end` 和相应[专项](testing.md#浏览器实测) |
| 成就、旧档和多标签页 | [进度规则](../game/src/progress.ts) → [读写](../game/src/save.ts) → [存档测试](../game/tests/save.test.ts) | `npm run test:browser -- storage` |
| 数据来源、素材或发布包 | [资源清单](assets.md) · [署名](../game/NOTICE.txt) · [打包和回退](deployment.md) | `npm run release`，核对校验清单和网页子目录 |

## 交接边界

- 地图分册分别标示资料来源和推定位置。缺少依据的门位、楼层、尺度及店铺营业状态，需要附日期与视角的现场反馈。
- Chromium 模拟触控覆盖输入与布局。手机实际发热、下载、横屏锁定、内存和长时帧率需用真机确认。
- 原创代码与配套文档使用 [MIT](../LICENSE)。地理数据、字体和素材保留各自许可。请遵循[社区约定](../CODE_OF_CONDUCT.md)和[安全报告流程](../SECURITY.md)。

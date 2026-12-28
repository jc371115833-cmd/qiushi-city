# GTA：求是之城 · AI 开发约定

适用于本仓库的代码、资产、文档和提交。新会话先读[项目首页](README.md)、[协作流程](CONTRIBUTING.md)和 [AI 交接与提交](docs/how-to/develop-with-ai.md)。接着从[任务索引](docs/README.md#从症状找到代码)定位模块和最小复测，按需查阅[源码速查](docs/reference/codebase.md)与[测试指南](docs/how-to/testing.md)。

## 动手前

- 在仓库根运行 `git rev-parse --show-toplevel`、`git status --short --branch` 和 `git diff --stat`。若已有暂存内容，另看 `git diff --cached --name-status`。用 `git log -1 --oneline --decorate` 和 `git describe --tags --always --dirty` 确认基准。包内版本号可能对应多个快照。分清同学的修改与本次任务。遇到重叠文件，先读差异，保留对方的工作。
- 先说明要解决什么、玩家能看到的结果、准备修改的模块、验收方法。只长期保留 `main`，历史版本用 Git 标签固定。日常维护默认在 `main` 工作。多人协作或大型重构可用临时分支，合并后核对独有提交，按授权清理。尊重当前任务指定的分支与范围。
- 不因能访问仓库就代替用户提交、推送、合并、部署或邀请同学。按任务授权执行。当前项目是单人静态游戏，联机和部署不在日常维护范围。用户只要求改代码时完成开发、验证和说明，保留修改供审查。

## 开发时

- 游戏入口在 [main.ts](game/src/main.ts)，模拟入口在 [game.ts](game/src/game.ts)。首次启动按[入门教程](docs/tutorials/getting-started.md)。改进度和收集项前查[存档兼容](docs/reference/codebase.md#存档兼容)，保留既有标识和读取旧档的能力。
- 运行、构建及测试命令通常在 `game/` 下执行。优先保留现有结构和依赖。修改玩法要核对任务进入、退出和存档。改显示或输入要检查桌面与触控。
- 修地图要区分实景依据和玩法推断。同步检查可见模型、碰撞、路网、楼层、快速旅行和摄影机位。涉及位置的实质变化须按[地图模板](docs/map/README.md#校核记录模板)更新对应分册并写明来源、日期和未核实项。
- 不提交密钥、本地环境配置、原始参考影像、依赖、生成包、调试截图或其他项目内容。新增可分发资源应更新[素材清单](docs/reference/assets.md)和 [NOTICE.txt](game/NOTICE.txt)，遵循[许可](LICENSE)。安全问题按[私下报告流程](SECURITY.md)处理。避免无关的全文件格式化、删除、历史改写和强制推送。

## 每次提交前都要做

1. **先测试**。代码改动至少在 `game/` 运行 `npm run verify`，并做相关专项验证。把命令、实际通过或失败、未测范围及原因写清。失败要排查，不得虚报通过。
2. **按路径核对**。仅暂存本次修改。在根目录看 `git diff --cached --name-status`、`git diff --cached` 和 `git diff --cached --check`。若暂存区混有别人的改动，先解决范围问题。
3. **先向用户交代完整改动**。用中文写目的、文件及行为变化、测试证据、已知风险和回退方法。指出 AI 做的决定和未验证项。在聊天里提交前展示，写入本次 Git 提交正文，发 PR 时同步填写。不要用“优化了代码”等笼统表述。
4. **检查说明**。从根目录运行 `node game/tools/commit-note.mjs draft`，编辑它打印的草稿，执行 `node game/tools/commit-note.mjs check`。本次新增、修改、删除和改名都要说明。暂存区变化后重新生成核对。示例和字段见 [AI 开发指南](docs/how-to/develop-with-ai.md)。不要用 `--no-verify` 绕过。
5. **仅按授权交付**。确认当前分支与远端，按检查过的正文提交。完成后报告分支、提交编号、测试和剩余风险。有推送授权时核对远端编号并附链接。未提交或未推送时明确写出当前状态。

这些规则描述如何开展工作，不构成对 Git 写操作或外部发布的授权。

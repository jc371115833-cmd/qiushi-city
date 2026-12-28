# GTA：求是之城 · AI 开发约定

适用于本仓库内由 AI 编写、整理或审查的代码、资源、文档和提交。收到任务先读 [README](README.md)、[协作流程](CONTRIBUTING.md)、[AI 开发指南](docs/ai-development.md)。按任务选择[开发指南](docs/development.md)、[测试指南](docs/testing.md)和[地图校核](game/地图校核.md)。

## 新会话快速定位

- 没有历史对话时，从[交接指南](docs/index.md)定位版本、源码和专项测试。游戏入口 `game/src/main.ts`，模拟入口 `game/src/game.ts`。空间规则在 `world/`，可见模型在 `art/`，活动在 `activities/`，移动与人车在 `simulation/`，路线在 `navigation/`，输入在 `client/`，菜单与地图在 `ui/`。
- 已发布版本使用 `yuquan.v1.journal` 和 `yuquan.v1.options`。地点、相册、服装、菜谱、纪念章、猫、成就名和委托标识关系到旧存档，先核对 [save.ts](game/src/save.ts)、[progress.ts](game/src/progress.ts) 和[兼容性测试](game/tests/save.test.ts)。真实位置改动同步更新地图对应分册。
- 原创代码和配套文档按 [MIT](LICENSE) 贡献。改动素材时查看[资源清单](docs/assets.md)与 [NOTICE.txt](game/NOTICE.txt)，新增数据按对应来源许可处理。涉及安全问题先读 [SECURITY.md](SECURITY.md)。
- 常规开发用 Node.js 24。在 `game/` 执行 `npm ci`、`npm run dev`。验收入口见[测试指南](docs/testing.md)，要打包时读[部署手册](docs/deployment.md)。联机和部署不在默认任务范围内。

## 动手前

- 在仓库根运行 `git rev-parse --show-toplevel`、`git status --short --branch` 和 `git diff --stat`。若已有暂存内容，另看 `git diff --cached --name-status`。用 `git log -1 --oneline --decorate` 和 `git describe --tags --always --dirty` 确认基准。包内版本号可能对应多个快照。分清同学的修改与本次任务。遇到重叠文件，先读差异，保留对方的工作。
- 先说明要解决什么、玩家能看到的结果、准备修改的模块、验收方法。只长期保留 `main`，历史版本用 Git 标签固定。日常维护默认在 `main` 工作。多人协作或大型重构可用临时分支，合并后核对独有提交，按授权清理。尊重当前任务指定的分支与范围。
- 不因能访问仓库就代替用户提交、推送、合并、部署或邀请同学。按任务授权执行。用户只要求改代码时完成开发、验证和说明，保留修改供审查。

## 开发时

- 运行、构建及测试命令通常在 `game/` 下执行。优先保留现有结构和依赖。修改玩法要核对任务进入、退出和存档。改显示或输入要检查桌面与触控。
- 修地图要区分实景依据和玩法推断。同步检查可见模型、碰撞、路网、楼层、快速旅行和摄影机位。涉及位置的实质变化须在[校核记录](game/地图校核.md)写来源、日期或未核实项。
- 不提交密钥、本地环境配置、原始参考影像、依赖、生成包、调试截图或其他项目内容。新增可分发资源应记录来源与许可。避免无关的全文件格式化、删除、历史改写和强制推送。

## 每次提交前都要做

1. **先测试**。代码改动至少在 `game/` 运行 `npm run verify`，并做相关专项验证。把命令、实际通过或失败、未测范围及原因写清。失败要排查，不得虚报通过。
2. **按路径核对**。仅暂存本次修改。在根目录看 `git diff --cached --name-status`、`git diff --cached` 和 `git diff --cached --check`。若暂存区混有别人的改动，先解决范围问题。
3. **先向用户交代完整改动**。用中文写目的、文件及行为变化、测试证据、已知风险和回退方法。指出 AI 做的决定和未验证项。在聊天里提交前展示，写入本次 Git 提交正文，发 PR 时同步填写。不要用“优化了代码”等笼统表述。
4. **检查说明**。从根目录运行 `node game/tools/commit-note.mjs draft`，编辑它打印的草稿，执行 `node game/tools/commit-note.mjs check`。本次新增、修改、删除和改名都要说明。暂存区变化后重新生成核对。示例和字段见 [AI 开发指南](docs/ai-development.md)。不要用 `--no-verify` 绕过。
5. **仅按授权交付**。确认当前分支与远端，按检查过的正文提交。完成后报告分支、提交编号、测试和剩余风险。有推送授权时核对远端编号并附链接。未提交或未推送时明确写出当前状态。

这些规则描述如何开展工作，不构成对 Git 写操作或外部发布的授权。

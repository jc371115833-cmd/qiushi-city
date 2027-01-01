# GTA：求是之城 · AI 开发约定

本约定适用于整个仓库。新会话先读[项目首页](README.md)、[协作流程](CONTRIBUTING.md)和 [AI 交接与提交](docs/how-to/develop-with-ai.md)。再从[症状索引](docs/README.md#从症状找到代码)定位模块和最小复测。以用户本轮要求和可复现结果确认任务范围。

## 动手前

在仓库根目录核对基准。包内版本可能对应多个快照，`git diff` 也不会列出未跟踪的文件。

```sh
git rev-parse --show-toplevel
git status --short --branch
git log -1 --oneline --decorate
git describe --tags --always --dirty
git diff --stat
git diff --cached --name-status
git ls-files --others --exclude-standard
```

- 遇到重叠文件，分别读 `git diff -- <路径>` 和 `git diff --cached -- <路径>`，保留同学的工作。只有源码 ZIP 时记录下载来源和版本。
- 先说明问题、玩家或开发者能看到的结果、拟改模块与验收方法。只长期保留 `main`，历史版本用标签固定。当前 `main` 受保护。按[协作流程](CONTRIBUTING.md#分工与分支)从最新主线建立临时分支，经 PR 和必需检查合入。尊重当前任务的分支与范围。
- 按授权分别处理提交、推送、合并、部署和邀请协作者。只要求开发时，完成修改、验证和说明，保留工作区供审查。打包不会自动发布。

## 开发时

- 这是单人静态网页游戏。先按[七校交接](docs/README.md#七校交接)找到对应校区的说明。在 `game/` 目录执行[首次启动](docs/tutorials/getting-started.md)和 npm 命令。网页包包含登记的所有校区，离线单文件只含玉泉。可选的[统计服务](deploy/analytics/)独立部署，统计不可用时也应能玩。
- [areas.json](game/areas.json) 决定公开入口、旅行落点和载具。校区目录由 [campuses.ts](game/gameplay/campuses.ts) 读取，共享会话由 [createSession](game/ui/session/index.ts) 组装。新增区域先按[接入步骤](docs/how-to/add-area.md)在名单外预览。校区之间不导入彼此的代码、素材和类型。按[依赖规则](docs/explanation/architecture.md)从校区入口向下使用 `ui`、`gameplay`、`engine`、`platform`、`assets`，共享代码不得导入校区。改公共层或构建时跨区复测，并验证离线玉泉。
- 先从[世界手册](game/ui/world.ts)、[档案](game/gameplay/profile.ts)、[旅行](game/gameplay/travel.ts)定位共用行为，再查区域接线。舟山、西溪、华家池和义乌使用[漫游入口](game/ui/roaming/play.js)，西溪和华家池共用[手记入口](game/ui/notebook/play.js)。修改共享流程时用[原四校旅行](game/tests/world-trip.mjs)和[七校往返](game/tests/campus-exchange.mjs)核对角色、天气、存档、双语与七校拼景。
- 普通漫游使用[共享动作表](game/engine/controls.ts)和[操控约定](docs/explanation/architecture.md#七校操作约定)。校区只在明确进入特色活动时接管必要按键，退出后还原。改公共操作在 `game/` 下跑 `node tests/campus-controls.mjs`。
- [工坊](docs/how-to/workshop.md)是网页可选内容。查[模块目录](game/gameplay/workshop/catalog.json)、[本机缓存](game/platform/workshop/)与[界面](game/ui/workshop/)。核对未安装、禁用、启用和旧档回退。改机甲另跑 `node tests/lingxiao.mjs` 和 `node tests/lingxiao.mjs --touch`。
- 角色问题先区分[档案、启用状态和实际穿搭](docs/how-to/gameplay.md#修改角色与菜单)。本机预览可使用用户私有文件。公开构建、选角图、测试截图和文档只用[可分发素材](docs/how-to/workshop.md#本机预览与公开资源)。保留原存档编号和作者署名。
- 改进度或收集项前查[存档兼容](docs/reference/codebase.md#存档兼容)，保留已有标识与读取旧档的能力。改玩法核对进入、退出和存档。改显示或输入核对桌面与触控。
- 改地图要区分实景依据与玩法推断。同步检查可见模型、碰撞、路网、楼层、快速旅行和摄影机位。涉及位置的实质变化须按[校核模板](docs/map/README.md#校核记录模板)更新对应分册，写明来源、日期和未核实项。
- 优先保留现有结构和依赖。避免无关的全文件格式化、删除、历史改写和强制推送。不提交密钥、环境配置、原始参考影像、依赖、生成包、调试截图或其他项目内容。新增可分发资源同步[素材清单](docs/reference/assets.md)和所在区域的 `NOTICE.txt`，公共署名见 [game/NOTICE.txt](game/NOTICE.txt)，遵循[许可](LICENSE)。安全问题按[私下报告流程](SECURITY.md)处理。

## 每次提交前都要做

1. **先验证**。代码改动至少在 `game/` 运行 `npm run verify` 并做[相关专项](docs/how-to/testing.md)。纯文档修改执行[文档检查](docs/README.md#维护这套文档)。验收发行候选版用 `npm run release` 重建并[实测网页 ZIP 与离线玉泉](docs/how-to/testing.md#交付包与七校旅行)。排查失败，写清实际结果、未测项与原因。
2. **按路径核对**。有提交授权时仅暂存本次修改。在根目录检查 `git diff --cached --name-status`、`git diff --cached` 和 `git diff --cached --check`。若混有他人改动，先解决范围问题。
3. **写好说明**。运行 `node game/tools/commit-note.mjs draft`，编辑打印的草稿。按[示例](docs/how-to/develop-with-ai.md#一个合格的提交)用中文写目的、逐文件行为变化、测试证据、风险与回退，指出 AI 决定和未验证项。覆盖新增、修改、删除和改名。
4. **先展示再提交**。运行 `node game/tools/commit-note.mjs check`。暂存区变化后重新生成并核对，不用 `--no-verify` 绕过。提交前在聊天里展示完整说明。确认分支和远端后，以同一份说明作为 Git 提交正文，发 PR 时同步填写。
5. **交接**。按[交接模板](docs/how-to/develop-with-ai.md#交给下一个会话)报告分支、提交号、验证和剩余风险。已推送时核对远端编号并附链接。未提交或未推送时明确写出状态。

本约定不构成对 Git 写操作或外部发布的授权。

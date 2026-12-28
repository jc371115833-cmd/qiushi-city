# 一起开发 GTA：求是之城

[仓库首页](README.md) · [开发指南](docs/reference/codebase.md) · [AI 提交说明](docs/how-to/develop-with-ai.md) · [测试指南](docs/how-to/testing.md)

## 分工与分支

欢迎提交地图校核、玩法修复、性能改进、无障碍体验和文档更正。请先阅读[社区约定](CODE_OF_CONDUCT.md)。发现安全问题请按[安全报告流程](SECURITY.md)私下联系。

### 第一次贡献

浏览、克隆和本地运行无需写入权限。要提交修改，可在[项目首页](https://github.com/jc371115833-cmd/qiushi-city)点击 **Fork**。下面的 `YOUR-ACCOUNT` 换成你的 GitHub 用户名。

```sh
git clone https://github.com/YOUR-ACCOUNT/qiushi-city.git
cd qiushi-city
git remote add upstream https://github.com/jc371115833-cmd/qiushi-city.git
git remote
git fetch upstream --tags
```

以下示例中 `origin` 是你自己的 Fork，`upstream` 是主仓库。直接在主仓库协作的维护者可以在同步命令中把 `upstream` 换成 `origin`。不要在聊天、远端地址或仓库里粘贴个人访问令牌。

### 开始一项修改

较大的改动先查 [Issues](https://github.com/jc371115833-cmd/qiushi-city/issues) 和[已有 PR](https://github.com/jc371115833-cmd/qiushi-city/pulls)，标清地点、期望行为和复现方法。小范围纠错可直接提交 PR。改地标时约定好谁维护坐标、谁维护模型，并在同一个 PR 中验证结果。

仓库只长期保留 `main`。历史版本用[标签](CHANGELOG.md)固定。维护者日常在更新后的 `main` 工作。外部贡献者在自己的 Fork 建临时分支，向上游 `main` 提交 PR。需要多人并行或大型重构时也可以建临时分支。

先[确认任务基线](docs/tutorials/getting-started.md#确认手上的版本)。有未完成工作时，先协调或使用单独工作树。下面是外部贡献者修复坡道的示例，从仓库根目录执行。维护者直接在主分支工作时跳过 `git switch -c` 一行。

```sh
git rev-parse --show-toplevel
git status --short --branch
git diff --stat
git diff --cached --name-status
git switch main
git pull --ff-only upstream main
git switch -c fix/terrace-landing
cd game
npm ci
npm run dev
```

- 开 PR 前用 `git diff --stat upstream/main...HEAD` 确认差异只含本次修改。一个临时分支解决一个问题。分支名可用 `feat/`、`fix/`、`perf/`、`docs/`、`test/`。尽量把资源、代码和对应测试放在同一个可运行的改动里。
- 不在共享分支改写历史。合并前若主线变化，先在本地取回变化，处理冲突，重跑相应测试。不要清空同学的暂存区。
- 引入新依赖先说明用途、体积和替代方案，同时提交 `package.json` 与锁文件。不要把 `node_modules`、`dist`、`release`、`reference`、`artifacts`、本地存档、口令或构建成品放进提交。

## 代码和素材

- 原创代码和配套文档按 [MIT](LICENSE) 贡献。请确认你有权这样提交。新增素材列明来源、作者、许可和修改方式，按[素材清单](docs/reference/assets.md)更新游戏内外署名。地理数据库沿用 ODbL 1.0。
- 请保持现有 TypeScript 风格、小范围改动和相对路径的大小写。运行环境见 [.nvmrc](.nvmrc)。游戏依赖由 `game/package-lock.json` 固定，标记 `private` 用来防止误发到 npm。
- 复现地图问题时优先提供游戏内截图、文字描述或公开资料链接。不要上传原始街景、可识别的个人影像、账号信息、存档或位置元数据。

## 验证与提交

代码改动在 `game/` 执行 `npm run verify`，再按[测试指南](docs/how-to/testing.md)补充实测。文档修改按[文档维护约定](docs/README.md#维护这套文档)核对命令与链接，说明省略了哪些测试。需要 AI 协助时从 [AGENTS.md](AGENTS.md) 开始，要求 AI 在提交前汇报完整差异。

先在仓库根用 `git status --short` 检查新增和删除的文件。下列命令从仓库根目录执行，示例路径请替换成你实际改过的文件。脚本使用 Node.js 标准库。

```sh
git add -- game/src/world/grades.ts game/tests/grades.test.ts
git diff --cached --name-status
git diff --cached
git diff --cached --check
node game/tools/commit-note.mjs draft
```

打开最后一条命令打印的文件，填好目的、每项更改、实际验证、风险与回退，并标明使用的 AI 工具，纯人工填写 `AI-Assisted: none`。草稿留在 Git 元数据目录中。完成后先检查，再提交。

```sh
node game/tools/commit-note.mjs check
git commit -F "$(node game/tools/commit-note.mjs path)"
git show --stat --oneline HEAD
```

确认有推送权限、目标仓库和分支正确后，执行 `git push -u origin HEAD`。

**可选的本地拦截**　读完 [.githooks/commit-msg](.githooks/commit-msg) 和[检查脚本](game/tools/commit-note.mjs)后，先查 `git config --show-origin --get core.hooksPath` 和 `.git/hooks/` 中是否已有自定义钩子。没有时可运行 `git config --local core.hooksPath .githooks`。已有钩子时将检查命令接入现有流程，避免覆盖同学的配置。克隆代码本身不会启用钩子。只在自己启用过且没有后续自定义设置时，用 `git config --local --unset core.hooksPath` 撤回。无需修改全局 Git 设置。

## 发起 Pull Request

向 `main` 提交 PR 或向 `main` 推送时，[校园游戏检查](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml)会核对每个新增非合并提交的正文与路径，并重新安装、构建、跑测试、打包。打开 PR 的 Checks 查看失败步骤。若说明校验失败，先核对日志中的提交编号与漏写路径。请在推送前检查每个本地提交，避免需要重做共享历史。

1. 从你的任务分支向 `jc371115833-cmd/qiushi-city` 的 `main` 发起 PR，使用 [PR 模板](.github/pull_request_template.md)。说明解决的问题，关联 Issue，填写改前、改后、复现与验收步骤。界面或地图变化附相同机位和视口的前后截图，去掉身份信息。
2. 请另一位同学读关键差异并实际走一次用户路径。重点确认键鼠和触控、镜头、碰撞、存档及异常退出。检查通过也需要人工判断内容是否真实。
3. 处理反馈后再合并，保留可追溯的说明。若压缩提交，合并说明应覆盖整个 PR 的文件和验证。发现回归时从主线建修复分支，确认工作区干净后，对普通提交执行 `git revert --no-commit <SHA>`。检查反向差异，补上回归用例，按上文重新测试、核对暂存内容、生成说明并提交。撤销合并提交时先与维护者确认要保留的父提交。
4. 合并后核对改动已进入 `main`，没有遗漏独有提交，再清理本人用过的本地和远端临时分支。不要删除其他人的未合并工作。
5. 里程碑版本用 `v主版本.次版本.修订号` 格式的附注标签固定，汇总到 [CHANGELOG.md](CHANGELOG.md)。打包只生成本地文件。部署、公开发布、仓库可见性变更与邀请协作者由负责人另行决定。

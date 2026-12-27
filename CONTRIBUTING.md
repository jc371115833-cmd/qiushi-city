# 一起开发 GTA：求是之城

[仓库首页](README.md) · [开发指南](docs/development.md) · [AI 提交说明](docs/ai-development.md) · [测试指南](docs/testing.md)

## 分工与分支

这是私有仓库。先让仓库所有者邀请你的 GitHub 账号，接受邀请后再克隆。网页能打开仓库而命令行提示找不到时，确认 Git 客户端使用的账号也获得了权限。不要在聊天、远端地址或仓库里粘贴个人访问令牌。

先在 [Issues](https://github.com/jc371115833-cmd/qiushi-city/issues) 写一件可以验收的事，标清地点、期望行为和复现方法。认领前看有没有同学在改同一块。改地标时约定好谁维护坐标、谁维护模型，并在同一个 PR 中验证结果。

从仓库根目录开始。先确认当前目录、分支和已有改动。如果有未完成工作，先协调或使用单独工作树。下面以修复某处坡道为例。

```sh
git rev-parse --show-toplevel
git status --short --branch
git diff --stat
git diff --cached --name-status
git switch main
git pull --ff-only origin main
git switch -c fix/terrace-landing
cd game
npm ci
npm run dev
```

- 一个分支解决一个问题。分支名可用 `feat/`、`fix/`、`perf/`、`docs/`、`test/`。尽量把资源、代码和对应测试放在同一个可运行的改动里。
- 不在共享分支改写历史。合并前若主线变化，先在本地取回变化，处理冲突，重跑相应测试。不要清空同学的暂存区。
- 引入新依赖先说明用途、体积和替代方案，同时提交 `package.json` 与锁文件。不要把 `node_modules`、`dist`、`reference`、`artifacts`、本地存档、口令或构建成品放进提交。

## 验证与提交

代码改动在 `game/` 执行 `npm run verify`，再按[测试指南](docs/testing.md)补充实测。纯文档修改核对命令与链接，说明省略了哪些测试。需要 AI 协助时从 [AGENTS.md](AGENTS.md) 开始，要求 AI 在提交前汇报完整差异。

下列命令从仓库根目录执行，示例路径请替换成你实际改过的文件。脚本使用 Node.js 标准库。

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
git push -u origin HEAD
```

**可选的本地拦截**　读完 [.githooks/commit-msg](.githooks/commit-msg) 和[检查脚本](game/tools/commit-note.mjs)后，先查 `git config --show-origin --get core.hooksPath` 和 `.git/hooks/` 中是否已有自定义钩子。没有时可运行 `git config --local core.hooksPath .githooks`。已有钩子时将检查命令接入现有流程，避免覆盖同学的配置。克隆代码本身不会启用钩子。只在自己启用过且没有后续自定义设置时，用 `git config --local --unset core.hooksPath` 撤回。无需修改全局 Git 设置。

## 发起 Pull Request

向 `main` 提交 PR 或向 `main` 推送时，[校园游戏检查](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml)会核对每个新增非合并提交的正文与路径，并重新安装、构建、跑测试、打包。打开 PR 的 Checks 查看失败步骤。若说明校验失败，先核对日志中的提交编号与漏写路径。请在推送前检查每个本地提交，避免需要重做共享历史。

1. 以 `main` 为目标分支，使用 [PR 模板](.github/pull_request_template.md)。说明解决的问题，关联 Issue，填写改前、改后、复现与验收步骤。界面或地图变化附相同机位和视口的前后截图，去掉身份信息。
2. 请另一位同学读关键差异并实际走一次用户路径。重点确认键鼠和触控、镜头、碰撞、存档及异常退出。检查通过也需要人工判断内容是否真实。
3. 处理反馈后再合并，保留可追溯的说明。若压缩提交，合并说明应覆盖整个 PR 的文件和验证。发现回归时从主线建修复分支，使用 `git revert` 产生可评审的反向提交，并补上回归用例。
4. 里程碑版本汇总到 [CHANGELOG.md](CHANGELOG.md)。打包只生成本地文件。部署、公开发布、仓库可见性变更与邀请协作者由负责人另行决定。

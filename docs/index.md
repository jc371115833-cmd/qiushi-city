# 项目交接入口

[游戏首页](../README.md) · [玩家指南](play.md) · [版本记录](../CHANGELOG.md)

## 接手前五分钟

1. 打开 [AGENTS.md](../AGENTS.md)、[协作流程](../CONTRIBUTING.md)和 [AI 指南](ai-development.md)，在仓库根确认当前分支、工作区和暂存区。跨会话交接以 Git 里的代码和记录为准。
2. 用 [Node.js 24](../.nvmrc)。从根目录进入 `game/`，首次运行 `npm ci` 和 `npm run dev`。使用终端给出的地址。运行只需入库的地图、音频、贴图与字体，无需地图密钥或原始影像。
3. 从正门按 F 骑车，按 M 搜一个地点，按 J 开始一项委托，再按 Esc 返回。调试时在本机开发地址后加 `?inspect`，可在控制台查看 `window.client.g`。生产包不暴露此对象。
4. 读下表中对应的代码和测试。写清期望行为，先复现，再改动。代码提交前在 `game/` 跑 `npm run verify` 及相关专项。
5. 回到根目录检查暂存差异并生成提交说明。报告做了什么、怎么验证、还有哪些估算和没测到的设备。提交、推送、合并和部署均按授权范围执行。

安装 Git 和 Node.js 后，可直接克隆主仓库。准备发 PR 的外部贡献者请先按[协作流程](../CONTRIBUTING.md)建立自己的 Fork。已有项目时略过克隆。在 Windows PowerShell 可以将 `npm` 写成 `npm.cmd`。

```sh
git clone https://github.com/jc371115833-cmd/qiushi-city.git
cd qiushi-city/game
npm ci
npm run dev
```

## 当前版本

**GTA：求是之城** 以玉泉为主地图，单人运行，浏览器本地存档。当前重点是用可核实的资料校准地图、地形、建筑和实际通行。紫金港、西湖与杭州市区没有作为完整可游玩地图交付。服务端、联机、线上发布均不属于运行游戏的前置条件。

| 任务 | 先看 | 验收 |
| --- | --- | --- |
| 找到源码入口、玩法循环和存档 | [开发指南](development.md) · [启动入口](../game/src/main.ts) · [游戏状态](../game/src/game.ts) | [测试指南](testing.md) |
| 调整校门、楼梯、店面或操场 | [地图校核](../game/地图校核.md) · [空间数据与碰撞](../game/src/world/) · [场景模型](../game/src/art/) | 实走、快旅、拍照、楼层、天气和导航 |
| 改成就或读写旧档 | [进度规则](../game/src/progress.ts) · [存档](../game/src/save.ts) | [成就](../game/tests/progress.test.ts) · [兼容](../game/tests/save.test.ts) · `storage` |
| 改委托、道具、车辆和追逐 | [委托定义](../game/src/content.ts) · [活动](../game/src/activities/) · [模拟](../game/src/simulation/) | [无渲染测试](../game/tests/)和浏览器专项 |
| 改镜头、触屏、音效、界面 | [客户端](../game/src/client/) · [视口与触点](../game/src/client/viewport.ts) · [界面](../game/src/ui/) | `smoke touch landscape weather`，保存照片 |
| 加资源或核对数据来源 | [素材与署名](assets.md) · [地图分册](map/) | 素材可分发，成品内保留署名 |
| 做版本、交付给服主 | [发布包与回退](deployment.md) · [工作流](../.github/workflows/verify.yml) | 离线单文件和子目录 ZIP 实测 |
| 交给下一位同学或 AI | [AI 提交与交接](ai-development.md) · [PR 模板](../.github/pull_request_template.md) | 暂存路径和说明一一对应 |

## 分支与版本

- `main` 是当前协作基线。[1.1.0](https://github.com/jc371115833-cmd/qiushi-city/tree/release/v1.1.0) 保留最初试玩版。修复问题时从 `main` 开分支，重现旧问题时才选历史版本。变化见[版本记录](../CHANGELOG.md)。
- [MIT](../LICENSE) 适用于原创代码和配套文档。地理数据、素材、字体和依赖分别见[资源清单](assets.md)。改资源时同步核对 [NOTICE.txt](../game/NOTICE.txt)。
- [社区约定](../CODE_OF_CONDUCT.md)和[安全报告](../SECURITY.md)适用于所有贡献者。只需普通 Git 与 npm 工具。CI 无需部署凭据。

## 仍需人工核实

- 地图分册中注明的推定门位、楼层、尺寸和营业状态需要同学带日期与方位的现场反馈。
- 浏览器自动化用 Chromium 系列的模拟触屏。真实手机的内存、发热、浏览器下载行为和长时帧率需要真机复查。
- [项目版本](../game/package.json)决定当前构建的版本号。验收记录应写明具体提交，避免把 `main` 的后续改动误认为这一次的版本。

# 第一次运行游戏并验证地图搜索

[文档首页](../README.md) · [协作流程](../../CONTRIBUTING.md) · [测试与排障](../how-to/testing.md)

这次练习从正大门出发，验证「古茗」能否找到正确店铺，再用自动测试检查同一条搜索路径。全程无需改动地图、生成资源或提交代码。

## 确认手上的版本

准备 Git、[Node.js 24](../../.nvmrc) 和支持 WebGL 2 的浏览器。下载源码见[快速开始](../../README.md#快速开始)。使用 Git 时在仓库根目录执行下列只读命令。

```sh
git status --short --branch
git log -1 --oneline --decorate
git describe --tags --always --dirty
```

记下当前分支、提交号和已有改动。统计脚本依赖 Node 的内置 SQLite，先用 `node --version` 核对本机版本。仅有源码 ZIP 时记录下载来源及标签或提交号。需要复现某个旧包可[单独检出对应标签](../how-to/deploy.md#选择源码)。正在接手同学的工作时，保留当前工作区。AI 助手先按 [AGENTS.md](../../AGENTS.md) 检查任务边界。

## 启动玉泉

从仓库根进入 `game/`。首次安装或锁文件改变时执行 `npm ci`，它会重新安装本目录的依赖。Windows PowerShell 可用 `npm.cmd` 和 `npx.cmd`。

```sh
cd game
npm ci
npm run dev
```

保持终端运行，打开它打印的本机地址。地图、字体和音频已经随源码提供，统计默认关闭，常规开发无需地图密钥、Python、Docker 或后台服务。出现载入问题时先看[排障步骤](../how-to/testing.md)。

## 验证一条用户路径

1. 点击「进入校园」。按 F 骑上正门口的小电驴，确认界面出现速度信息。
2. 按 M 打开地图，再按 `/` 聚焦搜索。保持在正大门附近，输入「古茗」。第一项应为永谦对面、启园店右侧的「古茗」（地点 69），还会列出「古茗 · 玉泉北门店」（地点 78）。按 Enter 选中首项，搜索框收起。确认只出现目的地预览，角色仍在原处。看清地图位置后按 Esc 返回，确认还能控制角色。
3. 按 J 打开委托，选择「早八，林荫道见」并接受。按 Esc，选择「离开委托」。确认可以继续自由探索。
4. 在本机开发地址后加 `?inspect` 重新打开，在浏览器控制台查看 `window.client.g` 和 `window.client.frameRate()`。它们分别提供当前游戏状态和渲染统计，生产包关闭此入口。

## 从玉泉去舟山

按 K 选一张脸和一套衣服，应用后按 Esc。按 Y 选择「舟山 · 皮划艇码头」，确认出发，按 F 上艇，再按 F 返岸。按 Y 去西溪或华家池，按 J 开始校园手记。选「之江 · 钟楼」，按 J 查看校时路线，再去「义乌 · 国际迎新广场」与小义交谈。切回玉泉，确认角色和成绩都在。如果专门开发舟山，也可运行 `npm run dev -- --area zhoushan`，打开带 `/zhoushan/` 的地址。开发西溪、华家池、之江或义乌时，把最后一个参数换成 `xixi`、`huajiachi`、`zhijiang` 或 `yiwu`。同源下人物与偏好共享，各校区分别读写地图进度，使用另一个端口时会看到新的存档。

## 对照源码和测试

在第二个终端进入 `game/`，先运行搜索测试。第一条仅检查搜索逻辑，第二条自动启动单独的测试页面，实际选点、查找、导航和传送。

```sh
npx tsx --test areas/yuquan/tests/directory.test.ts
npm run test:browser -- finder
```

[搜索测试](../../game/areas/yuquan/tests/directory.test.ts) 在原点附近断言「古茗」优先命中地点 69。匹配分相同时按距离排序，站在北门店旁再搜时，78 会排在前面。[浏览器专项](../../game/areas/yuquan/tools/qa/finder-check.mjs) 成功时会看到 `PASS yuquan:finder`。若缺浏览器，按[浏览器实测](../how-to/testing.md#浏览器实测)准备环境。停止开发服务可回到第一个终端按 Ctrl+C。

**下一步**　若结果错误，从[地名与别名](../../game/areas/yuquan/src/navigation/directory.ts)查搜索排序，从[地点数据](../../game/areas/yuquan/src/world/places.ts)查实际落点。结果正确但按键或列表异常时查[搜索界面](../../game/areas/yuquan/src/ui/finder.ts)。先补一条能复现问题的断言，再按[修改地图](../how-to/modify-map.md)和[贡献流程](../../CONTRIBUTING.md#验证与提交)完成验证。

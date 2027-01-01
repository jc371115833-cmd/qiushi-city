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

## 启动七校网页版

从仓库根进入 `game/`。首次安装或锁文件改变时执行 `npm ci`，它会重新安装本目录的依赖。Windows PowerShell 可用 `npm.cmd` 和 `npx.cmd`。

```sh
cd game
npm ci
npm run dev
```

保持终端运行，打开它打印的本机地址。地图、字体和音频已经随源码提供，统计默认关闭，常规开发无需地图密钥、Python、Docker 或后台服务。出现载入问题时先看[排障步骤](../how-to/testing.md)。

`npm run dev` 和 Windows 启动脚本默认监听 `127.0.0.1`。有完整的[本机角色包](../how-to/workshop.md#本机预览与公开资源)时，开发服务会自动使用私有造型。录制公开素材前先执行 `npm run build`，再用 `npm run preview` 打开正式构建。

## 验证一条用户路径

1. 点击「进入校园」。按 F 骑上正门口的小电驴，确认界面出现速度信息。
2. 按 M 打开地图，再按 `/` 聚焦搜索。保持在正大门附近，输入「古茗」。第一项应为永谦对面、启园店右侧的「古茗」（地点 69），还会列出「古茗 · 玉泉北门店」（地点 78）。按 Enter 选中首项，搜索框收起。确认只出现目的地预览，角色仍在原处。看清地图位置后按 Esc 返回，确认还能控制角色。
3. 按 J 打开委托，选择「早八，林荫道见」并接受。按 Esc，选择「离开委托」。确认可以继续自由探索。
4. 在本机开发地址后加 `?inspect` 重新打开，在浏览器控制台查看 `window.client.g` 和 `window.client.frameRate()`。它们分别提供当前游戏状态和渲染统计，生产包关闭此入口。

## 验证跨校旅行

1. 在玉泉按 K 选一张脸和一套衣服，点「保存形象」。回到漫游后按 Y 选择「舟山 · 皮划艇码头」，确认出发。到站后按 F 上艇，再按 F 回到岸上。
2. 按 Y 去西溪的世纪之光、华家池的植物园。在两校分别按 J 打开拾遗和寻荷手记，按 Esc 收起。
3. 到「之江 · 钟楼」查看校时路线，再到义乌国际迎新广场找小义。选「海宁 · 启尔桥」，确认能步行到桥面并打开灯影任务。
4. 回到玉泉，按 K 核对角色，打开「履历」核对足迹。若进度意外重置，先查地址的协议、主机和端口是否一致。不要清空自己的旧存档来排查。

只改一个校区时，在 `game/` 运行 `npm run dev -- --area haining --open` 可从海宁开始。把 `haining` 换成[七校交接表](../README.md#七校交接)里的其他 ID 即可切换入口。跨校到站的名称和位置来自[校区目录](../../game/areas.json)。

## 对照源码和测试

在第二个终端进入 `game/`，先检查七校的落点和存档，再验证刚才走过的玉泉搜索路线。最后一条命令会启动独立的浏览器并实际选点、导航和传送。

```sh
node --import tsx --test tests/campuses.test.ts tests/campus-session.test.ts
node --import tsx --test areas/yuquan/tests/directory.test.ts
npm run test:browser -- yuquan:finder
```

[搜索测试](../../game/areas/yuquan/tests/directory.test.ts) 在原点附近断言「古茗」优先命中地点 69。匹配分相同时按距离排序，站在北门店旁再搜时，78 会排在前面。[浏览器专项](../../game/areas/yuquan/tools/qa/finder-check.mjs) 成功时会看到 `PASS yuquan:finder`。若缺浏览器，按[浏览器实测](../how-to/testing.md#浏览器实测)准备环境。停止开发服务可回到第一个终端按 Ctrl+C。

**下一步**　若结果错误，从[地名与别名](../../game/areas/yuquan/src/navigation/directory.ts)查搜索排序，从[地点数据](../../game/areas/yuquan/src/world/places.ts)查实际落点。结果正确但按键或列表异常时查[搜索界面](../../game/areas/yuquan/src/ui/finder.ts)。先补一条能复现问题的断言，再按[修改地图](../how-to/modify-map.md)和[贡献流程](../../CONTRIBUTING.md#验证与提交)完成验证。

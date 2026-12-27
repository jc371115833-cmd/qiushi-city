# GTA：求是之城

[![单人试玩版 v1.1.0](docs/images/version.svg)](CHANGELOG.md)
[![校园游戏检查](docs/images/checks.svg)](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml)
[![TypeScript](docs/images/typescript.svg)](game/tsconfig.json)
[![Three.js](docs/images/three.svg)](game/package.json)

**浙江大学玉泉校区 · 3D 开放世界网页游戏**

骑上正门口的薄荷色小电驴，沿林荫道去赶早八。下课后从图书馆踩长板一路滑回校门，顺手捡回老师散落的 17 页讲义。天黑前，记得接上同学去永谦看毕业烟花。

[快速开始](#快速开始) · [玩法指南](docs/play.md) · [打包部署](docs/deployment.md) · [开发文档](docs/index.md) · [参与贡献](CONTRIBUTING.md)

![GTA：求是之城实机画面，浙江大学玉泉校区正大门](docs/images/yuquan.jpg)

## 在玉泉，放学后做什么？

| ![求是北路长板下坡](docs/images/downhill.jpg) | ![林荫道第一人称驾驶](docs/images/driving.jpg) |
| :---: | :---: |
| **老师说最后一页** · 下坡换道，跳起来接讲义 | **第一人称驾驶** · 跟着仪表导航穿过林荫道 |
| ![玉泉田径场终点线](docs/images/track.jpg) | ![永谦剧场的校园乐队](docs/images/theatre.jpg) |
| **课后操场** · 绕跑道一圈，上主席台歇会儿 | **永谦剧场** · 上台合奏《散场前再来一首》 |

- **认路**　149 个地点、7 处校门和一整片有坡度的校园。搜「怡膳堂」走外梯上二楼，或跟着导航骑到老和山脚，再下车爬 719 阶。
- **接活**　开叉车给师兄码货，骑单车冲教七，撞翻路锥再甩开巡逻车。8 种载具、13 项委托，完成 5 项不同的常规委托即可解锁毕业巡游。
- **留念**　找到 8 只校园猫，收集 30 枚纪念章，在 35 个取景点拍明信片。成绩卡、演出票和毕业合影都能保存到本机。

## 快速开始

已有试玩链接，用支持 **WebGL 2** 的浏览器打开即可。拿到单文件版，可以在电脑上直接打开 `求是之城-双击游玩.html`。

从源码运行需要 **Node.js 24** 和仓库读取权限。

```sh
git clone https://github.com/jc371115833-cmd/qiushi-city.git
cd qiushi-city/game
npm ci
npm run dev
```

打开终端显示的本机地址，点击「进入校园」。当前版本为单人游戏，进度自动保存在当前浏览器。

| 移动 | 互动 | 上下车 | 地图 | 委托 | 拍照 | 帮助 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `WASD` | `E` | `F` | `M` | `J` | `P` | `H` |

**手机默认横屏**。点「横屏进入校园」，将手机向左横放。左手推摇杆移动，右手拖动视角。想竖着玩可以点标题页右上角的「竖屏玩」。更多操作与推荐路线见[玩家指南](docs/play.md)。

## 测试与打包

在 `game/` 目录执行。浏览器测试需要 Chromium 或 Windows 上的 Edge。

| 命令 | 用途 |
| --- | --- |
| `npm run verify` | 项目检查、类型检查、生产构建、模拟测试与导航检查 |
| `npm run test:browser` | 实测键鼠、触控、横屏切换、全部委托和毕业合影 |
| `npm run release` | 生成并验证网页包与断网可玩的单文件版 |

成品在仓库根目录。解压 `求是之城-网页包.zip` 即可用于静态站点，详见[部署与回退](docs/deployment.md)。

## 一起完善玉泉

熟悉校园的同学可以[反馈地标偏差](https://github.com/jc371115833-cmd/qiushi-city/issues/new?template=map.md)，注明站在哪里、朝哪个方向看、哪处与现实不同。开发前请阅读[协作流程](CONTRIBUTING.md)。使用 AI 开发时从 [AGENTS.md](AGENTS.md) 开始。

[代码结构](docs/development.md) · [测试指南](docs/testing.md) · [地图校核](game/地图校核.md) · [版本记录](CHANGELOG.md)

---

独立制作的非官方校园游戏。人物和剧情为虚构，地图经游玩调整，仅供娱乐。地理数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。详见[素材与署名](docs/assets.md)。

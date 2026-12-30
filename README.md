# GTA：求是之城

[![单人试玩版 v2.1.0](docs/images/badges/version.svg)](CHANGELOG.md)
[![校园游戏检查](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml)
[![TypeScript](docs/images/badges/typescript.svg)](game/tsconfig.json)
[![Three.js](docs/images/badges/three.svg)](game/package.json)
[![代码许可 MIT](docs/images/badges/license.svg)](LICENSE)

**[▶ 在线试玩](https://qiushicity.huiniu.top/)** · 单人 3D 开放世界网页游戏 · v2.1.0 源码支持在玉泉、舟山、西溪、华家池之间旅行

骑上正门口的薄荷色小电驴，沿林荫道去赶早八。下课后从图书馆踩长板一路滑回校门，顺手捡回老师散落的 17 页讲义。天黑前，记得接上同学去永谦看毕业烟花。

[快速开始](#快速开始) · [玩法指南](docs/player/guide.md) · [打包部署](docs/how-to/deploy.md) · [文档中心](docs/README.md) · [参与贡献](CONTRIBUTING.md)

![GTA：求是之城实机画面，浙江大学玉泉校区正大门](docs/images/screenshots/yuquan.jpg)

## 在玉泉，放学后做什么？

从紫金港南大门背景的首页点「进入校园」。网页版的角色工坊默认展示羽澄，选好表情并调节强度后，可以穿着纸鹤邮差服进校。也可选择明远或书宁，两人也能选择表情和强度，各有一套按原画设计的发型与穿搭，可以拖动脸上的亮点，或用 36 项滑杆细调五官。网页版使用三维发束、独立眼球和跟随表情的脸部纹理。写实区的林川穿灰蓝宽松短袖和黑色长裤，苏禾穿白色长裙、盘低发髻。两人采用 Open Characters 大学生模型的身材比例。在展台点「双人同框」，可在林荫下对比全身、半身和侧脸特写。点击「360° 展台」自动旋转，可暂停并放大查看细节。默认的「人像」视角展示各自的神态，点「正面」可对比脸型。点「半身」查看领口、发型和配饰，切到「全身」看整体比例。可换回「校园装」，也可在「身形」页独立选择六种体型。确认后选校区。之后点大厅右上角的昵称，或在校内按 K 选「重新捏脸」。紫金港、之江、海宁在大厅提供场景预览，漫游地图尚未开放。另有独立的[海宁道路开发预览](game/areas/haining/README.md)，仅供地图校核。

选「玉泉校区」会来到玉泉正大门。可以直接自由探索，也可以接过「一封来信」、体验「校园一日」或开始骑行挑战。玉泉按 **9** 或点左上角的校园生活按钮切换，详见[校园生活](docs/player/guide.md#校园生活)。

在玉泉自由探索时，步行按 **8** 穿上「凌霄」，按住 **Q** 或鼠标左键蓄力，松开向训练靶发射脉冲。再按 **8** 起飞，空中按 **8** 自动降落卸甲。详见[凌霄机甲](docs/player/guide.md#凌霄机甲)。

| ![求是北路长板下坡](docs/images/screenshots/downhill.jpg) | ![林荫道第一人称驾驶](docs/images/screenshots/driving.jpg) |
| :---: | :---: |
| **老师说最后一页** · 下坡换道，跳起来接讲义 | **第一人称驾驶** · 跟着仪表导航穿过林荫道 |
| ![玉泉田径场终点线](docs/images/screenshots/track.jpg) | ![永谦剧场的校园乐队](docs/images/screenshots/theatre.jpg) |
| **课后操场** · 绕跑道一圈，上主席台歇会儿 | **永谦剧场** · 上台合奏《散场前再来一首》 |

- **认路**　152 个地点、7 处校门和一整片有坡度的校园。搜「怡膳堂」走外梯上二楼，或跟着导航骑到老和山脚，再下车爬 719 阶。
- **接活**　开叉车给师兄码货，骑单车冲教七，撞翻路锥再甩开巡逻车。8 种载具、14 项委托，完成 5 项不同的常规委托即可解锁毕业巡游。
- **留念**　找到 8 只校园猫，收集 30 枚纪念章，在 39 个取景点拍明信片。去教十一侧门拼一幅「玉泉记忆」，或从教十八起飞，把樱花、落日和雨夜校门拍成六格航拍照。

## 做一次四校信使

在玉泉按 `K` 换上求是蓝，完成一项委托，在「履历」盖下第一枚章。按 `Y` 直达舟山码头，完成「六门挑战」委托，再到西溪找回第一张诗笺、去华家池拍下第一只蜻蜓。每到一校都记得盖章。四站走完，履历里就会多一个「四校信使」。

同一个浏览器里，面容、穿搭、时间、天气和镜头偏好会跟着你走。到站步行，车船留在原校区。试试把时间调到黄昏，从玉泉的林荫路一路玩到海边。

## 去舟山划艇

[sadlywo](https://github.com/sadlywo) 贡献了[舟山校区](https://github.com/jc371115833-cmd/qiushi-city/pull/1)和后续的[迎新导览、跑车与地图更新](https://github.com/jc371115833-cmd/qiushi-city/pull/2)。启动本地游戏，或打开用这份源码构建的网页版。在玉泉标题页点右上角的「切换校区」，进入舟山，点「选择起点」，选「皮划艇码头」出发。按 `F` 上艇，按 `Q` 开始计时挑战，穿过湖上的六道浮标。上岸后可以去圆池馆看船模，或从南门走到东海实验室。

![舟山校区湖畔码头，橙色皮划艇前方的浮标赛道](docs/images/screenshots/zhoushan.jpg)

也可以从南门广场出发，找红衣志愿者小潮聊聊，或按 `J` 接取舟山委托。步行时按空格跳跃，沿中轴登上图书馆大台阶。想试驾五款原创跑车，按 `M` 选「找车」。夜里可以接「点亮灯塔」，从大学精神石旁徒步登上启真塔，在观景台按 `E` 点灯。详见[舟山校区操作指南](docs/player/guide.md#舟山校区)。

## 去西溪拾诗，去华家池寻荷

网页版可在校园大厅或标题页「切换校区」选择起点。游玩中按 `Y` 或打开地图选旅行。四个校区共用角色和画面偏好，分别保存本地进度。两本手记各自记录已过站点。单文件版仅含玉泉。

| 校区 | 第一站 | 带回一张明信片 |
| --- | --- | --- |
| [西溪](docs/player/guide.md#西溪校区) | 从天目山路南门向北走，找到「世纪之光」 | 按 `J` 接「拾遗」，沿路找回三张诗笺，在九宫格里连字成诗 |
| [华家池](docs/player/guide.md#华家池校区) | 从凯旋路西门出发，先到植物园 | 按 `J` 接「寻荷」，沿湖去紫藤长廊和和平岛，抓拍蜻蜓点水 |

想骑车或开车逛校园，按 `M` 选「找车」，到车旁按 `F`。按 `I` 查楼宇入口，按 `T` 调整时间、天气和按键方案。地图依据和估算范围见[西溪分册](docs/map/xixi.md)和[华家池分册](docs/map/huajiachi.md)。

## 快速开始

**[v2.1.0](CHANGELOG.md#210--四校导览) 统一了四校的标题、地图、游玩界面和暂停菜单。** [sadlywo 的第三次贡献](https://github.com/jc371115833-cmd/qiushi-city/pull/4)带来了西溪、华家池和舟山灯塔。线上版本以游戏内下载的 `YUQUAN.txt` 为准。

**直接游玩**　用支持 **WebGL 2** 的浏览器打开 [qiushicity.huiniu.top](https://qiushicity.huiniu.top/)，点击「进入校园」。进度保存在当前浏览器。拿到单文件版的同学也可在电脑上直接打开 `求是之城-双击游玩.html`。

线上版使用随机浏览器标识统计访问、游玩时长、委托和地标到访。可在标题页点击「匿名统计」关闭。存档和照片留在本机。详见[统计与隐私](docs/how-to/deploy.md#指标与隐私)。

**从源码启动**　安装 Git 和 [Node.js 24](https://nodejs.org/)，在终端运行以下命令。地图、模型和音频已随仓库提供。

```sh
git clone https://github.com/jc371115833-cmd/qiushi-city.git
cd qiushi-city/game
npm ci
npm run dev
```

以上命令克隆主分支 `main`。已有源码可以直接在 `game/` 目录运行最后两条命令。

打开终端显示的本机地址进入校园大厅。在地址后加 `?campus=yuquan` 可直达玉泉标题页，加 `zhoushan/`、`xixi/` 或 `huajiachi/` 可直达相应校区。本地与线上站点的存档相互独立。下表列出四区通用按键，`C` 切换镜头，`T` 可切到原分校键位。

| 移动 | 互动 | 上下车 | 地图 | 委托 | 拍照 | 帮助 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `WASD` 或方向键 | `E` | `F`（玉泉也可用 `0`） | `M` | `J` | `P` | `H` |

**电脑操作**　点击入校按钮会请求全屏，按 Esc 退出全屏。漫游中直接移动鼠标环视，按数字 1 左侧的反引号键锁定或释放鼠标。默认按 U 隐藏界面，E 互动，F 上下车。

**手机默认横屏**。进入玉泉前可以勾选「竖屏游玩」。左手推摇杆移动，右手拖动视角。更多操作与推荐路线见[玩家指南](docs/player/guide.md)。

## 测试与打包

在 `game/` 目录执行。浏览器测试需要 Chromium 或 Windows 上的 Edge。

| 命令 | 用途 |
| --- | --- |
| `npm run verify` | 文档、工具与统计服务测试、类型检查、生产构建、模拟测试与导航检查 |
| `npm run test:area -- zhoushan` | 只测舟山。可替换为 `yuquan`、`xixi` 或 `huajiachi` |
| `npm run test:browser` | 实测玉泉键鼠、触控、横屏、委托和毕业合影，以及舟山划艇 |
| `npm run release` | 生成并验证网页包与断网可玩的单文件版 |

源码默认关闭统计。打包命令会在仓库根目录的 `release/` 生成网页版 ZIP、离线 HTML 和 SHA-256 清单。将 `release/求是之城-网页包.zip` 解压到静态站点即可。GitHub 的 Download ZIP 提供源码。固定版本和上线检查见[部署指南](docs/how-to/deploy.md)，也可使用 [Docker Compose 部署与回退](docs/how-to/deploy.md#docker-发布与回退)。

## 一起完善校园

熟悉校园的同学可以[反馈地标偏差](https://github.com/jc371115833-cmd/qiushi-city/issues/new?template=map.md)，注明站在哪里、朝哪个方向看、哪处与现实不同。发现其他问题可以[提交反馈](https://github.com/jc371115833-cmd/qiushi-city/issues/new?template=bug.md)。

欢迎 Fork 后提交 Pull Request。初次接手请看[从启动到第一次测试](docs/tutorials/getting-started.md)，按[协作流程](CONTRIBUTING.md)开发。AI 助手从 [AGENTS.md](AGENTS.md) 开始。涉及安全问题请使用[私下报告流程](SECURITY.md)。

[玉泉开发](game/areas/yuquan/README.md) · [舟山开发](game/areas/zhoushan/README.md) · [西溪开发](game/areas/xixi/README.md) · [华家池开发](game/areas/huajiachi/README.md) · [新增校区](docs/how-to/add-area.md) · [游戏架构](docs/explanation/architecture.md) · [代码结构](docs/reference/codebase.md) · [测试指南](docs/how-to/testing.md) · [地图校核](docs/map/README.md) · [版本记录](CHANGELOG.md)

## 许可与署名

原创代码和配套文档采用 [MIT 许可](LICENSE)。地理数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，改编数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。字体、纹理、音频等详见[素材与署名](docs/reference/assets.md)。

本项目由玩家独立制作，与浙江大学、Rockstar Games 及相关品牌无隶属或授权关系。人物和剧情为虚构，地图经过游玩调整，请勿用作现实导航。

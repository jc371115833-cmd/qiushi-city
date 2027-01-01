# GTA：求是之城

[![单人试玩版 v4.4.0](docs/images/badges/version.svg)](CHANGELOG.md)
[![校园游戏检查](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/jc371115833-cmd/qiushi-city/actions/workflows/verify.yml)
[![TypeScript](docs/images/badges/typescript.svg)](game/tsconfig.json)
[![Three.js](docs/images/badges/three.svg)](game/package.json)
[![代码许可 MIT](docs/images/badges/license.svg)](LICENSE)

**[在线试玩](https://qiushicity.huiniu.top/)** · [从源码启动](#快速开始) · [玩家指南](docs/player/guide.md) · [开发文档](docs/README.md) · [参与贡献](CONTRIBUTING.md)

从玉泉正门骑车去赶早八，在舟山划过六道浮标，再去海宁看启尔桥的倒影。**GTA：求是之城** 是一款由同学们共同制作的单人 3D 开放世界网页游戏。用同一个角色走遍七个校区，沿途的照片、手记和委托串成你的校园履历。

![玉泉正大门实机画面](docs/images/screenshots/yuquan.jpg)

## 在七个校区放学

在标题页点「切换校区」，也可以进校后按 **Y**，从[七校的 24 个旅行站点](docs/player/guide.md#选站和出发)里选下一站。天气、时钟和穿搭跟着你走，车船留在原校。想和同学从同一站出发，在网页版选「旅行 → 邀请同学」生成邀请卡，各自游玩。

**[玉泉](docs/player/guide.md#玉泉放学路线)**　从图书馆踩[长板下坡](docs/images/screenshots/downhill.jpg)，接住老师散落的 17 页讲义。换成[第一人称驾驶](docs/images/screenshots/driving.jpg)，经过[操场](docs/images/screenshots/track.jpg)去[永谦剧场](docs/images/screenshots/theatre.jpg)排练。完成五项不同的常规委托，接同学去看毕业烟花。

| [舟山 · 六门挑战](docs/player/guide.md#舟山校区) | [之江 · 山窗校刊](docs/player/guide.md#之江校区) |
| --- | --- |
| ![舟山皮划艇码头和浮标赛道](docs/images/screenshots/zhoushan.jpg) | ![之江钟楼草坪旁的校刊摊位](docs/images/screenshots/zhijiang-newsstand.jpg) |
| 在码头按 **F** 上艇，**Q** 开始计时。天黑后沿小径登上启真塔点灯。 | 找乔禾领选题，采访剧社或读书会成员，把照片和稿件排成自己的头版。 |
| **[西溪 · 拾遗](docs/player/guide.md#西溪校区)** | **[华家池 · 寻荷](docs/player/guide.md#华家池校区)** |
| ![西溪世纪之光雕塑、花坛与飘落的樱花瓣](docs/images/screenshots/xixi-century.jpg) | ![华家池和平岛北岸的木曲桥、垂柳与荷塘](docs/images/screenshots/huajiachi-island.jpg) |
| 在「世纪之光」找第一张诗笺，集齐三张，在九宫格里连字成诗。 | 从植物园出发，循着荷花去和平岛，抓拍蜻蜓点水的一瞬。 |
| **[义乌 · 双语护照](docs/player/guide.md#一带一路国际医学院)** | **[海宁 · 湖桥映灯](docs/player/guide.md#海宁国际校区)** |
| ![义乌国际馆和迎新广场](docs/images/screenshots/yiwu-hall.jpg) | ![海宁求真湖与桥灯倒影](docs/images/screenshots/haining-reflections.jpg) |
| 跟 Amani、Dilnoza 或 Mali 同行，学一句当地的「谢谢」，到湖边放飞鱼鸢。 | 去启尔桥、钟楼和惟学书院转动镜片。再沿湖放荷灯，换到对岸看十五孔桥亮起。 |

打开[求是创意工坊](docs/player/guide.md#求是创意工坊)，试试沧澜、青梧和栖霞的学姐版或 Q 版，也能单独安装羽澄、九款写实人物和凌霄机甲。基础版可直接玩遍七校。安装并启用机甲后，在室外步行按 **8** 穿上[凌霄机甲](docs/player/guide.md#凌霄机甲)，再按一次飞到屋顶上方。空中按 **8** 卸甲，落地前按 **G** 重新穿甲拉起。七个校区都能飞。想制作新模块，参阅[扩展接入指南](docs/how-to/workshop.md)。

想试一条跨校路线，可以先完成[四校接力](docs/player/guide.md#四校接力)。再打开「履历」里的[七校拼景](docs/player/guide.md#七校拼景)，旋转景片接通金线，完成各校活动上色，保存晨光、晚霞和夜色三幅纪念画。

## 快速开始

**直接玩**　用支持 WebGL 2 的浏览器打开[在线版](https://qiushicity.huiniu.top/)。[版本记录](CHANGELOG.md)区分主线维护和已发布版本。在线站点独立更新，可下载游戏内的 `YUQUAN.txt` 核对版本。复现主线问题时请附 Git 提交号。网页版的存档保存在当前浏览器，同一站点的各校区共享角色。本地试玩和线上进度分开保存。

| 走动 | 跑 | 互动 | 上下车船 | 地图 | 任务 | 取景 | 角色 | 旅行 | 帮助 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WASD 或方向键 | 按住 Shift | E | F 或 0 | M | J | P | K | Y | H |

- **七校通用**　步行时按 G 打招呼、Z 挥拳、L 飞踢。按 F 上下车，附近没车时在可骑行的空地取出长板，空格起跳。按 C 切换跟随和第一人称，按 3 临时看远景或航拍。连续命中或高速撞停可能引来巡逻，绕过楼角就有机会脱身。
- **电脑**　进校后鼠标默认锁定并隐藏。按住 Alt 操作界面，按反引号键切换锁定。浏览器拒绝锁定时可拖动环视。
- **校园生活**　按 9 查看履历和存点，玉泉可继续「故事与日记」。向同学挥手，等对方回应后按 Q 发起纸飞机接力。按 B 取用单车、小电驴或长板。驾驶时 Q 鸣笛，按住 X 回望。
- **菜单**　按 K 换装和捏脸，按 T 调时间与天气。暂停页可分别进入角色、工坊和设置。[查看横屏实机界面](docs/player/guide.md#选站和出发)。
- **手机**　默认横屏，左手推摇杆，右手拖动视角。标题页也可选「竖屏玩」。查看[触控与键位](docs/player/guide.md#随时能用的操作)。
- **统计**　源码默认关闭统计。启用统计的站点使用随机浏览器标识记录游玩时间、委托和地标到访。在标题页点「匿名统计」可关闭。详见[指标与隐私](docs/how-to/deploy.md#指标与隐私)。

**从源码启动**　准备 Git、[Node.js 24](https://nodejs.org/) 和浏览器。正常游玩无需后台服务。

```sh
git clone https://github.com/jc371115833-cmd/qiushi-city.git
cd qiushi-city/game
npm ci
npm run dev
```

打开终端打印的本机地址。要直接进入海宁，可以运行 `npm run dev -- --area haining --open`。Windows 安装依赖后也可双击[求是之城-本机启动.cmd](./求是之城-本机启动.cmd)，只在本机提供游戏。更多入口和首次回归测试见[入门教程](docs/tutorials/getting-started.md)。

如果你装了[本机角色包](docs/how-to/workshop.md#本机预览与公开资源)，开发服务会自动预览私有造型。要查看公开版，请依次运行 `npm run build` 和 `npm run preview`。

## 测试与打包

从 `game/` 执行以下命令。[测试指南](docs/how-to/testing.md)列出了浏览器准备方法和各校区专项。

| 命令 | 验证范围 |
| --- | --- |
| `npm run test:area -- haining` | 只测指定校区。其他校区可替换为[交接表](docs/README.md#七校交接)里的 ID |
| `npm run verify` | 文档、工具、统计服务、类型、生产构建、模拟测试与路线 |
| `npm run test:interface` | 各校区横竖屏、地图、导航、任务、取景和暂停返回 |
| `npm run test:browser -- --all` | 依次跑完[已登记的浏览器专项](docs/reference/test-suites.md) |
| `npm run release` | 生成并验证七校网页包与玉泉离线版 |

`release/求是之城-网页包.zip` 解压后可交给静态服务器。单文件 `求是之城-双击游玩.html` 仅含玉泉，电脑可断网游玩。两份产物和校验清单在仓库根目录的 `release/` 下。GitHub 的 Download ZIP 提供源码。部署见[选择版本](docs/how-to/deploy.md#选择源码)和 [Docker 发布与回退](docs/how-to/deploy.md#docker-发布与回退)。

## 一起完善校园

熟悉校园的同学可以[反馈地标偏差](https://github.com/jc371115833-cmd/qiushi-city/issues/new?template=map.md)，注明站在哪里、朝哪个方向看、哪处与现实不同。发现其他问题可以[提交反馈](https://github.com/jc371115833-cmd/qiushi-city/issues/new?template=bug.md)。

欢迎 Fork 后提交 Pull Request。初次接手请看[从启动到第一次测试](docs/tutorials/getting-started.md)，按[协作流程](CONTRIBUTING.md)开发。AI 助手从 [AGENTS.md](AGENTS.md) 开始。涉及安全问题请使用[私下报告流程](SECURITY.md)。

[七校交接](docs/README.md#七校交接) · [从症状找代码](docs/README.md#从症状找到代码) · [游戏架构](docs/explanation/architecture.md) · [新增校区](docs/how-to/add-area.md) · [地图校核](docs/map/README.md) · [版本记录](CHANGELOG.md)

## 贡献者

感谢同学们把熟悉的校园带进游戏。[查看全部贡献者](https://github.com/jc371115833-cmd/qiushi-city/graphs/contributors)

| 贡献者 | 参与内容 |
| --- | --- |
| [sadlywo](https://github.com/sadlywo) | [舟山校区](https://github.com/jc371115833-cmd/qiushi-city/pull/1)、[迎新导览与车辆](https://github.com/jc371115833-cmd/qiushi-city/pull/2)、[西溪、华家池与舟山灯塔](https://github.com/jc371115833-cmd/qiushi-city/pull/4) |
| [TanPass](https://github.com/TanPass) | [海宁国际校区三维道路模型](https://github.com/jc371115833-cmd/qiushi-city/pull/7)，保留道路校核机位 |
| [khfsqwe818-jpg](https://github.com/khfsqwe818-jpg) | [校园大厅、角色工坊、玉泉教学楼与校园生活](https://github.com/jc371115833-cmd/qiushi-city/pull/8) · [五位角色与凌霄机甲](https://github.com/jc371115833-cmd/qiushi-city/pull/20) · [九款写实角色与机甲空中回穿](https://github.com/jc371115833-cmd/qiushi-city/pull/25) |
| [ljy6978](https://github.com/ljy6978) | [之江校区与义乌国际医学院](https://github.com/jc371115833-cmd/qiushi-city/pull/9)、[海宁漫游与七校拼景](https://github.com/jc371115833-cmd/qiushi-city/pull/14)、[山窗校刊、双语同行与湖桥映灯](https://github.com/jc371115833-cmd/qiushi-city/pull/15) |

## 许可与署名

原创代码和配套文档采用 [MIT 许可](LICENSE)。地理数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，改编数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。字体、纹理、音频等详见[素材与署名](docs/reference/assets.md)。

本项目由玩家独立制作，与浙江大学、Rockstar Games 及相关品牌无隶属或授权关系。人物和剧情为虚构，地图经过游玩调整，请勿用作现实导航。

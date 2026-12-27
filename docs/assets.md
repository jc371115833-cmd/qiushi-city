# 素材与署名

[交接入口](index.md) · [地图校核与参考链接](../game/地图校核.md) · [网页包说明](deployment.md)

本项目为独立创作的非官方校园游戏，供受邀同学协作。项目名称只用于本作品。自有代码与美术未设开源许可。人物、事件、驾驶规则和游戏菜单属于虚构内容。实景照片、街景、视频和商业地图影像用于观察和比对，不随游戏分发。

## 随游戏使用的资源

| 资源 | 来源和处理 |
| --- | --- |
| [yuquan.json](../game/src/data/yuquan.json)、[levels.json](../game/src/data/levels.json) | 地理数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。裁剪、投影和拟合后的改编数据库依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供 |
| [relief.json](../game/src/data/relief.json) | [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。SRTM terrain data courtesy of the U.S. Geological Survey. 山体约 30 米网格，校园内拟合网格间隔 3 米，精度有限 |
| [场景模型](../game/src/art/)和[题字数据](../game/src/data/inscription.json) | 项目以代码构建几何、楼体、树木、标牌、人物、车辆和贴花。地标形制及估算项在对应地图分册中说明 |
| [纹理](../game/src/textures/) | `asphalt`、`bark`、`brick`、`granite`、`grass`、`paving`、`plaster` 和 `sky` 使用经处理的 [Poly Haven CC0 素材](https://polyhaven.com/license)。头像、猫、装备和服装图集由项目模型渲染 |
| [音频](../game/src/audio/) | Sound 为本游戏生成的原创内容。`summer.mp3`《放学路上》，`rush.mp3`《最后一圈》，`garden.mp3` 校园环境声，`theatre.mp3`《散场前再来一首》。脚步、车辆、猫叫和道具声由 [Web Audio](../game/src/client/sound.ts) 实时合成 |
| [字体](../game/src/fonts/) | Ma Shan Zheng 用于题字，Barlow Condensed 用于数字与拉丁文字。随附 [Ma Shan Zheng 许可](../game/src/fonts/brush-lic.txt)和 [Barlow 许可](../game/src/fonts/race-lic.txt)，均为 SIL OFL 1.1 |
| Three.js | 渲染依赖采用 MIT 许可。构建时读取安装包内的 LICENSE。开发、测试与打包依赖见 [package.json](../game/package.json) 和[锁文件](../game/package-lock.json) |
| [文档截图](images/) | 本项目实机画面。首页为正门、长板、驾驶、田径场和永谦演出，玩家指南为情人坡。首页 SVG 徽章由项目自绘，构建状态链接指向仓库工作流 |

## 维护方式

- [图集工具](../game/tools/catalogue.mjs) 使用 [catalogue.html](../game/tests/catalogue.html) 渲染模型。运行 `node tools/catalogue.mjs garage` 会重写车辆图集。无参数会重建全部图集。仅在相关模型发生变化时生成，核对 `portraitOrder`、`rideOrder` 和样式中的格子顺序。
- 永谦剧场的分发录音为 48 kHz 双声道、160 kbps。调整音轨要同步校准 [演出时钟](../game/src/activities/concert/song.ts)、两档节拍、暂停接回、结算及离线播放。
- 引入新资源时记录原始页面、作者、许可、改动、输出路径和署名位置。来源不清的影像留在本地研究目录，不直接作贴图。
- [制作与来源](../game/src/ui/handbook.ts) 提供「导出地图数据」与「保存许可全文」。[网页构建](../game/tools/build.mjs) 生成 `YUQUAN.txt` 和 `yuquan-osm-odbl.json`，[打包工具](../game/tools/pack.mjs) 将两者放进网页包。更新数据或署名时要同步核对游戏内导出与网页文件。

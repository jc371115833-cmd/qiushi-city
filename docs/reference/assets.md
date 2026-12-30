# 素材与署名

[交接入口](../README.md) · [地图校核与参考链接](../map/README.md) · [网页包说明](../how-to/deploy.md)

原创源代码、程序化模型的实现及配套文档采用 [MIT 许可](../../LICENSE)。复制或分发时保留版权和许可声明。地理数据、字体及第三方素材分别按下表处理。仓库中出现的品牌、校名、校徽和其他标识归相应权利人所有。

本项目独立制作，人物、剧情和驾驶规则均为虚构。实景照片、街景、视频与商业地图影像用于观察和比对，不随游戏分发。请勿将其加入可下载的素材或源码。

## 海宁国际校区

[TanPass](https://github.com/TanPass) 在 [PR #7](https://github.com/jc371115833-cmd/qiushi-city/pull/7) 贡献[海宁道路模型](../../game/areas/haining/README.md)。模型与道路定义遵循 MIT，[素材清单](../../game/areas/haining/NOTICE.txt)列出 ambientCG 的 Asphalt015、Concrete031 和 PavingStones036。三组贴图采用 [CC0 1.0](https://docs.ambientcg.com/license/)，仅由海宁场景加载。新增南门五孔拱门、书院庭院、湖桥、石面纹理、灯影、荷花、桥孔倒影、荷灯与地图为程序绘制。桥面与南门广场复用 Concrete031 的法线和粗糙度，树木复用[近景树](../../game/engine/scene/landscape.js)与[远景林带](../../game/engine/scene/forest.js)。绘制依据和游戏化处理见[海宁分册](../map/haining.md)。

## 随游戏使用的资源

网页版的九款[写实角色](../../game/assets/character/guests/)保留各自的身高、服装和装备，头像由模型渲染。三款学生模型来自 Open Characters（CC0 1.0），六款商务、消防和军人模型来自 Microsoft Rocketbox（MIT）。游戏按选择加载 GLB，由[骨骼适配模块](../../game/engine/avatar/guestRig.ts)驱动七校共用动作。详见[角色来源](../../game/assets/character/CREDITS.md)和[许可与署名](../../game/NOTICE.txt)。

七校共用的「凌霄」机甲[分件装甲](../../game/engine/flight/skyArmor.ts)、[穿甲光效](../../game/engine/flight/armorAssembly.ts)、[喷焰与尾迹](../../game/engine/flight/jetEffects.ts)和[双炮与靶环](../../game/engine/flight/flightView.ts)均由程序绘制。

机甲的穿脱、推进和双炮使用本地音效文件 `game/assets/flight/suit.mp3`。音源由 OpenAI Sound 生成，经过分段、滤波、分层合成和无缝循环处理。各段由[机甲音效控制器](../../game/engine/flight/thrusterAudio.ts)按动作进度触发。

林川和苏禾的角色卡由工坊中的三维模型渲染。默认身形按 Open Characters 的两位成年大学生原模重定向，测量数据见[骨架与网格尺寸](../../game/platform/studentMeasurements.ts)。面部使用已有的中性头模和写实皮肤图集，发束、衣物与配饰由程序生成，详见[角色来源](../../game/assets/character/CREDITS.md)。七校区共用的「凌霄」的[分件装甲](../../game/engine/flight/skyArmor.ts)、[穿甲光效](../../game/engine/flight/armorAssembly.ts)、[喷焰与尾迹](../../game/engine/flight/jetEffects.ts)和[双炮与靶环](../../game/engine/flight/flightView.ts)均由程序绘制。

角色工坊的羽澄来自 cclodty 提供的 [Hazumi 示例](https://github.com/cclodty/blender-anime-reconstruction/tree/main/examples/hazumi)，使用原生面部变形键，在游戏中绑定身体动作。[原始模型与角色卡](../../game/assets/character/CREDITS.md)适用 [MIT 许可](../../game/NOTICE.txt)。明远和书宁用同一模型的面部网格与 27 个表情重新塑形，沿用学生骨架，分别搭配程序生成的发束、服装和配饰。离线单文件保留轻量角色。

角色工坊的明远和书宁头像（`anime-0.webp` 和 `anime-1.webp`）由实机模型渲染，使用 OpenAI 图像生成工具制作的双人面部纹理 `dawn.png`。眼睑、鼻翼和嘴角按中性网格定位，独立的瞳孔、高光、耳饰和分层发束随三维头部旋转。旧版原画头像（`face-0.webp` 至 `face-5.webp`）和写实头像（`natural-0.webp` 至 `natural-5.webp`）均由游戏中的三维角色渲染。网页版的写实皮肤图集 `portrait-atlas.png` 由 OpenAI 图像生成工具为六位虚构的成年角色生成，眼球与睫毛单独渲染。头部使用 MakeHuman 形变库生成六套中性网格，标准脸使用分层三维发束、沿发束走向绘制的细丝纹理和随五官一起变形的皮肤着色。加载时单独平滑下颌与颧骨，轮廓描线与皮肤共用网格和表情权重。原画穿搭在原有骨架上绑定独立衣片、袖口、裤装或裙摆。轻量模式使用简化的剪裁和配色。人物均为虚构的成年角色。详见[工坊头模与发型来源](../../game/assets/character/CREDITS.md)。

造型研究参考公开人像的发型、侧面轮廓和布光。中国组参考[侧面光影](https://ameblo.jp/meixiang99/entry-12840461470.html)与[自然光人像](https://www.cosmopolitan.com/tw/entertainment/celebrity-gossip/g63925230/zhang-ruo-nan-story/)，日本组参考[ゆーりんプロ](https://yu-rin.com/talent-man)与[Deview](https://deview.co.jp/BestSelection/Production?am_ko=navi&am_selection_id=18)，韩国组参考[GOLDMEDALIST](https://www.goldmedalist.com/en)与[Filmmakers](https://www.filmmakers.co.kr/actorProfiles/23501574)。照片仅供观察，未用作贴图或头像，未随游戏分发。

[校园大厅](../../game/areas/yuquan/src/entrance/) 的四张校园场景概念图由 OpenAI 图像生成工具制作。紫金港参考[南大门设计](https://www.zju.edu.cn/2016/0627/c33493a1513551/page.htm)和[校方展示](https://lx.zju.edu.cn/about.aspx)，玉泉参考[正门实景](https://you.ctrip.com/sight/hangzhou14/5137791.html)，之江参考[钟楼档案](https://www.zju.edu.cn/2016/1209/c32807a1515312/pagem.htm)，海宁参考[国际校区湖畔](https://www.intl.zju.edu.cn/index.php/en/news/11818)。图中建筑、光照和人物经过艺术处理，仅用于进入场景或预览。四个已开放校区的选区卡片使用本游戏实机截图。参考网页的照片不随包分发。

[sadlywo](https://github.com/sadlywo) 为舟山、西溪、华家池提供的同一套角色、头像和场景素材现存放在 [game/assets/](../../game/assets/)。[ljy6978](https://github.com/ljy6978) 在 [PR #9](https://github.com/jc371115833-cmd/qiushi-city/pull/9) 中贡献之江和义乌的场景、任务、图文与六校旅行，在 [PR #14](https://github.com/jc371115833-cmd/qiushi-city/pull/14) 和 [PR #15](https://github.com/jc371115833-cmd/qiushi-city/pull/15) 中接入海宁与七校拼景，扩展之江和义乌活动。网页版各校区共用人物模型，舟山、西溪和华家池共用场景贴图与[灯塔图标](../../game/assets/tower.svg)。玉泉和之江共享四张地表与树干贴图。

| 资源 | 来源和处理 |
| --- | --- |
| [角色与头像](../../game/assets/character/CREDITS.md) | 身体与骨架改编自 tevy.dev 的 [Casual Walker v1](https://tevy.dev/models/casual-walker)，头部、五官和皮肤取自 MakeHuman 的 [hm08](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) 与[系统素材](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)，均为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。重新制作步态、脸型与表情，头像为角色预览渲染 |
| [天空与地表纹理](../../game/assets/textures/) | [Poly Haven · CC0](https://polyhaven.com/license) 素材转为 JPEG。天空使用 [Kloofendal](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)、[Qwantani Sunset](https://polyhaven.com/a/qwantani_sunset_puresky)，地表与立面使用 [Red Brick](https://polyhaven.com/a/red_brick)、[Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007)、[Leafy Grass](https://polyhaven.com/a/leafy_grass)、[Pavement 01](https://polyhaven.com/a/pavement_01)、[Asphalt 04](https://polyhaven.com/a/asphalt_04) |

[选角界面](../../game/ui/world.ts)从十二张 JPEG 头像中选择预览。原有的晴海、松风、落樱和玉泉八套服装共用[四种脸型](../../game/engine/avatar/wardrobe.js)。玉泉的[玩家角色](../../game/areas/yuquan/src/art/people/playerVisual.ts)在进入游戏后按需加载模型，轻量画质下的羽澄和九款写实整模仍会按需加载。加载失败或单文件版保留基础外观。两种显示方式沿用同一份造型选择。[形象工作室](../../game/ui/avatar/studio.ts)通过[五官参数](../../game/platform/faceFit.ts)调整人物，预设头像仍作基础面容预览。

### 玉泉校区

[khfsqwe818-jpg](https://github.com/khfsqwe818-jpg) 提供的[校园大厅](../../game/areas/yuquan/src/entrance/) 的三张校园场景概念图由 OpenAI 图像生成工具制作。紫金港参考[南大门设计](https://www.zju.edu.cn/2016/0627/c33493a1513551/page.htm)和[校方展示](https://lx.zju.edu.cn/about.aspx)，玉泉参考[正门实景](https://you.ctrip.com/sight/hangzhou14/5137791.html)，之江参考[钟楼档案](https://www.zju.edu.cn/2016/1209/c32807a1515312/pagem.htm)。图中建筑、光照和人物经过艺术处理，仅用于进入场景或预览。七个校区的卡片使用本游戏实机截图，[之江、义乌和海宁的实机图](../../game/assets/gallery/)同时供玩家指南使用。参考网页的照片不随包分发。

| 资源 | 来源和处理 |
| --- | --- |
| [yuquan.json](../../game/areas/yuquan/src/data/yuquan.json)、[levels.json](../../game/areas/yuquan/src/data/levels.json) | 地理数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。裁剪、投影和拟合后的改编数据库依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供 |
| [relief.json](../../game/areas/yuquan/src/data/relief.json) | [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。SRTM terrain data courtesy of the U.S. Geological Survey. 山体约 30 米网格，校园内拟合网格间隔 3 米，精度有限 |
| [groveSeeds.json](../../game/areas/yuquan/src/data/groveSeeds.json)、[vergeSeeds.json](../../game/areas/yuquan/src/data/vergeSeeds.json) | 程序化树木的固定采样起点和偏移，避免局部改路改变全校植被分布。数据生成与复核见[教学区分册](../map/yuquan/research.md) |
| [玉泉场景模型](../../game/areas/yuquan/src/art/)和[共用题字](../../game/assets/fonts/inscription.json) | 项目以代码构建楼体、树木、标牌、轻量人物、车辆和贴花。地标形制及估算项在对应地图分册中说明 |
| [纹理](../../game/areas/yuquan/src/textures/) | `asphalt`、`brick`、`plaster`、`sky` 以及[公共纹理](../../game/assets/textures/)里的 `bark`、`granite`、`grass`、`paving` 使用经处理的 [Poly Haven CC0 素材](https://polyhaven.com/license)。`faces.webp`、`kittens.webp`、`garage.webp` 和 `outfits.webp` 分别由项目中的人物、猫、载具和服装模型渲染 |
| [音频](../../game/areas/yuquan/src/audio/) | Sound 为本游戏生成的原创内容。`summer.mp3`《放学路上》，`rush.mp3`《最后一圈》，`garden.mp3` 校园环境声，`theatre.mp3`《散场前再来一首》。脚步、车辆、猫叫和道具声由 [Web Audio](../../game/areas/yuquan/src/client/sound.ts) 实时合成 |
| [字体](../../game/assets/fonts/) | Ma Shan Zheng 用于题字。玉泉、海宁和义乌共用「浙江大学」四字的轮廓，取自同一套字库。Barlow Condensed 用于数字与拉丁文字。随附 [Ma Shan Zheng 许可](../../game/assets/fonts/brush-lic.txt)和 [Barlow 许可](../../game/assets/fonts/race-lic.txt)，均为 SIL OFL 1.1 |

### 渲染依赖与文档图片

| 资源 | 来源和处理 |
| --- | --- |
| Three.js | 渲染依赖采用 MIT 许可。构建时读取安装包内的 LICENSE。开发、测试与打包依赖见 [package.json](../../game/package.json) 和[锁文件](../../game/package-lock.json) |
| [邀请卡](../../game/ui/invitation/card.ts) | 项目原创的校区景片和纸飞机。[uqr](https://github.com/unjs/uqr) 在本机生成二维码。多校网页包的署名文件收录 Project Nayuki 与 Anthony Fu 的 MIT 许可全文 |
| [文档截图](../images/) | 本项目实机画面。首页为正门、长板、驾驶、田径场、永谦演出、舟山皮划艇、之江钟楼、[西溪世纪之光](../images/screenshots/xixi-century.jpg)、[华家池和平岛](../images/screenshots/huajiachi-island.jpg)、义乌迎新广场和海宁湖桥，玩家指南含情人坡、舟山试驾及校区选择菜单，地图分册收录舟山南门、之江钟楼草坪、义乌国际馆和海宁启尔桥的同机位对照。后面三组在 1440 × 864 视口截取，使用项目现有游戏素材，沿用各校区署名。版本、技术栈与许可徽章由项目自绘，构建状态由 GitHub Actions 提供 |

## 舟山校区

网页版的[舟山场景](../../game/areas/zhoushan/)改编自 sadlywo 的浙江大学舟山校区三维漫游，首次引入 [v3.3.0](https://github.com/sadlywo/zju-zhoushan-walk/tree/e4dd448953d64157e32554345469ddae97616ea6)，随后同步至 [v3.7.0](https://github.com/sadlywo/zju-zhoushan-walk/tree/8afe848a0d3235fe37ef14f7cead3d87a05a4db5)。本次贡献的原创代码与文档采用本仓库的 MIT 许可。网页包保留舟山入口，角色、[场景绘制](../../game/engine/scene/)和[车辆实现](../../game/engine/vehicles/)由多个校区共用。地图参考资料与估算范围见[舟山分册](../map/zhoushan.md)。

启真塔与夜景改编自[校园漫游开发版](https://github.com/sadlywo/zju-zhoushan-walk/tree/8628db8bd4002e988b30f795a5efdb1c1105745e)。sadlywo 的[建模脚本](../../game/areas/zhoushan/tools/build_lighthouse.py)生成[启真塔模型](../../game/areas/zhoushan/assets/models/qizhen.glb)，内嵌经处理的 [Poly Haven Red Brick](https://polyhaven.com/a/red_brick) 砖墙贴图（CC0）。夜空、光束及步道指引由代码生成。灯塔照片和航拍图只用于比对。

南门与临湖建筑细节、玻璃百叶贴图、跳跃动作、图书馆台阶、大学精神石、树木、五款原创跑车及驾驶舱和碰撞效果均由代码生成。精神石上的文字使用设备字体绘制，未打包参考照片或额外字体。小潮使用已有角色素材，迎新对话参考[校区简介](https://www.zjucce.zju.edu.cn/zh-cn/zhoushangxiaoqu.html)与[海洋实验设施介绍](https://atc.zju.edu.cn/about/detail-18.html)。南门、海研楼旁试驾与皮划艇截图取自本项目运行画面。

| 资源 | 来源和处理 |
| --- | --- |
| [舟山地理数据](../../game/areas/zhoushan/src/osm.json) | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。裁剪、投影、旋转并补充楼名，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供 |

## 西溪与华家池

[西溪](../../game/areas/xixi/README.md)与[华家池](../../game/areas/huajiachi/README.md)由 [sadlywo](https://github.com/sadlywo) 维护。两校区的场景、校园手记、小游戏和明信片来自[同一份开发记录](https://github.com/sadlywo/zju-zhoushan-walk/tree/8628db8bd4002e988b30f795a5efdb1c1105745e)，本次贡献的原创代码与文档采用本仓库的 MIT 许可。门楼、藤架、路牌及手记插图由程序绘制。西溪世纪之光、华家池曲桥、六角亭和石塔均由项目代码生成，照片来源与估算见两区校核记录。由上述贡献抽出的[室内陈设](../../game/engine/scene/furniture.js)、[交通路线](../../game/engine/scene/routes.js)、[手记存档](../../game/gameplay/notebook.js)与[明信片](../../game/ui/notebook/postcard.js)保留原作者署名。校方照片、手绘地图和三维示意图用于核对比例和位置，未随游戏打包。

| 资源 | 来源和处理 |
| --- | --- |
| [西溪地理数据](../../game/areas/xixi/src/xixi.json) | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。裁剪、投影并补绘楼体和水面。详见[西溪校核](../map/xixi.md) |
| [华家池地理数据](../../game/areas/huajiachi/src/huajiachi.json) | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。裁剪、投影并修整湖岸、桥下水面和建筑轮廓。详见[华家池校核](../map/huajiachi.md) |

## 之江与义乌

两区的原创建模、场景控制、任务、界面与文档按项目 MIT 许可提供。角色与骑行骨架沿用 [sadlywo 的校园漫游](https://github.com/sadlywo/zju-zhoushan-walk/tree/8628db8bd4002e988b30f795a5efdb1c1105745e)所用 [Casual Walker v1](https://tevy.dev/models/casual-walker)。两区从[公共资源](../../game/assets/)加载人物、头像、天空和场景贴图。之江和玉泉共用[树皮、花岗岩、草坪和铺装](../../game/assets/textures/)四张 [Poly Haven](https://polyhaven.com/license) 贴图。基础模型、天空与纹理按 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) 使用。

- [之江地理数据](../../game/areas/zhijiang/src/zhijiang.json)由 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 地图裁剪、旋转投影、修整与增补而成，改编数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。钟面、石牌、室内铺地、夜空、复拍卡片、电影票、[放映镜头](../../game/areas/zhijiang/src/cinema.ts)、[月轮拾景插画](../../game/areas/zhijiang/src/folio.ts)、[山居长卷](../../game/areas/zhijiang/src/house-art.ts)、[藏书票](../../game/areas/zhijiang/src/bookplate.ts)、[两款叶拓与古树叶谱](../../game/areas/zhijiang/src/leaf-art.ts)与[钱塘巡桥航迹图](../../game/areas/zhijiang/src/river-chart.ts)均由本区程序绘制。[桥廊与操控桌](../../game/areas/zhijiang/src/gallery.ts)、[模型艇和埠头](../../game/areas/zhijiang/src/boatyard.ts)、[南岸步道](../../game/areas/zhijiang/src/embankment.ts)与[古树](../../game/areas/zhijiang/src/heritage-trees.ts)由本区程序建模。[坡屋顶和瓦面](../../game/areas/zhijiang/src/roof.ts)共用一张程序生成的纹理。敲钟音效由 Web Audio 实时合成。见[校核](../map/zhijiang.md)与[区域署名](../../game/areas/zhijiang/NOTICE.txt)。
- [《山窗》校刊](../../game/areas/zhijiang/src/press-art.ts)的题头、摊位、排练簿、木书车和人物访谈为游戏创作。配图从本项目场景实时取景，校史来源见[之江分册](../map/zhijiang.md)。[义乌伙伴同行](../../game/areas/yiwu/src/walkSigns.js)的问候灯、书钟、鱼鸢与投影用程序绘制。两区沿用公共人物模型，无新增外部照片或字体。
- [风与叶纪念画](../../game/ui/wind.ts)由项目程序绘制。画面把之江钟楼与义乌湖畔并置，采用项目 MIT 许可，未使用实景照片或外部插画。
- [义乌](../../game/areas/yiwu/README.md)的校园按[学院公开校园图](https://gjyxy.zju.edu.cn/89489/list.htm)手工布置。[湖山路口](../../game/areas/yiwu/src/hushan.js)和[食堂](../../game/areas/yiwu/src/diningHall.js)依据公开照片以代码建模，原图和原始照片不随包提供。人物、运动与交通沿用项目内的漫游代码，头像来自 [MakeHuman hm08](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)（CC0）。[地球图标](../../game/areas/yiwu/assets/globe.svg)、双语导视、交流护照、回信卡、[三处放飞台](../../game/areas/yiwu/src/festival.js)和[风筝与尾带](../../game/areas/yiwu/src/kiteArt.js)为本区创作。见[角色记录](../../game/assets/character/CREDITS.md)、[校核](../map/yiwu.md)与[区域署名](../../game/areas/yiwu/NOTICE.txt)。
- [七校拼景](../../game/ui/postcardArt.ts)的七处图案、手册中的海宁线稿与三幅可下载纪念画为原创程序绘图，按项目 MIT 许可提供。插图用校园地标与任务物件表现各校特色，环线顺序不表示地理关系。
- [互动地球](../../game/areas/yiwu/src/earth.js)和[四城来信](../../game/areas/yiwu/src/letters.js)共用[海岸轮廓](../../game/areas/yiwu/src/land.json)。[Natural Earth 1:110m Land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) 为[公共领域数据](https://www.naturalearthdata.com/about/terms-of-use/)。将[源 GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson)用[本地工具](../../game/areas/yiwu/tools/land.mjs)转换为 0.1 度精度路径，仅保留陆地轮廓。游戏不联网请求地图。

## 再分发

- **源码和衍生版本**　保留根目录 [LICENSE](../../LICENSE)、[公共署名](../../game/NOTICE.txt)、[玉泉署名](../../game/areas/yuquan/NOTICE.txt)、[舟山署名](../../game/areas/zhoushan/NOTICE.txt)、[西溪署名](../../game/areas/xixi/NOTICE.txt)、[华家池署名](../../game/areas/huajiachi/NOTICE.txt)、[之江署名](../../game/areas/zhijiang/NOTICE.txt)、[义乌署名](../../game/areas/yiwu/NOTICE.txt)、[海宁署名](../../game/areas/haining/NOTICE.txt)以及相关字体、数据库和依赖的原许可。运行游戏所需的项目图集和 Sound 生成的录音随工程提供。独立提取或再授权素材时，应另行核对来源和权利范围。
- **网页包**　保留 `YUQUAN.txt`、`yuquan-osm-odbl.json`、`zhoushan-osm-odbl.json`、`xixi-osm-odbl.json`、`huajiachi-osm-odbl.json` 和 `zhijiang-osm-odbl.json`。修改并公开分发改编数据库时继续提供可获取的数据、ODbL 许可链接和署名。
- **单文件版**　仅含玉泉。单文件版在[共用素材目录](../../game/assets/catalog.js)中只选取 `portrait-*.jpg`，其制作来源随[共用角色署名](../../game/NOTICE.txt)一同嵌入。标题页的「制作与来源」可导出玉泉地图数据和许可文本。离线文件不需要另行请求模型、地图、字体或声音资源。

## 维护方式

以下生成命令从 `game/` 执行。请保留[旧包使用的入口](../assets.md)，以便早期用户找到本清单。

- [图集工具](../../game/areas/yuquan/tools/catalogue.mjs) 使用 [catalogue.html](../../game/areas/yuquan/tests/catalogue.html) 渲染模型。运行 `node areas/yuquan/tools/catalogue.mjs garage` 会重写车辆图集。无参数会重建全部图集。仅在相关模型发生变化时生成，核对 `portraitOrder`、`rideOrder` 和样式中的格子顺序。
- 永谦剧场的分发录音为 48 kHz 双声道、160 kbps。调整音轨要同步校准 [演出时钟](../../game/areas/yuquan/src/activities/concert/song.ts)、两档节拍、暂停接回、结算及离线播放。
- 引入新资源时记录原始页面、作者、许可、改动、输出路径和署名位置。来源不清的影像留在本地研究目录，不直接作贴图。
- 玉泉的[制作与来源](../../game/areas/yuquan/src/ui/handbook.ts)提供「导出地图数据」与「保存许可全文」。[舟山](../../game/areas/zhoushan/index.html)、[西溪](../../game/areas/xixi/index.html)、[华家池](../../game/areas/huajiachi/index.html)和[之江](../../game/areas/zhijiang/index.html)的「操作指南」提供各自的地图数据下载。
- [网页构建](../../game/tools/build.mjs)输出署名文件和各校区的地图数据库，[打包工具](../../game/tools/pack.mjs)将这些文件及 `SITE-SHA256.txt` 放进网页包。[署名组装](../../game/tools/areas.mjs)先纳入公共署名、项目与 Three.js 的许可，再按 [areas.json](../../game/areas.json) 顺序加入成品所含各校区的 `NOTICE.txt` 和 `licenses/` 中的许可。更新数据或署名时要同步核对游戏内导出与网页文件。

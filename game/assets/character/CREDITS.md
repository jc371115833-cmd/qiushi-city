# 漫游角色

七校共用的基础漫游角色、贴图和预览头像由 [sadlywo](https://github.com/sadlywo) 在[浙江大学舟山校区三维漫游](https://github.com/sadlywo/zju-zhoushan-walk/tree/e4dd448953d64157e32554345469ddae97616ea6)中制作和改编。本目录合并了舟山、西溪、华家池原有的同一套文件。原始素材的作者与许可列在下方，项目代码及配套文档采用 [MIT 许可](../../../LICENSE)。

## 羽澄 · 纸鹤邮便局

[羽澄](../../expansions/hazumi/hazumi.glb) 与分区明暗、描线、眉毛透发的着色方法来自 cclodty 的 [blender-anime-reconstruction 示例](https://github.com/cclodty/blender-anime-reconstruction/tree/main/examples/hazumi)，保留 [MIT 许可](../../expansions/hazumi/NOTICE.txt)。原 GLB 含 15 张贴图和 27 个面部控制，身体是静态站姿。[角色卡](hazumi.webp)由模型在游戏工坊中渲染。

[运行时骨骼](../../expansions/hazumi/hazumiRig.js)将校园动作映射至四肢、领口、披肩与裙摆。[共用材质](../../engine/avatar/illustratedPaint.js)按游戏中的灯光和镜头距离适配。[表情控制](../../expansions/hazumi/index.ts)使用模型原生变形键，工坊、校区与合影分别维护自己的表情和姿态。

## 校园学姐与迷你搭档

[沧澜](../../expansions/deepseek/)、[青梧](../../expansions/chatgpt/)和[栖霞](../../expansions/claude/)分别以 DeepSeek、ChatGPT 和 Claude 为创作主题。每位都有独立的学姐版和 Q 版（后缀 `-mini`）。六款是本项目原创的非官方设计，不含产品官方标识或第三方角色模型。造型、骨架、眼部形变、顶点配色和角色卡随项目采用 [MIT 许可](../../../LICENSE)。

在 `game/` 运行 `node tools/campus-cast/build.mjs` 从[造型源文件](../../tools/campus-cast/)生成六个自带骨架的 GLB，加 `--check` 可只做一致性比对。再运行 `node tools/campus-cast/cards.mjs`，用游戏的待机和招手动作在本地浏览器重新渲染 [9 至 14 号预览](guests/)。生成过程只用本地资源。角色骨架在七校共用[动作适配](../../expansions/characters/index.ts)，编号按[形象档案](../../platform/identity.ts)末尾追加。

## 写实人物

[头像目录](guests/)中 0 至 8 号是原九款写实造型。每套模型和对应的 NOTICE.txt 存放在[各自的扩展目录](../../expansions/)下，由[共用骨架适配](../../expansions/characters/index.ts)映射至游戏动作，保留各自的身高与服装。角色由 [khfsqwe818-jpg](https://github.com/jc371115833-cmd/qiushi-city/pull/25) 适配与整合。

- [Open Characters](https://github.com/ammosu/open-characters/tree/main/light) 提供 student-knit、student-pleat 和 lanky 的 LOD0，保留蒙皮与表情，移除原动画。模型、纹理和骨架适配使用 CC0 1.0。
- [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) 提供 Business_Male_01、Business_Male_02、Fire_Female_03、Fire_Male_01、Military_Female_01 和 Military_Female_02。已转为 GLB 并压缩纹理，保留原骨架和服装。[许可与署名](../../NOTICE.txt)。

## 林川和苏禾

[林川](grove-0.webp)和[苏禾](grove-1.webp)是两名虚构的成年大学生。角色卡取自工坊的三维模型。面部复用项目已有的写实皮肤图集和 MakeHuman 中性网格，分别调整五官与头身比例。[分层头发](../../engine/avatar/hairNatural.js)和[日常服装](../../engine/avatar/naturalClothes.js)由游戏程序构建。

两人默认身形取自 [Open Characters](https://github.com/ammosu/open-characters/tree/main/light) 的成年大学生原模 `lanky_lod0.glb` 和 `student-dress_lod0.glb`，原模型和骨架采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。运行 `node tools/read-open-students.mjs <OpenCharacters/light>` 可从两份原文件的网格、逆绑定矩阵重现[测量结果](../../platform/studentMeasurements.ts)。角色以 1.81 米和 1.65 米为目标身高分别等比换算，使用现有游戏骨架和动作，保留可编辑面部与换装。游戏包中未混入这两份原文件的 Walk、Wave 动画。

## 明远和书宁

[分层面部](../../engine/avatar/scholarFace.js)使用[共用头模](scholar-head.glb)，基于上面的羽澄模型和 [MIT 许可](../../NOTICE.txt)，在运行时重塑头部、眼睑、眉形与嘴部，用同一变换处理五官和表情。可在 game 目录运行 `node tools/extract-scholar-head.mjs` 从原模型重建头模。[提取脚本](../../tools/extract-scholar-head.mjs)仅保留面部网格、静态法线、所需纹理及表情位置变化。两套[发束](../../engine/avatar/scholarHair.js)和[造型曲线](../../engine/avatar/scholarLocks.js)按校园原画构建。身体和服装沿用下方的学生骨骼。角色卡[明远](anime-0.webp)和[书宁](anime-1.webp)取自工坊的实际渲染。

## 身体与动作

[`student.glb`](student.glb) 的人物、骨骼、基础贴图、参考姿势和挥手动画来自 tevy.dev 的
[Casual Walker v1](https://tevy.dev/models/casual-walker)，
按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。

[原始 GLB 文件](https://tevy.dev/models/casual-walker/v1/lod0.glb)

本项目将网格解压并将 KTX2 贴图转为内嵌 JPEG，调整了服装配色和蒙皮权重，
为角色制作了棒球帽和带有 ZJU 字样的双肩包。
待机、环顾、步行和跑步动作均在这个骨架上重新制作。脚部采用双骨骼逆向运动学，
根据鞋底蒙皮顶点的位置校准落地，并同步肩膀、手臂、髋部及背包的运动。
服装与配件为漫游场景设计，不代表校方指定服饰。

在[舟山原项目](https://github.com/sadlywo/zju-zhoushan-walk/tree/e4dd448953d64157e32554345469ddae97616ea6)根目录运行 `node ./tools/character/bake-gaits.mjs` 可以重新生成这些动作。
脚本读取现有模型中的参考姿势，保留几何体和贴图，直接更新本地模型文件。

## v3.1 脸型与表情

[`heads.glb`](heads.glb) 包含四套虚构人物的头部。没有使用真实师生的肖像。

- 头部拓扑、脸型和表情的基础数据来自 [MakeHuman hm08](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data)，由 MakeHuman 团队以 [CC0 1.0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) 发布。
- 皮肤、眼球、眉毛和睫毛来自 [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) 中的 CC0 素材。使用 young_asian_male、young_asian_female、young_caucasian_male、young_caucasian_female 的头部贴图区域，high-poly 眼球与 brown_eye 贴图，eyebrow001、002、004、008 和 eyelashes01。
- 在脚本中混合脸型与五官参数，细分曲面，重映射头部 UV，调整头颈连接，并生成眨眼与微笑的形态键。眉睫、眼睛和皮肤单独着色。发型与首饰由项目绘制，portrait 系列缩略图为角色预览实机渲染。
- 仓库已附带构建好的模型和贴图。若要重建网格，在舟山原项目根目录执行 `node ./tools/character/bake-faces.mjs <MakeHuman源代码中的makehuman/data目录> <解压的系统素材目录>`。第二个参数下应有 eyes、eyebrows 和 eyelashes 三个子目录。
- 在本项目 `game/` 下运行 `node tools/pack-heads.mjs <上述导出的 heads.glb> <新输出文件.glb>`。[打包工具](../../tools/pack-heads.mjs)只合并内容与格式均相同的 UV 和三角面索引，保留每张脸独立的顶点、法线与表情。用输出文件更新本目录的 `heads.glb` 后，运行 `node --test tools/pack-heads.test.mjs` 核对。

## 工坊头模与发型

六款标准头模 [studies.glb](studies.glb) 单独保存中性表面的顶点位置。与经典脸共用眼球、眉睫、皮肤 UV、颈部接口以及眨眼和微笑的相对位移。
使用 [MakeHuman hm08 的 CC0 形变数据](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets)，
在 [生成脚本](../../tools/sculpt-heads.mjs) 里设置各人的混合权重、细分、面颊平滑和边界保护。需要重建时，在 game 目录执行
`node tools/sculpt-heads.mjs <MakeHuman 的 makehuman/data 文件夹> <新输出文件.glb>`。工具检查顶点数量、UV 顺序及三角面索引。

[hair-cards.glb](hair-cards.glb) 取自 [CharacterCreator 的头发数据](https://github.com/kblood/CharacterCreator/blob/master/output/hair.json)
中 short02、short04、ponytail01、bob02 的网格与透明贴图。原始素材为 MakeHuman 系统发型，作者标明
[生成的发型文件使用 CC0](https://github.com/kblood/CharacterCreator/blob/master/LICENSE-NOTES.md)。
只抽取静态几何和纹理，未引入其程序代码、全身骨架或动作。由游戏在头骨坐标系下调整分缝、刘海、鬓角及长度。
标准脸的六款发型采用项目自建的[分层发束](../../engine/avatar/hairIllustration.js)。[面部着色](../../engine/avatar/illustration.js)使用中性头模坐标随捏脸变形。[原画穿搭](../../engine/avatar/campusWear.js)使用程序生成的服装网格和原有骨架。角色均为虚构，发型与身形可自由组合。

备用模型的[双人动漫脸部纹理](dawn.png)由 OpenAI 图像生成工具为明远和书宁两位虚构成年学生生成。[面部着色器](../../engine/avatar/dawn.js)把眼睑、眉弓、鼻翼和唇线定位到中性网格，单独渲染眼球、虹膜与高光。[发束](../../engine/avatar/hairAnime.js)和[衣饰](../../engine/avatar/campusDetails.js)由项目程序构建。

旧版[写实皮肤图集](portrait-atlas.png) 由 OpenAI 图像生成工具为本游戏生成，包含六张虚构成年角色的面部纹理。通过[第二套纹理坐标](../../engine/avatar/portraitSkin.js)对齐眼睑、鼻翼和唇线，眼球、睫毛和颈部单独处理。[写实发型](../../engine/avatar/hairReal.js)与原画共用发束路径，单独生成发梢、细丝和高光。工坊两套头像均由当前三维模型渲染。

## 七校区中的使用

- [角色外观](../../engine/avatar/appearance.js)沿用原有三套造型，另按玉泉的八套服装配色绘制衣料和配件。四种脸型使用 `skin-*.jpg`、`iris.jpg`、`brow*.png` 和 `lashes.png`。
- [选角界面](../../ui/world.ts)使用九张写实造型和六张主题造型 WebP 和十二张 `portrait-*.jpg`。文件名中的两位数字分别表示头饰与发型组合、脸型。[服装和头像对应表](../../engine/avatar/wardrobe.js)让新增的八套服装也能使用原有头像。
- 舟山、西溪、华家池和义乌通过[漫游选角](../../ui/roaming/spawn.js)接入人物。[之江角色](../../areas/zhijiang/src/actors.ts)和[海宁玩家](../../areas/haining/src/player.js)也沿用这套外观。[捏脸工作室](../../ui/avatar/studio.ts)将定制参数和穿搭写入[共享档案](../../gameplay/profile.ts)。
- [玉泉玩家](../../areas/yuquan/src/art/people/playerVisual.ts)和其他校区共用[角色选择规则](../../engine/avatar/selection.ts)。羽澄、九款写实造型和六款主题造型可在创意工坊分别安装和启用。未启用、加载失败或单文件版显示基础外观，保留已存角色。单文件版保留 JPEG 头像，导出的许可文本包含[共用角色署名](../../NOTICE.txt)。分发说明见[素材与署名](../../../docs/reference/assets.md)。

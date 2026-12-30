# 漫游角色

网页各校区共用的角色模型、贴图和预览头像由 [sadlywo](https://github.com/sadlywo) 在[浙江大学舟山校区三维漫游](https://github.com/sadlywo/zju-zhoushan-walk/tree/e4dd448953d64157e32554345469ddae97616ea6)中制作和改编。本目录合并了舟山、西溪、华家池原有的同一套文件。原始素材的作者与许可列在下方，项目代码及配套文档采用 [MIT 许可](../../../LICENSE)。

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

## 七校区中的使用

- [角色外观](../../engine/avatar/appearance.js)沿用原有三套造型，另按玉泉的八套服装配色绘制衣料和配件。四种脸型使用 `skin-*.jpg`、`iris.jpg`、`brow*.png` 和 `lashes.png`。
- [选角界面](../../ui/world.ts)使用十二张 `portrait-*.jpg`。文件名中的两位数字分别表示头饰与发型组合、脸型。[服装和头像对应表](../../engine/avatar/wardrobe.js)让新增的八套服装也能使用原有头像。
- 舟山、西溪、华家池和义乌通过[漫游选角](../../ui/roaming/spawn.js)接入人物。[之江角色](../../areas/zhijiang/src/actors.ts)和[海宁玩家](../../areas/haining/src/player.js)也沿用这套外观。[捏脸工作室](../../ui/avatar/studio.ts)将定制参数和穿搭写入[共享档案](../../gameplay/profile.ts)。
- [玉泉玩家](../../areas/yuquan/src/art/people/playerVisual.ts)在网页版按需加载模型，轻量画质、模型加载失败或单文件版使用程序绘制的人物。单文件版保留 JPEG 头像，导出的许可文本包含[共用角色署名](../../NOTICE.txt)。分发说明见[素材与署名](../../../docs/reference/assets.md)。

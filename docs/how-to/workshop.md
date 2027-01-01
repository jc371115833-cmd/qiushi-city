# 接入求是创意工坊

[玩家操作](../player/guide.md#求是创意工坊) · [七校运行架构](../explanation/architecture.md#可选扩展) · [测试](testing.md)

## 从哪个文件开始

在 `game/` 执行命令。基础网页打包全部已审核的模块文件，浏览器由玩家决定下载哪些。没有公共上传、远程代码执行或账号服务。离线玉泉只提供基础玩法。

| 现象 | 检查 |
| --- | --- |
| 点击没有提示，或操作没有交还 | [平台开关](../../game/platform/workshop/access.ts)、[工坊弹窗](../../game/ui/workshop/index.ts)、[机甲挂接](../../game/ui/workshop/flight.ts) |
| 文件缺失、下载或更新失败 | [构建脚本](../../game/tools/workshop.mjs)、[存储与校验](../../game/platform/workshop/storage.ts)、[缓存读取](../../game/platform/workshop/worker.js) |
| 启用状态、依赖或版本异常 | [目录](../../game/gameplay/workshop/catalog.json)、[规则](../../game/gameplay/workshop/rules.ts)、[资源清单与旧版兼容](../../game/gameplay/workshop/bundles.ts)、[队列与生命周期](../../game/gameplay/workshop/index.ts) |
| 换人、换校后外观错误 | [外观降级](../../game/engine/avatar/selection.ts)、[模型加载](../../game/engine/avatar/characterAsset.ts)、[共享档案](../../game/gameplay/profile.ts) |

## 入口与返回

大厅、暂停、世界手册和角色编辑器共用[同一个弹窗](../../game/ui/workshop/index.ts)。[列表与详情](../../game/ui/workshop/view.ts)按玩家目标组织。

| 入口 | 行为 |
| --- | --- |
| 发现 | 按名称、作者或分类找扩展。九款经典造型可整组安装，羽澄和六款校园搭档单独下载 |
| 已安装 | 逐项启停、试穿或调整机甲。总开关暂停全部扩展，重新打开时先校验文件再恢复各项选择 |
| 下载 | 查看队列、重试失败项、更新或取消。本次完成记录只保留到页面刷新。关闭工坊后下载继续 |
| 管理 | 「工坊偏好」恢复隐藏的按键提示和调整机甲。「空间管理」查看本机占用、卸载或单独确认清空设置 |

首次打开会先校验本机扩展。此时角色卡显示「校验中」，可以先编辑普通角色。安装记录读取意外中止时自动重试一次。若仍无法读取，工坊会暂时关闭写入，点「重新读取」可恢复。排查时先检查浏览器的存储权限，保留旧记录与已下载的文件。

**已启用只表示可用。** 只有确认角色才保存外观。两种试穿入口要分开处理。

- 从选角卡请求单件造型，关闭工坊时用 `dialog.close(id)` 返回已启用且下载完毕的模块，其余返回空字符串。[选角逻辑](../../game/ui/portraitMenu.ts)核对 `returnValue` 和启用状态后更新草稿。只下载、暂不或转到后台下载都保留上一次选择。
- 从工坊点「试穿」，先关闭工坊，再发送 `qiushi-try-outfit`。有编辑器就沿用当前草稿，否则由[大厅](../../game/areas/yuquan/src/entrance/welcome.ts)或[世界手册](../../game/ui/world.ts)打开临时编辑器。取消临时试穿时调用事件中的 `resume?.()` 恢复原页、筛选、滚动位置与焦点。

## 接入步骤

1. 运行最小示例 `node --import tsx --test expansions/example/tests/extension.test.ts`。它创建一个示例取景线模块，测试注册、开启、重复通知和释放。该示例只在测试中使用，不出现在游戏里。
2. 在 [expansions](../../game/expansions/) 建稳定 ID 目录，放资源、`NOTICE.txt` 和 `tests/*.test.ts`。按[素材规则](../reference/assets.md)登记来源。不同人物可共用同一个骨架入口。对照[羽澄](../../game/expansions/hazumi/index.ts)、[整套角色](../../game/expansions/characters/index.ts)和[机甲](../../game/expansions/lingxiao/index.ts)。
3. 填目录字段，给出中英文名字和说明、作者、许可、分类、模块版本、支持的游戏版本区间、依赖、冲突、能力、资源文件名和入口目录。版本区间采用 `>=4.4.0 <5.0.0` 格式。首版支持每模块一个独立 GLB 或 MP3 和入口关联的 JS、CSS。添加新格式须同时调整站点校验、静态服务和缓存类型。
4. 在宿主新建轻量适配器，只用静态写明的 `import()` 加载入口。同步更新[依赖边界](../../game/tools/runtime-graph.mjs)的入口白名单和 [Vite 分包](../../game/vite.config.ts)。不能从基础代码静态导入模块实现，也不能从模块读取某个校区的私有数据。特殊载具、画质和地图可沿用分类和能力声明，新能力须实现自己的宿主和释放测试。
5. 在[菜单](../../game/ui/workshop/)复用卡片和双语详情。设置由模块的 `defaults` 声明，新增可调参数也要补范围校验和界面。模型和音效从校验结果取地址，不使用存档里的脚本路径。游戏中由宿主传入人物、地形查询、视角、动作和音频接口。新增快捷键须经过[输入路由](../../game/platform/gameKeys.ts)，测试活动、驾驶、弹窗和输入框优先级。

## 增加整套角色

[人物列表](../../game/platform/identity.ts)中 `guestFiles` 的下标已写入存档。新角色只在末尾追加，展示分组与双语名称在[选角菜单](../../game/ui/portraitMenu.ts)维护。网页链接用稳定的模块 ID，如 `?student=chatgpt-mini#studio`，也兼容 `?student=guest12#studio`。未启用时只展示角色卡，点开详情后由玩家选择是否下载，不改原存档。

## 本机预览与公开资源

六款公开校园搭档的模型来自[建模脚本](../../game/tools/campus-cast/build.mjs)。`node tools/campus-cast/build.mjs --check` 可只读核对六款 GLB 与生成结果。修改造型后去掉 `--check` 重建，再运行 `node tools/campus-cast/cards.mjs`。[选角图脚本](../../game/tools/campus-cast/cards.mjs)先复查模型，再从公开模型渲染六张缩略图，并将两组文件的摘要写入[公开清单](../../game/tools/campus-cast/public.json)。构建和打包时由 [verifyPublicCast](../../game/tools/site.mjs) 核对仓库素材与成品，遇到不符先查生成输入，避免手改摘要。

[开发命令](../../game/tools/dev.mjs)只在监听 `127.0.0.1` 且检测到本机素材时启用专用预览。[开发配置](../../game/vite.config.ts)关闭该模式的统计与下载镜像。常规浏览器测试和公开构建使用仓库素材。本机模型、缩略图、截图和配置均留在本机，不能用来更新公开清单。

[导入资源清单](../../game/tools/campus-cast/imported.json)单独记录其余公开 GLB 和经典造型缩略图的源路径、SHA-256。替换这些素材时先核实来源与再分发许可，按[素材清单](../reference/assets.md)更新署名，再核对摘要。新增角色卡还要同步[选角资源范围](../../game/ui/portraitMenu.ts)。打包会拒绝未登记的模型、额外数字头像或摘要不符的文件。公开清单和导入清单都不记录私有模型摘要。

七校沿用相同的角色编号。正式包与开发服务分开保存[安装记录](../reference/codebase.md#存档兼容)，首次读取兼容旧记录。两者复用同一端口时，切换总开关或更新模块不会改写另一份安装清单。排查串用时核对[安装清单](../../game/gameplay/workshop/bundles.ts)和[缓存文件地址](../../game/platform/workshop/storage.ts)。切换模式后，原安装不匹配时由玩家选择更新，保留档案和其他模块。

## 接口与生命周期

| 调用 | 行为 |
| --- | --- |
| `requestModule(id?, source?)` | 省略 ID 打开工坊。快捷键尊重「不再提示」。主动点角色卡传 `selection`，即使关闭提示也可查看详情。两者均不会自行下载 |
| `isModuleEnabled(id)`、`moduleSettings(id)`、`moduleAsset(id, name)` | 读取已校验且生效的快照。禁用时不能请求文件 |
| `onModulesChanged(fn)` | 返回取消订阅函数。宿主也要在创建时检查当前状态，异步完成后再检查本次挂接是否仍有效 |
| `reportModuleError(id,error)` | 出错时撤下模块并报告本地错误。游戏继续运行，不上报错误原文 |
| `workshop.list()`、`subscribe(fn)` | 查看状态、版本、依赖、队列进度、当前版本大小 `bytes`、已安装版本大小 `storedBytes` 和还需下载的字节 `remaining` |
| `install(id,enable)`、`cancel(id)` | 下载或更新。传 false 只下载。按文件校验大小及 SHA-256，最后写入安装记录 |
| `enable(id,on)`、`setMaster(on)` | 全局暂停不改原有单项设置。禁用时释放监听、镜头、音频及运行时对象 |
| `configure`、`reset`、`uninstall`、`clearData` | 卸载保留设置，清空操作单独确认，不删除七校原有进度 |

同源同部署目录共享 IndexedDB 记录和 Cache Storage。暂时读不到缓存时保留安装记录。写入已打开的数据库失败时须重试，避免换用过期的备用记录。浏览器明确禁用缓存或数据库时，文件依次尝试 IndexedDB 和内存。仅在内存中保存的文件刷新后需重新安装。

下载失败保留旧记录，已校验的文件可复用。旧入口与新客户端不兼容时暂停启用，需玩家选择更新。服务工作线程仅返回本目录已缓存的带哈希资源，不缓存 HTML、统计接口或整个站点。浏览器禁用服务工作线程时，模型和声音可通过本地 Blob 使用，动态代码仍依赖浏览器自身的网络缓存。清除文件后下次进入会提示重新下载。开发服务使用源码模块，正式包还校验拆分的 JS 与 CSS。

[部署步骤](deploy.md)保持不变，请保留根目录 `workshop-sw.js`，通过 HTTPS 或本机回环地址测试。子路径依赖入口内的相对根目录。可选构建变量 `VITE_WORKSHOP_CDN` 指向以斜杠结尾、支持跨域读取的 HTTPS 镜像根目录，只用于正式包的模型和声音。开发资源和脚本始终从同源读取。

## 验收

- `node --import tsx --test tests/workshop.test.ts` 核对清单、缓存、下载和设置。改整套人物时加跑 `node --import tsx --test tests/characterAsset.test.ts expansions/characters/tests/campus-cast.test.ts`。
- `node tests/workshop.mjs --lobby` 快测大厅下载、启停和横屏布局。去掉 `--lobby` 再测试穿、取消后恢复焦点和义乌英文界面。运行 `npm run test:privacy` 复查匿名统计。提交前按[测试指南](testing.md)完成 `npm run verify` 与相关专项。
- `node tests/campus-controls.mjs` 用空档走七校并检查未安装时没有模块文件请求。`node tests/lingxiao.mjs` 测试合集、工坊与机甲，追加 `--touch` 验证触控。
- `npm run package:local` 后运行 `node tools/release-test.mjs --workshop`，用 ZIP 验证缓存丢失、更新回退、旧档恢复和禁用后的外观。这组验收和完整的 `npm run release` 还会执行[延迟贴图的逐帧试穿检查](../../game/tests/avatar-studio.mjs)。`--smoke` 只测入口与离线玉泉。核对传输量时分开记录首次访问、安装和换校，见[成品验收](testing.md#交付包与七校旅行)。

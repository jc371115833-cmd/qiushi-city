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

## 接入步骤

1. 运行最小示例 `node --import tsx --test expansions/example/tests/extension.test.ts`。它创建一个示例取景线模块，测试注册、开启、重复通知和释放。该示例只在测试中使用，不出现在游戏里。
2. 在 [expansions](../../game/expansions/) 建稳定 ID 目录，放资源、`NOTICE.txt` 和 `tests/*.test.ts`。按[素材规则](../reference/assets.md)登记来源。不同人物可共用同一个骨架入口。对照[羽澄](../../game/expansions/hazumi/index.ts)、[整套角色](../../game/expansions/characters/index.ts)和[机甲](../../game/expansions/lingxiao/index.ts)。
3. 填目录字段，给出中英文名字和说明、作者、许可、分类、模块版本、支持的游戏版本区间、依赖、冲突、能力、资源文件名和入口目录。版本区间采用 `>=4.4.0 <5.0.0` 格式。首版支持每模块一个独立 GLB 或 MP3 和入口关联的 JS、CSS。添加新格式须同时调整站点校验、静态服务和缓存类型。
4. 在宿主新建轻量适配器，只用静态写明的 `import()` 加载入口。同步更新[依赖边界](../../game/tools/runtime-graph.mjs)的入口白名单和 [Vite 分包](../../game/vite.config.ts)。不能从基础代码静态导入模块实现，也不能从模块读取某个校区的私有数据。特殊载具、画质和地图可沿用分类和能力声明，新能力须实现自己的宿主和释放测试。
5. 在[菜单](../../game/ui/workshop/)复用卡片和双语详情。设置由模块的 `defaults` 声明，新增可调参数也要补范围校验和界面。模型和音效从校验结果取地址，不使用存档里的脚本路径。游戏中由宿主传入人物、地形查询、视角、动作和音频接口。新增快捷键须经过[输入路由](../../game/platform/gameKeys.ts)，测试活动、驾驶、弹窗和输入框优先级。

## 接口与生命周期

| 调用 | 行为 |
| --- | --- |
| `requestModule(id?, source?)` | 省略 ID 打开工坊。快捷键尊重「不再提示」。主动点角色卡传 `selection`，即使关闭提示也可查看详情。两者均不会自行下载 |
| `isModuleEnabled(id)`、`moduleSettings(id)`、`moduleAsset(id, name)` | 读取已校验且生效的快照。禁用时不能请求文件 |
| `onModulesChanged(fn)` | 返回取消订阅函数。宿主也要在创建时检查当前状态，异步完成后再检查本次挂接是否仍有效 |
| `reportModuleError(id,error)` | 出错时撤下模块并报告本地错误。游戏继续运行，不上报错误原文 |
| `workshop.list()`、`subscribe(fn)` | 查看状态、版本、依赖、已装体积、还需下载的字节和队列进度 |
| `install(id,enable)`、`cancel(id)` | 下载或更新。传 false 只下载。按文件校验大小及 SHA-256，最后写入安装记录 |
| `enable(id,on)`、`setMaster(on)` | 全局暂停不改原有单项设置。禁用时释放监听、镜头、音频及运行时对象 |
| `configure`、`reset`、`uninstall`、`clearData` | 卸载保留设置，清空操作单独确认，不删除七校原有进度 |

同源同部署目录共享 IndexedDB 记录和 Cache Storage。下载失败保留旧记录，已校验的文件可复用。旧入口与新客户端不兼容时暂停启用，需玩家选择更新。服务工作线程仅返回本目录已缓存的带哈希资源，不缓存 HTML、统计接口或整个站点。浏览器禁用服务工作线程时，模型和声音可通过本地 Blob 使用，动态代码仍依赖浏览器自身的网络缓存。清除文件后下次进入会提示重新下载。开发服务使用源码模块，正式包还校验拆分的 JS 与 CSS。

[部署步骤](deploy.md)保持不变，请保留根目录 `workshop-sw.js`，通过 HTTPS 或本机回环地址测试。子路径依赖入口内的相对根目录。可选构建变量 `VITE_WORKSHOP_CDN` 指向以斜杠结尾、支持跨域读取的 HTTPS 镜像根目录，只用于数据文件。默认同源，无需 CDN。

## 验收

- `node --import tsx --test tests/workshop.test.ts` 核对目录损坏、缓存记录和旧入口兼容。`npm run verify` 检查依赖、文档、模块测试与各校路线。运行 `node tests/workshop.mjs` 验证取消、失败、合集、权限、横屏和英文。运行 `npm run test:privacy` 复查匿名统计。
- `node tests/campus-controls.mjs` 用空档走七校并检查未安装时没有模块文件请求。`node tests/lingxiao.mjs` 测试合集、工坊与机甲，追加 `--touch` 验证触控。
- `npm run package:local` 后执行 `node tools/release-test.mjs --workshop`，用 ZIP 验证缓存丢失、更新回退、旧存档恢复和禁用后的外观。`--smoke` 只验收入口与离线玉泉。比较下载量时分别记录首次访问、安装和换校的实际传输量，详见[成品验收](testing.md#交付包与七校旅行)。

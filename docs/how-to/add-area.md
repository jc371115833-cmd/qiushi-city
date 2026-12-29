# 新增校区

[文档首页](../README.md) · [架构边界](../explanation/architecture.md) · [玉泉实例](../../game/areas/yuquan/README.md) · [舟山实例](../../game/areas/zhoushan/README.md)

**先独立开发，再登记公开。** 下面用 `zijingang` 举例，当前游戏没有开放这个校区。需要独立加载、进出和保存的世界适合单独建区。若玩家能从现有街道连续骑到新景点，就在原区域扩图。所有命令从 `game/` 执行，沿用同一份锁文件。

## 1. 建立一个可预览的入口

在 `areas/zijingang/` 下创建以下文件。`README.md` 写明维护者、入口、世界原点、编号、存档、已知偏差与复测路线。`NOTICE.txt` 写清贡献者、来源及许可，需附全文的许可放在 `licenses/*.txt`。两份说明都要有内容。

```text
areas/zijingang/
├── README.md
├── NOTICE.txt
├── index.html
├── src/
│   ├── main.ts
│   └── walk.ts
└── tests/
    └── walk.test.ts
```

`index.html` 保留启动容器、状态、重试按钮和校区链接占位。不要复制其他校区的菜单或加载脚本。[Vite 配置](../../game/vite.config.ts)在开发和打包时都按登记表写入启动恢复逻辑和相对链接。

```html
<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>校区预览</title></head>
<body>
  <div data-boot>
    <p data-boot-status role="status">正在载入校园</p>
    <button hidden data-boot-retry>重新载入</button>
    <!-- area-links -->
  </div>
  <main><button id="walk">向前一步</button> <output>0</output> 米</main>
  <button hidden data-switch-area></button>
  <script type="module" src="./src/main.ts"></script>
</body>
</html>
```

在 `src/walk.ts` 写 `export const step=(x:number)=>Math.min(x+1,10)`。在 `src/main.ts` 接入按钮。以下示例只验证入口与边界，正式地图要等首帧绘制和输入绑定完成才报告就绪。

```ts
import {bindSwitcher} from '../../../platform/switcher'
import {step} from './walk'

bindSwitcher(document.querySelector('[data-switch-area]'))
const distance=document.querySelector('output')!
document.querySelector<HTMLButtonElement>('#walk')!.onclick=()=>{
  distance.value=String(step(Number(distance.value)))
}
window.dispatchEvent(new Event('campus-ready'))
document.querySelector<HTMLElement>('[data-boot]')!.hidden=true
```

用 `./tests/walk.test.ts` 覆盖移动和道路尽头。测试文件以 `.test.ts` 或 `.test.js` 结尾。

```ts
import assert from 'node:assert/strict'
import test from 'node:test'
import {step} from '../src/walk'

test('沿路向前，到尽头停下',()=>{
  assert.equal(step(0),1)
  assert.equal(step(10),10)
})
```

## 2. 在公开名单外验证

```sh
npm run dev -- --area zijingang
```

访问终端打印的 `/zijingang/` 地址。点到 10 米后再点，数字应保持 10。点「切换校区」，先取消，再前往已开放校区。确认正式校区的菜单没有草稿入口，用浏览器后退返回预览。另开终端执行下列命令。

```sh
npm run check -- --area zijingang
npm run test:area -- zijingang
```

第一条检查公开区域和指定草稿的 TypeScript，第二条只运行指定区域的单元测试。目录拼错或没有测试都会失败。普通 `npm run dev` 和正式构建只加载已登记的入口。草稿仍可能随 Git 公开，请勿放入私有资料。

## 3. 交付可玩内容

上面的示例只检查入口。接入完整游戏时先决定是否沿用[西溪的装配方式](../../game/areas/xixi/src/main.js)。符合手记场景的区域可以直接向 [playCampus](../../game/ui/notebook/play.js) 提供地图、站点、陈设、步行和车行路线、手记小游戏与地图下载地址。专用水面或多层车库可以参照[舟山](../../game/areas/zhoushan/src/main.js)向[漫游入口](../../game/ui/roaming/play.js)注入地图能力。保留同一套动作、切校和统计生命周期。

1. 用本区 ID 调用 [openProfile](../../game/gameplay/profile.ts)，在真正出场时调用 `visit()`。复用[动作表](../../game/engine/controls.ts)、[游戏循环](../../game/engine/timing.ts)和[衣柜](../../game/engine/avatar/wardrobe.js)。已有漫游入口会完成这些接线。自行组装场景时，在 `GameLoop.start()` 区分是否推进模拟与是否统计游玩。切后台清空输入，恢复时重读档案，让[帧调度](../../game/platform/frames.ts)统一管理下一帧。
2. 在[旅行站点](../../game/gameplay/travel.ts)登记可公开的地点名，区域入口把文字 ID 映射到本区实测的站点下标。保留 `gate` 安全落点。检查步行平面、朝向、墙体和进出路径。确认未知站点能回校门，刷新不会再次传送。
3. 接入[世界手册](../../game/ui/world.ts)时提供暂停、追逐限制、放弃提示、保存和退出回调。已有原生对话框的场景可复用 [campusSession](../../game/ui/roaming/session.js)。保留旧入口直达与返回，验证在存储拒绝时仍可游玩且不会丢弃当前活动。
4. 接入[共享界面](../explanation/architecture.md#共享界面)。向[地图目录](../../game/ui/map/directory.ts)提供地点、楼门、载具和可通行落点，向[任务板](../../game/ui/tasks/board.ts)提供任务步骤与可用动作。普通拍照可接入[漫游相机](../../game/ui/photo/roaming.ts)，保留本区的专用镜头。
5. 在本区测试验证生成点与结算。为新记录补[履历](../../game/gameplay/journey.ts)校验、旧档迁移及往返测试。正式登记前按下方清单验证分发。

- **场景**　用真实可走的出生点、路线、边界和返回入口替换示例。源码只引用本区的 `src/`、`assets/`、[共享层](../explanation/architecture.md#区域与平台)和已批准的依赖。资源用相对导入、字面量 `import.meta.glob` 或 `new URL('./model.glb',import.meta.url)`。大文件会独立生成带哈希的资源。新增文件格式要同步核对[构建规则](../../game/tools/site.mjs)、[容器白名单](../../deploy/.dockerignore)及[媒体类型](../../deploy/nginx.conf)。
- **故障**　遇到不可恢复的启动异常时派发 `new CustomEvent('campus-load-error',{detail:'可执行的恢复提示'})`。保留加载期间的返回入口。若超时后页面已有 `html.failed`，停止推进，避免迟到的成功回调覆盖错误。
- **存档**　使用区域 ID 前缀和稳定编号。[存储模块](../../game/platform/storage.ts)区分缺失、不可读和已变更。由本区验证字段，处理丢失焦点、退出活动和跨页恢复。不要在标题页自动覆盖旧档。
- **地图与署名**　把证据、日期和推断写进[地图分册](../map/README.md#校核记录模板)，从地图索引链接。同步[素材清单](../reference/assets.md)。若分发改编的 OSM 数据，参照[舟山导出](../../game/areas/zhoushan/tools/database.ts)提供 `database()` 返回 JSON 字符串，并核对游戏内的下载入口。
- **可选工具**　区内 `tools/` 可提供下表的入口，按需添加。不要为了对齐目录创建空脚本。

| 文件 | 约定 |
| --- | --- |
| `database.ts` | 返回数据，生成 `<id>-osm-odbl.json` |
| `labels.ts` | 导出 `jobs` 数组，每项为 `{id,title}`，以及 `places` 字符串数组。缺省为空。上报用区内稳定编号，参考[统计约定](../reference/codebase.md#可选的游玩统计) |
| `qa/smoke-check.mjs` | 公开后自动被浏览器测试发现。新增组要写入[专项表](../reference/test-suites.md)，调用时使用 `区域ID:组名` |
| `route-audit.ts`、`check-docs.mjs` | 前者由路线检查执行，后者导出 `checkAreaDocs(pages)` 校对本区文案 |
| `release.mjs` | 导出 `testRelease(session)` 做成品专项。缺省使用通用入口启动检查，见[成品测试](../../game/tools/release-test.mjs) |

## 4. 登记和撤回

[大厅目录](../../game/areas/yuquan/src/entrance/directory.ts)只通过构建生成的 data-destination 判断校区是否可进入，未列在目录里的正式校区会自动生成卡片。开发预览不加卡片、菜单或旅行入口，也不把预览资产引入正式构建。

在 [areas.json](../../game/areas.json) 的 `published` 数组末尾添加 `{"id":"zijingang","name":"紫金港校区"}`。ID 用小写英文字母开头，只含小写字母、数字和连字符，最长 32 位。ID 和名称各自唯一，保留字见[登记检查](../../game/tools/areas.mjs)。保留 `default` 和 `offline` 为 `yuquan`，维持旧链接和单文件版。重启开发服务。

1. 从[文档索引](../README.md)链接新区域的交接页，更新玩家路线、版本记录和署名。核对原有校区的代码无需改动。
2. 执行 `npm run verify`、`npm run test:browser -- --all` 和 `npm run release`，从子目录直达新区域，验证新旧校区往返、断网离线版、换装与旧档。若启用统计，再按[交付指南](deploy.md)生成新名称表并验收统计包。
3. 改公共工具时可用 `npm run test:expansion -- --browser` 在临时副本重演新增、按需加载、取消切换和撤回，完成后自动清理。无浏览器时用 `npm run test:expansion` 只验证预览、构建和打包。
4. 撤回新增区域时从 `published` 删除对应项，撤掉它在公开索引、测试表和菜单说明中的登记，重新生成成品。确认旧网址返回 404，保留存档键与旧版统计名称表备份。不要复用旧 ID。

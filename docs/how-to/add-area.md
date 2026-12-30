# 新增校区

[文档首页](../README.md) · [架构边界](../explanation/architecture.md) · [七校实例](../explanation/architecture.md#七个入口如何复用代码) · [测试与排障](testing.md)

独立加载、进出和保存的地图适合单独建区。若玩家能从现有街道连续骑到新景点，就在原区域扩图。

从 [`game/`](../../game/) 执行命令。先按[首次启动](../tutorials/getting-started.md)安装依赖。下面用尚未开放的 `zijingang` 演示一条 10 米的路，地点与距离只供接入测试。先在名单外跑通入口，再接入真实场景、验证和登记。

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
  <main><button id="walk" type="button">向前一步</button> <output>0</output> 米</main>
  <button hidden data-switch-area></button>
  <script type="module" src="./src/main.ts"></script>
</body>
</html>
```

在 `src/walk.ts` 写 `export const step = (x: number) => Math.min(x + 1, 10)`。下面是 `src/main.ts` 的完整内容。演示用地点 0 在起点，地点 1 在 10 米处，编号与第 4 节的例子一致。正式场景通过共享会话消费旅行参数，替换此处的直接读取。

```ts
import {landingIndex} from '../../../gameplay/campuses'
import {consumeArrival} from '../../../gameplay/travel'
import {bindSwitcher} from '../../../platform/switcher'
import {step} from './walk'

if (!document.documentElement.classList.contains('failed')) {
  const area = 'zijingang'
  const stop = landingIndex(area, consumeArrival(area) ?? 'gate')
  const distance = document.querySelector('output')!
  distance.value = stop === 1 ? '10' : '0'
  document.querySelector<HTMLButtonElement>('#walk')!.onclick = () => {
    distance.value = String(step(Number(distance.value)))
  }
  bindSwitcher(document.querySelector<HTMLButtonElement>('[data-switch-area]'))
  document.querySelector<HTMLElement>('[data-boot]')!.hidden = true
  window.dispatchEvent(new Event('campus-ready'))
}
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

访问终端打印的 `/zijingang/` 地址。起点应显示 0，点到 10 米后再点应保持 10。点「切换校区」后选择「留在这里」，数字应保持不变。再前往已开放校区，确认切换菜单和旅行列表里没有草稿。用浏览器后退返回预览。另开终端执行下列命令。

```sh
npm run check -- --area zijingang
npm run test:area -- zijingang
```

第一条在正常类型检查范围内加入草稿，第二条只运行该区测试。指定的目录不存在、入口格式错误或测试目录里没有用例都会报错。检查入口时先核对[读取规则](../../game/tools/areas.mjs)，尤其是文件名大小写、唯一的启动标记和唯一的模块脚本。区域名和目标链接由工具生成，不要手写 `data-area`、`data-destination`。

未登记时，[校区目录](../../game/gameplay/campuses.ts)仅提供 `gate`，索引为 0。即使 URL 带了 `anchor=quay`，演示也应从 0 米开始。预览不加入公开页面和正式构建。源码仍可能通过仓库公开，不要放入私有资料。

## 3. 交付可玩内容

先选与场景相近的入口。不要从别的校区导入实现或素材，按[依赖规则](../explanation/architecture.md#区域与平台)向公共层传入本区数据与回调。

| 场景 | 接入方式 |
| --- | --- |
| 地标与三站手记 | 对照[西溪](../../game/areas/xixi/src/main.js)和[华家池](../../game/areas/huajiachi/src/main.js)，用 [playCampus](../../game/ui/notebook/play.js) 传入站点、陈设、步行和车行路线、规则及小游戏 |
| 通用漫游加特色玩法 | [舟山](../../game/areas/zhoushan/src/main.js)和[义乌](../../game/areas/yiwu/src/main.js)通过 [playRoaming](../../game/ui/roaming/play.js) 复用移动、输入、界面与会话，注入本区建场和玩法 |
| 独立模拟或特殊地形 | 参照[玉泉](../../game/areas/yuquan/src/main.ts)、[之江](../../game/areas/zhijiang/src/main.ts)或[海宁](../../game/areas/haining/src/main.js)，自行连接 [GameLoop](../../game/engine/timing.ts)、[共享会话](../../game/ui/session/index.ts)与[界面](../explanation/architecture.md#七校共享界面) |

- **启动与输入**　首帧可见且输入已绑定后隐藏启动层并派发 `campus-ready`。不可恢复的错误派发 `new CustomEvent('campus-load-error',{detail:'可执行的恢复提示'})`。若页面已有 `html.failed`，停止迟到的成功回调。使用[动作表](../../game/engine/controls.ts)，关闭面板、失焦和转屏时清除按键与触点。
- **动作与追逐**　复用漫游入口时传入行人、地面和遮挡。独立场景参照[之江模拟](../../game/areas/zhijiang/src/game.ts)和[巡逻接入](../../game/areas/zhijiang/src/patrol.ts)，按固定步长依次推进动作、处理移动、结算接触。只上报实际命中或撞停前的速度，明确任务豁免，把追逐限制接到本地快旅与跨校出发两处。
- **模型与环境**　从[源码入口](../reference/codebase.md#源码入口)定位共用骨架、车架、树木和光照。用同一组位置生成树干与碰撞，检查上坡、变焦及切换昼夜后的画面。新增特色树或载具时保留本区几何与规则，复用通用部件。
- **到达与地图**　用 `session.arrival()` 取得本区索引。用 `index !== null` 分辨旅行与普通开始，保留有效的 0。各落点都要实测脚下高度、朝向、碰撞和出路。验证[地图](../../game/ui/map/)的预览、导航、取消和快旅，以及[任务板](../../game/ui/tasks/board.ts)预览时不会接取任务。
- **会话与保存**　独立场景用 [openProfile](../../game/gameplay/profile.ts) 接入共享档案，向 [createSession](../../game/ui/session/index.ts) 提供输入清理、时间暂存、保存、恢复和退出回调。沿用漫游入口时复用它已有的会话与循环。用本区前缀和[稳定编号](../reference/codebase.md#存档兼容)读写本地记录。仅在需要跨校解锁时扩展[履历](../../game/gameplay/journey.ts)校验。检查取消旅行、写入失败、跨页修改、退出回标题和重选起点。
- **地图与资源**　将来源、日期和未核实项写入[地图分册](../map/README.md#校核记录模板)，补[素材清单](../reference/assets.md)和本区署名。用相对导入、字面量 `import.meta.glob` 或 `new URL('./model.glb',import.meta.url)` 引用资源。新增格式同步核对[构建规则](../../game/tools/site.mjs)、[容器白名单](../../deploy/.dockerignore)与[媒体类型](../../deploy/nginx.conf)。

正式入口沿用[七校操作约定](../explanation/architecture.md#七校操作约定)。在共享会话接好车库借车、步行存点与返回、本校任务和地图。新场景先在地面、机甲和驾驶三种状态验证同一组快捷键，再验证活动能接管并交还按键。登记后用 [campus-controls.mjs](../../game/tests/campus-controls.mjs) 单跑新校区，合入前再跑全部校区。

正式登记前在本区的 `tools/` 下准备 `labels.ts`。最小演示使用下列内容。真实地图从本区地点表和任务表导出，避免重复维护。其余工具按需提供，下表路径相对该目录。

```ts
export const places = ['南门', '湖边码头']
export const jobs: {id: string, title: string}[] = []
```

| 文件 | 约定 |
| --- | --- |
| `labels.ts` | 导出 `places` 字符串数组和 `jobs` 数组，活动每项为 `{id,title}`。无统计活动时导出空数组，参考[西溪](../../game/areas/xixi/tools/labels.ts)。[契约测试](../../game/tests/campuses.test.ts)会读取每个正式区域的词典 |
| `database.ts` | 分发改编的 OSM 数据时，参照[舟山](../../game/areas/zhoushan/tools/database.ts)导出返回 JSON 字符串的 `database()`，核对 `<id>-osm-odbl.json` 和游戏内下载入口 |
| `qa/*-check.mjs` | [浏览器组](../../game/tools/browser-suites.mjs)按文件名自动发现，调用名为 `区域ID:组名`。在[专项表](../reference/test-suites.md)登记，新增 `smoke` 会加入默认组 |
| `route-audit.ts`、`check-docs.mjs` | 前者由[路线检查](../../game/tools/test-routes.mjs)加载，后者导出 `checkAreaDocs(pages)` 校对本区文案 |
| `release.mjs` | 导出 `testRelease(session)`。没有专用脚本时[成品测试](../../game/tools/release-test.mjs)使用通用启动和切换检查 |

## 4. 登记和撤回

[大厅目录](../../game/areas/yuquan/src/entrance/directory.ts)只通过构建生成的 `data-destination` 判断校区是否可进入，未列在目录里的正式校区会自动生成卡片。开发预览不加卡片、菜单或旅行入口，也不把预览资产引入正式构建。

在 [areas.json](../../game/areas.json) 的 `published` 数组末尾添加一项。保留 `default` 和 `offline` 为 `yuquan`，维持旧链接和单文件版。下面的演练数据与示例的 `labels.ts` 配套。正式登记前换成已验证的地点、车辆和活动。

```json
{
  "id": "zijingang",
  "name": "紫金港校区",
  "city": "杭州",
  "anchors": [
    {"id": "gate", "name": "南门", "index": 0},
    {"id": "quay", "name": "湖边码头", "index": 1}
  ],
  "dispatch": false,
  "vehicles": []
}
```

- `id` 以小写英文字母开头，只含小写字母、数字和连字符，最长 32 位。ID 和名称各自唯一，`city` 表示城市。名称、简称、城市与站名最长 32 个字符，去掉首尾空白。需要保留长校名时，可加 `shortName` 用于控件和明信片。保留字见[登记检查](../../game/tools/areas.mjs)。
- `anchors` 填稳定的旅行 ID、地图同名地点和本区地点表下标。首项必须是 `gate`，下标与本区地点表对应。例如，之江正门的 `index` 是 1，钟楼为 0。已有编号不能重排，地图坐标与镜头参数仍放在本区。
- `vehicles` 填本区真实可用的[车型 ID](../../game/gameplay/journey.ts)。若本区支持调车并已接入对应操作，才开启 `dispatch`。可选的 `unlocks` 形如 `[{"id":"fork","job":"cargo"}]`，只有本区存在对应任务且履历能读取完成记录时才可用。

**本地演练**　临时登记示例后重启开发服务。打开 `/zijingang/?travel=zijingang&anchor=quay` 应显示 10 米，未知站点应回到 0 米。演练后撤回示例登记。这个 10 米示例只能验证入口和落点。

**正式接入**　使用可玩场景登记。`npm run verify` 里的[跨校契约测试](../../game/tests/campuses.test.ts)核对落点、地图名称、车库和成绩。

1. 从[文档索引](../README.md)链接新区域的交接页，在[选站表](../player/guide.md#选站和出发)填写校区名和用顿号分隔的全部落点，更新玩家路线、版本记录和署名。完整的 `npm run release` 会对每个正式校区运行[共享界面测试](../../game/tests/interface.mjs)。核对标题、地图、任务板、[取景](../../game/tests/photo.mjs)和旅行。新校区的骑行方式若有不同，同步调整骑行、刹车或起跳以及转屏用例。
2. 按[测试与排障](testing.md)运行本区专项、`npm run test:browser -- --all` 和含 `verify` 的 `npm run release`，从子目录直达新区域，验证新旧校区往返、换装与旧档。断网打开玉泉单文件版，确认只能进入玉泉。其余介绍卡标为「查看网页版」，离线包不内置在线开放名单。若启用统计，再按[交付指南](deploy.md)生成新名称表并验收统计包。
3. 改公共工具时可用 `npm run test:expansion -- --browser` 在临时副本重演新增、按需加载、取消切换和撤回，完成后自动清理。无浏览器时用 `npm run test:expansion` 只验证预览、构建和打包。
4. 撤回新增区域时从 `published` 删除对应项，撤掉它在公开索引、测试表和菜单说明中的登记，重新生成成品。确认旧网址返回 404，保留存档键与旧版统计名称表备份。不要复用旧 ID。

# 修改一处校园地标

[文档首页](../README.md) · [实景分册](../map/README.md) · [坐标与高度](../reference/codebase.md#坐标与高度) · [复拍命令](testing.md#地图和建模)

先在[校区分册](../map/README.md)查现场依据和未确定项，记录同一个地点的站位、朝向和截图。下列命令从 `game/` 执行。

## 按校区找数据和测试

| 校区 | 位置、建筑与通行 | 适合对照的浏览器专项 |
| --- | --- | --- |
| 玉泉 | [世界数据](../../game/areas/yuquan/src/world/) · [模型](../../game/areas/yuquan/src/art/) | `yuquan:finder`，食堂见下例 |
| 舟山 | [场地](../../game/areas/zhoushan/src/grounds.js) · [导航](../../game/areas/zhoushan/src/navigation.js) | `zhoushan:tour` |
| 西溪 | [站点](../../game/areas/xixi/src/xixi.js) · [到访判定](../../game/areas/xixi/src/locations.js) · [行人和车流](../../game/areas/xixi/src/routes.js) | `xixi:adventure` |
| 华家池 | [站点](../../game/areas/huajiachi/src/huajiachi.js) · [到访判定](../../game/areas/huajiachi/src/locations.js) · [行人和车流](../../game/areas/huajiachi/src/routes.js) | `huajiachi:adventure` |
| 之江 | [地形](../../game/areas/zhijiang/src/campus.ts) · [建筑](../../game/areas/zhijiang/src/buildings.ts) · [山路](../../game/areas/zhijiang/src/route.ts) | `zhijiang:smoke` |
| 义乌 | [站点](../../game/areas/yiwu/src/yiwu.js) · [到访判定](../../game/areas/yiwu/src/locations.js) · [地图列表](../../game/areas/yiwu/src/mapRows.js) · [路线](../../game/areas/yiwu/src/routes.js) | `yiwu:walks` |
| 海宁 | [地点](../../game/areas/haining/src/places.js) · [地面](../../game/areas/haining/src/ground.js) · [桥](../../game/areas/haining/src/bridge.js) | `haining:smoke` |

1. 运行本校的[最短复测](../README.md#七校交接)，例如 `npm run test:area -- haining` 和 `npm run test:browser -- haining:smoke`。改动前后从同一位置复拍。专项覆盖不了的地点要手动走一遍。
2. 分别检查可见轮廓、脚底高度、墙体碰撞和朝向。试试从两侧走近、下车、进楼、换层、拍照和返回。搜索地点后只预览，再设置导航，最后测试直达。地图、实景、角色落点应一致。
3. 若涉及[跨校到达点](../../game/areas.json)，保留既有 ID 和下标含义。核对[存档兼容](../reference/codebase.md#存档兼容)，运行 `node --import tsx --test tests/campuses.test.ts` 与 `npm run test:routes`，再从另一校区实际到站。改共享地图还要执行 `npm run test:interface`。
4. 按[校核记录模板](../map/README.md#校核记录模板)写清依据、估算、测试与未核实项，按[测试指南](testing.md)完成验证。

## 示例 · 玉泉怡膳堂双梯

以下定位和复拍命令针对玉泉。本例要让外观、脚底支撑、镜头和地图落点相互吻合。

### 确定改动范围

1. 从[食堂分册](../map/yuquan/dining.md)核对朝向、楼层、楼梯和资料日期。区分怡膳堂与二食堂。发现依据相互冲突时，记录冲突与待补拍角度。
2. 打开[地点与取景数据](../../game/areas/yuquan/src/world/places.ts)核对名称。怡膳堂是地点 `59`，双梯是摄影点 `34`，二食堂是地点 `12`。查[固定机位表](../../game/areas/yuquan/tools/views/dining.mjs)确认视角。在改动前先拍一次，改动后用相同视口和天气复拍。

```sh
node areas/yuquan/tools/arrivals.mjs 59 shot34
node areas/yuquan/tools/scenery.mjs ysDoor ysTurn --people
```

把首轮图片另存到 `artifacts/` 下的独立目录，同名复拍会更新图片。修字号、配色时可直接定位模型。遇到位置或通行偏差时先查共享空间数据。增加或重命名地点时核对[旧档编号](../reference/codebase.md#存档兼容)、[统计名称表](../reference/codebase.md#可选的游玩统计)和本区交接页。玉泉的地点与校门数量还要同步到[玩家指南的玉泉放学路线](../player/guide.md#玉泉放学路线)。

### 按问题定位

| 现象 | 先查的文件 | 修改后确认 |
| --- | --- | --- |
| 门洞堵住、踏步悬空 | [楼体和楼梯参数](../../game/areas/yuquan/src/world/dining/yishan.ts) · [碰撞](../../game/areas/yuquan/src/world/campus.ts) · [移动](../../game/areas/yuquan/src/simulation/motion.ts) | 旧的通用楼体碰撞已给门洞让路。由下到上、由上到下各走一遍，检查半层、梯下和入口 |
| 梯身或栏杆错位 | [食堂模型](../../game/areas/yuquan/src/art/dining/yishan.ts) · [双梯模型](../../game/areas/yuquan/src/art/dining/yishanStairs.ts) | 共享尺寸与基面，检查坡地是否重复抬高。近景、远景和镜头遮挡都要复看 |
| 进屋仍淋雨、地图切错层 | [遮雨](../../game/areas/yuquan/src/world/shelter.ts) · [室内地图](../../game/areas/yuquan/src/ui/map/indoorMap.ts) | 同一平面坐标分别测试一楼、二楼和楼梯，记录脚底世界高度 |
| 找不到店名或传送卡墙 | [检索](../../game/areas/yuquan/src/navigation/directory.ts) · [地点和镜头](../reference/codebase.md#地点与镜头) | 搜索、步行、驾车、下车、快旅和取景逐项核对。保留旧存档使用的编号 |

### 验收并记录

```sh
npx tsx --test areas/yuquan/tests/yishan.test.ts areas/yuquan/tests/survey.test.ts
npm run test:browser -- meal finder
npm run verify
```

重跑[确定改动范围](#确定改动范围)中的 `arrivals` 和 `scenery`，分别对照入口和半层折返处。检查地图到达日志末尾的 `issues []`，再手动沿两侧楼梯往返、进门取餐并离开，确认没有卡住或穿墙。改过周边树木、路灯或道路时检查 NPC 通行和两种导航路线。把证据、推定项、机位及未测设备写入[对应分册](../map/README.md#校核记录模板)。只更新相关地标，原始参考影像留在本地。

### 仅在需要时重算地形

日常开发直接使用[入库数据](../../game/areas/yuquan/src/data/)。改校内地基拟合时，在独立 Python 3.12 虚拟环境中运行下列命令。[地基脚本](../../game/areas/yuquan/tools/map/bake_grades.py) 从 `yuquan.json` 和 `relief.json` 重建 `levels.json`，会覆盖入库数据。先保留已有差异。

```sh
python -m pip install numpy==2.3.5 scipy==1.17.1 shapely==2.2.0
python areas/yuquan/tools/map/bake_grades.py
npm run test:browser -- grade
npm run test:routes
```

更新原始地图或山体时再检查 [bake_map.py](../../game/areas/yuquan/tools/map/bake_map.py) 和 [bake_relief.py](../../game/areas/yuquan/tools/map/bake_relief.py)。两者可能联网并使用 `reference/` 缓存。保留来源与处理日期，核对建筑 ID、校界和地形接缝，按[素材与署名](../reference/assets.md)复查数据许可。

# 之江校区

求是之城项目组维护。入口为 `/zhijiang/`。从中心草坪望向同怀堂，按 J 接手记，按 Y 旅行，按 Esc 暂停查看旅行履历，按 K → 出生点回到选角页。离线单文件只含玉泉。校门旧题字、建筑与路径的来源及偏差见[校核记录](../../../docs/map/zhijiang.md)，素材见[署名](NOTICE.txt)。

## 开发入口

| 目标 | 文件 |
| --- | --- |
| 页面、手记和控制 | [入口](index.html) → [主循环](src/main.ts)、[旅行、时段与键位](src/session.ts)、[指针和按键](src/input.ts)、[面板](src/panels.ts)、[样式](src/style.css) |
| 平面、地形和移动 | [底图](src/zhijiang.json)、[校园数据与碰撞](src/campus.ts)、[游戏模拟](src/game.ts)、[导航](src/route.ts)、[小地图](src/map.ts)、[地图标注避让](src/callouts.ts) |
| 建筑、景观和机位 | [材质与实例批次](src/art.ts)、[建筑与室内](src/buildings.ts)、[分馆铺地和投影](src/room-floor.ts)、[山林](src/landscape.ts)、[球场](src/courts.ts)、[桥面和倒影](src/pond.ts)、[江岸](src/waterfront.ts)、[双层桥和航道](src/river-route.ts)、[跑道轨迹](src/track.ts)、[漫游角色](src/actors.ts)、[视角和出图](src/view.ts)、[分辨率预算](src/fidelity.ts) |
| 路线与导览 | [引导线与沿路距离](src/navigation.ts)、[观光车路线和转向](src/tour.ts)、[观光车模型](src/shuttle.ts)、[单车传动](src/bicycle.ts) |
| 校时、骑行和复拍 | [手记与存档](src/journal.ts)、[复拍目标](src/photography.ts)、[六景插画](src/folio.ts)、[统计名](tools/labels.ts)、[ODbL 数据导出](tools/database.ts) |
| 外立面与山居速写 | [立面与坡屋顶](src/facade.ts)、[两斋与科学馆](src/early-halls.ts)、[教学楼与生活服务门厅](src/fronts.ts)、[山居](src/cottages.ts)、[写生点与校验](src/sketches.ts)、[答题面板](src/sketchbook.ts)、[立面画与长卷](src/house-art.ts) |
| 月轮放映会 | [食堂和服务区](src/amenities.ts)、[任务和楼层](src/screening.ts)、[筹备与印票](src/club.ts)、[实景镜头路径](src/cinema.ts) |
| 月轮藏书票 | [外文馆和学术共享空间](src/reading-rooms.ts)、[家具与通道](src/reading-plan.ts)、[配对与套准](src/plates.ts)、[票面绘制](src/bookplate.ts)、[借版与压印](src/printing.ts) |

原点 WGS84 `(120.120, 30.195)`。东向 E、南向 S 的米数旋转为 `x=0.788E-0.616S`、`z=0.616E+0.788S`。平面图北向右上，玩家朝向 0 看向 −Z。楼宇锚点在楼外，楼门和开放楼层另有坐标。八栋楼中，学生活动中心与访客中心各有两层。手绘图只作相对位置参考。楼高、台阶、室内、坡度、桥面和边界留量均按游玩需要调整。

26 个地点的菜单从 01 开始，地点数组与统计从 0 开始。地点顺序保留，新增地点往后排。校时顺序为 `main → library → bridge → clock`，到钟楼后再敲钟。骑行从正门开始，路标序号从 1 开始，0 是出发点。菜单打开时模拟暂停。

角色、脸型、天气与时钟由[共享档案](../../gameplay/profile.ts)管理。原来的松青、朱砂与靛蓝分别接入松风、枫叶红与求是蓝，保留本地三色编号。标题页提供三套快捷选择，K → 角色可切换完整衣柜。跨区可从之江正门、钟楼、图书馆和情人桥到站，不会改写个人存点和原出生点。

本地键 `zhijiang.journal.1` 保存出发地点、可选的室外个人存点、服装、时段、到访、复拍和山居速写 ID、校时进度与解锁、放映筹备和票面、借入的图版 `loan` 与已印编号 `prints`、骑行最佳秒数和投篮命中。刷新不恢复进行中的计时赛、观光车、放映或取景状态。照片只在玩家主动保存时导出。标题页不自动写档。存储被禁用或被另一个标签页改写时给出提示，参见[存档兼容](../../../docs/reference/codebase.md#存档兼容)。

## 最短复测

在 `game/` 下运行下列命令。

```sh
npm run test:area -- zhijiang
node --import tsx areas/zhijiang/tools/route-audit.ts
npm run test:browser -- zhijiang:smoke zhijiang:adventure zhijiang:photos zhijiang:cinema zhijiang:prints
```

运行 `npm run dev -- --area zhijiang`，进入终端所示地址。按 F 骑车，沿草坪绕到慎思堂，按 F 下车。M → 楼宇入口 → 图书馆，E 进入阅览室，I 退出。按 J 校时，中途刷新后检查下一站。敲钟后保存明信片。选古建复拍检查六个细节，斜看后重新对焦。骑上月轮山时检查路标顺序和退赛。

J → 藏书票，检查未借版时五号楼的提示。去四号楼按 E 选线版和同名色版，刷新确认本地保留图版。去五号楼拖动对准，横屏后按方向键微调，压印并保存。两馆都要检查从室外直达楼门、I 进楼、步行到活动点和原路出楼。

在西斋按 3 俯瞰，O 存点。M → 山路观光车，切换 1 和 2 查看驾驶座与路面，空格停车和恢复，W 接管，F 下车。检查桥边三种时段与轻量模式，R 返回西斋。手机试摇杆、双指缩放、横竖屏切换和进出面板。用 I 进楼、G 到活动点、E 开始，测试 L 换层和 I 从负一层出楼。按 J 选月轮放映会，先去邮递站检查前置提示，再在超市领单、下楼取件，完成其余三项。去文创店印票，在小礼堂检查片头、暂停、跳转、剧照下载与退场。在写生簿里换站，确认答题面板后方已切到正确建筑，在夜间与俯瞰视角检查答题时的白天近景和退出后的还原。设置环境变量 `QIUSHI_SCENERY=1` 可在浏览器专项中复拍。用 T 切换原分校键位，检查 N 手记、V 镜头、B 进楼、K 存点和 E 上下车，切回统一键位再按 Y 跨区。完整路线见[玩家指南](../../../docs/player/guide.md#之江校区)。

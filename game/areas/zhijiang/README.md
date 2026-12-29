# 之江校区

由 ljy6978 贡献，求是之城项目组维护。入口为 `/zhijiang/`。从中心草坪望向同怀堂，按 J 接手记，按 Y 旅行，按 Esc 暂停查看旅行履历，按 K 换装，回到主菜单后可选择起点。离线单文件只含玉泉。校门旧题字、建筑与路径的来源及偏差见[校核记录](../../../docs/map/zhijiang.md)，素材见[署名](NOTICE.txt)。

## 开发入口

| 目标 | 文件 |
| --- | --- |
| 页面、手记和控制 | [入口](index.html) → [主循环](src/main.ts)、[起点](src/home.ts)、[游玩界面](src/hud.ts)、[旅行、时段与键位](src/session.ts)、[指针和按键](src/input.ts)、[面板](src/panels.ts)、[活动进度](src/activities.ts)、[样式](src/style.css) |
| 平面、地形和移动 | [底图](src/zhijiang.json)、[校园数据与碰撞](src/campus.ts)、[游戏模拟](src/game.ts)、[统一步进](../../engine/timing.ts)、[山地光照](src/lighting.ts)、[步行与骑行寻路](src/route.ts)、[大小地图与等高线](src/map.ts)、[楼宇、主题与路线预览](src/atlas.ts)、[地图标注避让](src/callouts.ts)、[旧称与活动地点查找](src/directory.ts) |
| 建筑、景观和机位 | [材质与实例批次](src/art.ts)、[建筑与室内](src/buildings.ts)、[分馆铺地和投影](src/room-floor.ts)、[山林](src/landscape.ts)、[球场](src/courts.ts)、[桥面和倒影](src/pond.ts)、[江岸](src/waterfront.ts)、[双层桥和航道](src/river-route.ts)、[跑道轨迹](src/track.ts)、[漫游角色](src/actors.ts)、[视角和出图](src/view.ts)、[分辨率预算](src/fidelity.ts) |
| 路线与导览 | [引导线、沿路距离与爬升](src/navigation.ts)、[观光车路线和转向](src/tour.ts)、[观光车模型](src/shuttle.ts)、[单车传动](src/bicycle.ts) |
| 校时、骑行和复拍 | [手记与存档](src/journal.ts)、[复拍目标](src/photography.ts)、[六景插画](src/folio.ts)、[统计名](tools/labels.ts)、[ODbL 数据导出](tools/database.ts) |
| 外立面与山居速写 | [立面与坡屋顶](src/facade.ts)、[两斋与科学馆](src/early-halls.ts)、[教学楼与生活服务门厅](src/fronts.ts)、[山居](src/cottages.ts)、[写生点与校验](src/sketches.ts)、[答题面板](src/sketchbook.ts)、[立面画与长卷](src/house-art.ts) |
| 月轮放映会 | [食堂和服务区](src/amenities.ts)、[任务和楼层](src/screening.ts)、[筹备与印票](src/club.ts)、[实景镜头路径](src/cinema.ts) |
| 古树寻访 | [站位与物种](src/grove.ts)、[古树与铭牌](src/heritage-trees.ts)、[叶形与叶谱](src/leaf-art.ts)、[擦印与键盘](src/leaf-book.ts)、[竖屏布局](src/leaf-book.css) |
| 钱塘巡桥 | [江岸和栈桥](src/embankment.ts)、[月轮桥廊](src/gallery.ts)、[船模和埠头](src/boatyard.ts)、[江面倒影](src/river-surface.ts)、[航向、碰撞与成绩](src/voyage.ts)、[操作面板](src/helm.ts)、[触控布局](src/helm.css)、[仪表图与航迹卡](src/river-chart.ts) |
| 山窗校刊 | [选题和稿件](src/gazette.ts)、[报摊与采访点](src/newsstand.ts)、[取景](src/press-camera.ts)、[交谈与付印](src/newsroom.ts)、[头版绘制](src/press-art.ts)、[纸张和版式](src/press.css) |
| 月轮藏书票 | [外文馆和学术共享空间](src/reading-rooms.ts)、[家具与通道](src/reading-plan.ts)、[配对与套准](src/plates.ts)、[票面绘制](src/bookplate.ts)、[借版与压印](src/printing.ts) |

原点 WGS84 `(120.120, 30.195)`。东向 E、南向 S 的米数旋转为 `x=0.788E-0.616S`、`z=0.616E+0.788S`。大地图北向右上，小地图随玩家转向，朝向 0 看向 −Z。楼宇锚点在楼外，楼门和开放楼层另有坐标。八栋楼中，学生活动中心与访客中心各有两层。手绘图只作相对位置参考。楼高、台阶、室内、坡度、桥面和边界留量均按游玩需要调整。

32 个地点的菜单从 01 开始，地点数组与统计从 0 开始。地点顺序保留，新增地点往后排。校时顺序为 `main → library → bridge → clock`，到钟楼后再敲钟。骑行从正门开始，路标序号从 1 开始，0 是出发点。菜单打开时模拟暂停。

[路线复测](tools/route-audit.ts)从每一站分别前往 32 个地点与 8 个楼门。步行和骑行各 1,280 条。固定网格只缓存静态障碍的通行判断，两种移动方式独立，玩家和目标到网格之间的短距离接驳每次重新计算。若引入会开闭的障碍，须同步更新通行判断。

角色、脸型、天气与时钟由[共享档案](../../gameplay/profile.ts)管理。原来的松青、朱砂与靛蓝分别接入松风、枫叶红与求是蓝，保留本地三色编号。选择起点时可选 11 套穿搭与四张基础面孔，毕业外套沿用玉泉解锁条件。K → 角色可进入精细捏脸。用 WASD 或方向键移动，移动鼠标环视，按住 Alt 临时操作界面。反引号切换鼠标锁定，滚轮或双指缩放。数字 0 或小键盘 0 也能上下车。骑行按住 Shift 冲刺，按住空格刹车。跨区可从之江正门、钟楼、图书馆和情人桥到站，不会改写个人存点和原出生点。

[导览](src/atlas.ts)复用[地图目录](../../ui/map/directory.ts)。点地点预览路线，点「快旅」才移动。楼宇可选「进楼」或「门口」，地点列表保留室外摄影机位。「找车」可预览单车路线，点「骑上」直接上车。骑行导航到图书馆入口会先引导到台阶，下车后继续步行到门口。

日照、夜景和水面跟随共享时钟渐变。用 `?time=dusk` 或 `?time=night` 预览时，存档和跨校旅行仍使用真实游戏时钟。

[统一任务板](../../ui/tasks/dialog.ts)展示九项活动，预览不会接取或中止任务。校时和骑行沿用 `chime`、`ascent` 统计。普通摄影使用[共享取景器](../../ui/photo/roaming.ts)，古建复拍保留对焦和机位判定，放映期间可导出剧照。

本地键 `zhijiang.journal.1` 保存出发地点、可选的室外个人存点、服装、时段、到访、复拍和山居速写 ID、校时进度与解锁、放映筹备和票面、借入的图版 `loan` 与已印编号 `prints`、骑行最佳秒数和投篮命中。`paper` 最多保留一份在编稿和两期已刊稿。采访选择、机位与已刊的版式、标题均用编号记录，制版画面不写入存档。重编时保留已刊稿，付印后替换。旧存点碰到新摊位或操控桌会移到桌前，碰到桥廊栏杆会移到廊内。起点页试穿在出发时保存，若另一页修改了角色则保留该页的新装束，并提示重新选择。`leaves` 只记 `sweetgum` 与 `camphor`，未完拓印不写入。原存点若落进加宽的树干，读档时只向外移到可通行处。可选的 `voyage` 记录模型艇最快完航的用时、里程、所过桥孔与最多 180 点航迹，`surveyed` 保存成功靠泊的不同桥孔编号。刷新不恢复进行中的计时赛、观光车、巡桥、放映或取景状态。照片只在玩家主动保存时导出。标题页不自动写档。存储被禁用或被另一个标签页改写时给出提示，参见[存档兼容](../../../docs/reference/codebase.md#存档兼容)。

## 最短复测

在 `game/` 下运行下列命令。

```sh
npm run check -- --area zhijiang
npm run test:area -- zhijiang
node --import tsx areas/zhijiang/tools/route-audit.ts
node tests/interface.mjs zhijiang
node tests/photo.mjs zhijiang
npm run test:browser -- zhijiang:smoke zhijiang:adventure zhijiang:photos zhijiang:cinema zhijiang:prints zhijiang:grove zhijiang:voyage zhijiang:gazette
```

运行 `npm run dev -- --area zhijiang`，进入终端所示地址。按 F 骑车，沿草坪绕到慎思堂，按 F 下车。M 中搜索同怀堂、05、5 号楼和外文馆，核对地图编号和活动地点。选山居速写并搜「红房」，应只剩上下两处。清空后选月轮藏书票，核对未借版时优先选中四号楼、借版后优先选中五号楼。恢复「全部主题」。切到「楼宇入口」再搜灰房，确认无结果时无法直达，清空后恢复八个入口。搜中文馆、选图书馆门口，E 进入阅览室，I 退出。步行时按 6 切换人像，P 拍照，检查原图与明信片可分别保存。按 J 校时，中途刷新后检查下一站。敲钟后保存明信片。选古建复拍检查六个细节，斜看后重新对焦。骑上月轮山时检查路标顺序和退赛。

J → 藏书票，检查未借版时五号楼的提示。去四号楼按 E 选线版和同名色版，刷新确认本地保留图版。去五号楼拖动对准，横屏后按方向键微调，压印并保存。两馆都要检查从室外直达楼门、I 进楼、步行到活动点和原路出楼。

从 J → 山窗校刊到 30 山窗报摊，按 E 选题，去 31 排练记录台找闻夏或 32 流动书车找林择。改问后刷新，从手记继续。选择配图，返回报摊切换标题和横竖版。检查两份报纸、报架、撤稿、重印、展开正文和 PNG 导出。设置 `QIUSHI_SCENERY=1` 运行 `zhijiang:gazette`，对照横竖屏中的桌前人物、四幅配图和两版头条。

从 J → 古树寻访到 28 坡道枫香。按 E，先在空白处涂擦，再涂一小片后退出，检查手记。重新擦满 75%，从地图导航到 29 三号楼古樟。试一下方向键、横竖屏和读档后导出叶谱。Y → 履历中，未完成时可定位下一站。两张叶拓和义乌三座亮起的风筝台可解锁「风与叶」双校纪念画。

M 选「钱塘巡桥」，从 27 月轮桥廊沿步道往前走，向右转到 16 望江台。靠近操控桌，按 E 打开试航面板。从「巡桥水域」预选第 12 孔，检查望江台的航向预览。进船后退出，下一次应恢复自动选孔。用 W 前进，在红白标尺旁和南埠按住空格制动。中途按 A 或 D 手动转向，按 G 恢复辅助。试试船头视角、暂停与中途退出。走完全程后导出本次航迹，刷新后在 J → 钱塘巡桥检查最快航迹和已巡孔数。切横屏后复查控制区和暂停菜单。

在西斋按 3 俯瞰，O 存点。M → 找车 → 山路观光车 → 乘坐，切换 1 和 2 查看驾驶座与路面，空格停车和恢复，W 接管，F 下车。检查桥边三种时段与轻量模式，R 返回西斋。手机试摇杆、双指缩放、横竖屏切换和进出面板。用 I 进楼、G 到活动点、E 开始，测试 L 换层和 I 从负一层出楼。按 J 选月轮放映会，先去邮递站检查前置提示，再在超市领单、下楼取件，完成其余三项。去文创店印票，在小礼堂检查片头、暂停、跳转、剧照下载与退场。在写生簿里换站，确认答题面板后方已切到正确建筑，在夜间与俯瞰视角检查答题时的白天近景和退出后的还原。设置环境变量 `QIUSHI_SCENERY=1` 可在浏览器专项中复拍。用 T 切换原分校键位，检查 N 手记、V 镜头、B 进楼、K 存点和 E 上下车，切回统一键位再按 Y 跨区。完整路线见[玩家指南](../../../docs/player/guide.md#之江校区)。

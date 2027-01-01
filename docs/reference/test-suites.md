# 浏览器测试组与覆盖范围

[文档首页](../README.md) · [运行与排障](../how-to/testing.md#浏览器实测) · [玉泉测试脚本](../../game/areas/yuquan/tools/qa/)

从 `game/` 运行 `npm run test:browser -- --list` 查看当前组名。一次可选多个，例如 `npm run test:browser -- finder court`。完整名称由区域 ID 和组名组成，如 `yuquan:court`。省略前缀时选择默认区域玉泉，表中同一组可能覆盖多个问题。

[工坊专项](../../game/tests/workshop.mjs)运行 `node tests/workshop.mjs --lobby` 快测大厅中的搜索、独立安装、取消与重试、总开关、合集、偏好与存储。去掉 `--lobby` 补测换校、英文、选角返回和横屏。入口行为见[工坊交接](../how-to/workshop.md#入口与返回)。键鼠机甲专项先从大厅安装合集和机甲，触控专项只安装机甲。

七校自由漫游在 `game/` 运行 `node tests/campus-controls.mjs`，检查 C、眼睛按钮、3 临时镜头、F、0、触屏载具按钮位置、6 人像、9 校园生活、存点、步行道具、三种个人载具和驾驶切镜。运行 `node tests/lingxiao.mjs --touch` 检查穿甲、起飞、空中卸甲的固定位置，以及触屏蓄力和回穿。两项均可在末尾追加校区 ID 缩小范围。去掉 --touch 验证机甲键鼠操作，完整 npm run release 会在网页成品复查操控和机甲触屏。

跨校操作另有[界面与取景专项](../how-to/testing.md#多校区变更)。`npm run test:interface` 和 `node tests/photo.mjs` 逐校运行，独立于下方的 `--all` 测试组。

[浏览器注册表](../../game/tools/browser-suites.mjs) 自动发现各区 `areas/<id>/tools/qa/` 下以 `-check.mjs` 结尾的文件。新增专项时用小写英文命名，在下表登记。采样、截图或性能诊断工具保留普通文件名。支持按尺寸或编号筛选的专项应复用 `selectCases`，防止拼错参数却显示成功。多组用空格分开，`--all` 和 `--list` 各自单独使用。

| 改动范围 | 选择的组 | 重点观察 |
| --- | --- | --- |
| 校园生活与图书馆 | `campus-life` | 暂停与旅行键、改名、旧键位交谈、图书馆选层，小屏互不遮挡 |
| 校园大厅与校园生活 | `entrance` | 大厅入校全屏与 Esc 退出、分校造型同步、首次创建角色、36 项调整、拖动、撤销重做、对比、局内与返回大厅编辑、画质和天气、预留校区、玉泉分支剧情与断点恢复、课堂测验、摄影社、宿舍和骑行挑战。另测桌面鼠标锁定与释放、Alt、直达链接、拒绝锁定时拖动、菜单停转、方向键、WASD、上下车及文档快捷键冲突。打包测试另外验证离线竖屏 |
| 西溪校区 | `xixi:adventure` | [拾遗手记](../../game/areas/xixi/tools/qa/adventure-check.mjs)、三站连字成诗、刷新读档和明信片下载 |
| 华家池校区 | `huajiachi:adventure` | [寻荷手记](../../game/areas/huajiachi/tools/qa/adventure-check.mjs)、三站慢速抓拍、刷新读档和明信片下载 |
| 之江校区 | `zhijiang:smoke` | [桌面与触屏](../../game/areas/zhijiang/tools/qa/smoke-check.mjs)、单车、楼内漫游、观光车与接管、视角、存点、站号与旧称查找、手记主题与下一站提示、楼门筛选、爬升剖面、找车、台阶前下车、导航与双指缩放、退赛、投篮、外观与地图下载 |
| 之江校区 | `zhijiang:adventure` | [之江校时](../../game/areas/zhijiang/tools/qa/adventure-check.mjs)、三站校对、敲钟、读档、明信片与存储保护 |
| 之江校区 | `zhijiang:photos` | [古建复拍](../../game/areas/zhijiang/tools/qa/photos-check.mjs)、偏移拒拍、六处对焦、五幅山居速写、快速换题的背景画面、照片与两幅插画导出，读档重建插画 |
| 之江校区 | `zhijiang:cinema` | [月轮放映会](../../game/areas/zhijiang/tools/qa/cinema-check.mjs)、六栋楼与换层、五项筹备、印票、暂停与继续时的活跃计时、切镜头与保存剧照 |
| 之江校区 | `zhijiang:prints` | [月轮藏书票](../../game/areas/zhijiang/tools/qa/prints-check.mjs)、四号楼和五号楼、书脊配对、刷新续印、触屏拖动、方向键、横竖屏与三款成品导出 |
| 之江校区 | `zhijiang:grove` | [古树寻访](../../game/areas/zhijiang/tools/qa/grove-check.mjs)、地图选树、描擦覆盖率与取消、键盘和触屏、横竖屏切换、两株收集、叶谱导出和读档 |
| 之江校区 | `zhijiang:gazette` | [《山窗》校刊](../../game/areas/zhijiang/tools/qa/gazette-check.mjs)、报摊导航、采访改问、读档续编、两组实景取景、横竖版头条、重编撤稿与两期报纸下载 |
| 之江校区 | `zhijiang:voyage` | [钱塘巡桥](../../game/areas/zhijiang/tools/qa/voyage-check.mjs)、桥廊步行、地图预选桥孔及一次性带入操控桌、桌面与触屏驾驶、切镜、暂停和退出、自动选孔、指定桥孔、抄表过桥与靠泊、记录已巡孔数、导出航迹图、读档和禁用存储 |
| 义乌国际医学院 | `yiwu:adventure` | [国际交流护照](../../game/areas/yiwu/tools/qa/adventure-check.mjs)、双语选角、英文校园手册、校图编号与双语搜索、仅外观楼宇定位、统计开关、挑战中换语言和旋转屏幕、四城来信、跨日、读档与两种纪念卡、横竖屏触控 |
| 义乌国际医学院 | `yiwu:kites` | [四城风筝会](../../game/areas/yiwu/tools/qa/kites-check.mjs)、湖边寻路、键盘和触控放飞、语言切换、暂停和收线、重试、分数与护照分开保存 |
| 义乌国际医学院 | `yiwu:walks` | [伙伴同行](../../game/areas/yiwu/tools/qa/walks-check.mjs)、同行等候、两侧选点、镜头、摇杆、双语暂停、重走、快旅、禁用存储与读档 |
| 海宁国际校区 | `haining:smoke` | [求真湖与书院灯影](../../game/areas/haining/tools/qa/smoke-check.mjs)、五处校核机位、骑行换步行、保留和取消导航、三关翻镜、换岸放灯、倒影、全景暂停与重放、取景下载、恢复时段和导航、读档 |
| 舟山校区 | `zhoushan:smoke` | [触屏直达](../../game/areas/zhoushan/tools/qa/smoke-check.mjs)、上艇与返岸、选角、游玩中取消返回大厅、开局前的大厅链接 |
| 舟山校区 | `zhoushan:tour` | [南门迎新](../../game/areas/zhoushan/tools/qa/tour-check.mjs)、委托中止、图书馆与智海楼、北区传送、精神石视角和锚点重载、五款跑车试驾 |
| 标题、面板、存档 | `smoke touch end storage` | 正门骑车、手册、返回标题、读档。`storage` 检查空闲标题页、刷新及两页并发存档保护。`end` 用模拟驾驶跑完整局，核对毕业合影和重看 |
| 手机方向与输入 | `touch landscape` | `touch` 测主动竖屏与原生横向窗口。`landscape` 点默认入口，模拟锁定获准与被拒，检验转屏、摇杆、视角、选点、相机与退出时释放锁定 |
| 地图、导视、坡地 | `finder street turn grade stair hike` | 中文输入和活动别名、双指缩放、取消手势、导航转向、上下坡、教七外梯与山脚下车 |
| 教十八与云上玉泉 | `flight` | 从 65 号出发，切换光线与视角，操纵摇杆接管。验证六个机位、单张与六格导出、返航、触控退出、再起飞续拍和恢复原天气。可在 `game/` 下执行 `node areas/yuquan/tools/qa/flight-check.mjs 844` 单测横屏 |
| 邵科馆樱花林 | `spring` | 淋雨到场、切换季节与姿势、接花、重拍、导出。桌面、两种横屏尺寸和主动竖屏都要能返回原天气，再按 P 取景 |
| 校庆倒计时、教学楼 | `clock bme research meetup` | 北京日期、取景、门洞、楼前高差。`research` 还检查教十一侧门导航、门厅内外的镜头、拼图和纪念卡下载。`meetup` 从土木科技楼接单，拨号导航、骑车、下车、折返上三楼、击掌、下载 1740×1220 合影并返回外廊 |
| 校医院、商店、取件 | `ward eagle shop parcel` | 门诊与住院部感应门、出入接待厅、取件往返、挑战退出、触控和长焦解锁 |
| 二食堂生活空间 | `latte` | 桌面鼠标、键盘，手机横屏、竖持自动旋转和保留竖屏。检查切换草稿、撤笔、导出 1080 × 1350 PNG、端走结算、返回直接点单 |
| 怡膳堂、二食堂、民族餐厅、四食堂 | `meal table lunch season` | 一二楼、门扇、折返梯、梯下穿行、端盘拼桌、咖啡、明档和称重。检查餐桌视角、印章与楼层 |
| 碧玉池与图书馆双泉 | `jade` | 地图到达、影集 7、9、10 取景收录、许愿、池沿拦截、跨入浅水、借水柱起跳、展开纸翼、落地与两侧长椅看泉和起身。桌面、手机横竖屏和旋转后的双指同按 |
| 七舍游泳池 | `swim` | 从地图搜索进场、两种出发动作、按节拍与长按、切镜头、失焦暂停、成绩卡下载和重赛退出 |
| 运动、驾驶、追逐 | `stadium court cockpit pursuit cycle roll fork rc` | 看台就座、投篮中断和键鼠交接、第一人称、失去视线、上坡、换道、码放、遥控车计时 |
| 长板同学挑战 | `challenge` | 标题页自愿接招、普通开局、目标比较、重试和退出。模拟公开站点、剪贴板和系统分享，不向外发送 |
| 玉泉手机界面 | `hud` | 竖屏挥手邀请并接住三次纸飞机，转横屏检查上板提示和飞跃分数，再启动同学挑战。横竖屏分别检查换道指令、小地图和按钮位置。设置 `HUD_SHOTS=1` 另存截图 |
| 读书与课堂 | `library defense wave` | 楼层导览、进度恢复、座位、飞行、暂停和成绩图 |
| 剧场和音乐 | `theatre concert` | 前厅到舞台、楼座、两档节奏、音画同步、暂停与离场 |
| 天气和画面 | `weather light` | 晴雨切换、菜单快捷键与读档、夜景、灯光、反射、室内遮挡 |

额外的 `node areas/yuquan/tools/qa/roll-input.mjs` 用真实时间和移动控件跑长板下坡。`node areas/yuquan/tools/qa/peek.mjs phone` 留下触控布局截图。`node areas/yuquan/tools/qa/perf.mjs`、`node areas/yuquan/tools/qa/render-budget.mjs` 和 `node areas/yuquan/tools/qa/draw-profile.mjs` 提供分析数据，需在同一设备、相同机位和画质下对照。模拟触控与桌面帧率不能代替手机真机验收。

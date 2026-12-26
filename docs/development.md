# 开发指南

[文档目录](index.md) · [测试指南](testing.md) · [地图校核](../game/地图校核.md)

## 本地工作方式

应用位于 `game/`。建议使用 Node.js 24 和随附的 npm。按锁文件执行 `npm ci`，启动 `npm run dev`。本地服务只监听回环地址。浏览器打开终端显示的 URL，修改代码后可热更新。`npm run preview` 用于预览已经构建的 `dist/`。

`game/src/data/` 保存可直接使用的校园路网、地形和题字数据。`src/textures/`、`src/audio/`、`src/fonts/` 保存运行时需要的资源。常规开发无需 Python、地图服务密钥、参考照片或后台服务器。

## 从输入到画面

1. [main.ts](../game/src/main.ts) 建立 Three.js 场景、相机、地图与游戏对象，区分菜单、游玩、相册、拍摄、结局等状态。[input.ts](../game/src/input.ts) 将键鼠和触摸动作转成同一套控制量。
2. [Game.tick](../game/src/game.ts) 按 1/60 秒的固定步长推进世界。[motion.ts](../game/src/motion.ts) 处理步行、驾驶和纸翼，[campus.ts](../game/src/campus.ts) 提供道路和碰撞查询，[crowd.ts](../game/src/crowd.ts) 管理行人、猫、停放载具和车流。
3. [state.ts](../game/src/state.ts) 定义角色、动作和事件。主循环消费事件，驱动提示、音效、相机与存档。新玩法优先在模拟层写规则，让 DOM 与 Three.js 读取结果。这样 [tests](../game/tests/) 可以直接检验规则。
4. [art/city.ts](../game/src/art/city.ts) 组织静态地形、建筑、植被、光照和天气。[art/actors.ts](../game/src/art/actors.ts) 负责可动角色、车和随行动画。[camera.ts](../game/src/camera.ts) 负责视角和遮挡。[renderPace.ts](../game/src/renderPace.ts) 用浏览器刷新节奏调节自动画质。
5. [HUD](../game/src/hud.ts)、[面板](../game/src/panels.ts)、[小地图和大地图](../game/src/map.ts) 与[拍摄界面](../game/src/photo.ts) 共享同一局游戏。修改交互时同步核对键盘提示、触摸按钮、横竖屏和暂停恢复。

## 校园坐标和楼层

地图使用米和弧度。原点在正大门附近，面向图书馆为 `-Z`，右侧为 `+X`，向上为 `+Y`。`yaw = 0` 朝向 `-Z`，`π/2` 朝向 `+X`。局部平面与地理北向存在约 20.1° 旋转。经纬度换算请复用 [bake_map.py](../game/tools/bake_map.py) 中的投影。不要直接把在线地图截图的像素当米数。

| 用途 | 高度约定 |
| --- | --- |
| 建筑落地 | [padY(x,z)](../game/src/grades.ts) 在已拟合的地基上插值。`abovePad(p)` 是角色脚底相对地基的高度。 |
| 室外站立 | [groundY(x,z)](../game/src/relief.ts) 还考虑八舍台阶、情人坡池岸、折桥与山路。池边可低于相邻地基。 |
| 楼板、屋面和楼梯 | `Campus.roof(x,z,fromY)` 和 `ceiling` 接收世界高度。门廊、室内楼梯和跳台的额外支撑在移动逻辑中合并。多层同坐标需要携带当前脚底高度。 |
| 障碍物 | `Campus.solid` 的顶、底相对 `padY`，`post` 的高度从 `groundY` 起算。`hit` 显式传入的 Y 是世界高度，省略时按建筑基面测试。 |
| 模型贴地 | [placeOnGrades](../game/src/art/grading.ts) 处理常规静态模型。已用绝对高度放置的根节点要标明 `userData.surveyed = true`，实例化网格在生成实例时处理高度。 |

**实用例子**　修教七外梯时，从 [hillHalls.ts](../game/src/hillHalls.ts) 的踏步和平台定义开始。外观见 [hillStair.ts](../game/src/art/hillStair.ts)，自动转弯见 [towerWalk.ts](../game/src/towerWalk.ts)。楼梯同一平面坐标上有多层。只调整模型会让脚穿过台阶，只调整碰撞会让相机看到人悬空。先走完整个上下行，再检查楼顶取板、离开载具和纸翼起飞。

## 三种常见任务

### 修正一个地标

- 找到[对照记录](../game/地图校核.md)中的所在地、年代与出处，按相邻道路和建筑确认相对位置。位置有推断时标明依据和不确定性。
- 在 [places.ts](../game/src/places.ts) 区分 `PLACES` 可站立的传送点、`PINS` 标记和 `PHOTOS` 拍摄机位。确认[搜索别名](../game/src/directory.ts)、[寻路](../game/src/navigation.ts)和任务触发点。校门改动还要检查[围墙](../game/src/perimeter.ts)。
- 同步处理 [architecture.ts](../game/src/art/architecture.ts) 的可见模型和 `Campus` 的实心轮廓。把原来的通用整楼换成可走进门的建筑时，要移除对应整块碰撞，保留外墙、门框和屋顶。
- 跑相关测试，分别从街上走近和地图传送，留一个正向取景和一个反向视角。记下变更后仍不确定的内容。

### 加一项委托

参考 [content.ts](../game/src/content.ts) 中的 `JobId`、`JOBS` 与 [downhill.ts](../game/src/downhill.ts)。先写目标判定、计时、分数和失败条件，再接入 `Game.start`、更新、重试、退出、奖励和界面。检查切换任务后旧的相机、天气、载具、音乐和计时器都已复原。同步更新[通关驱动](../game/tests/driver.ts)与说明。

### 改存档或数据索引

[save.ts](../game/src/save.ts) 使用 `yuquan.v1.journal`、`yuquan.v1.options` 两个本地存储键。`restore` 按默认对象做浅层类型匹配。新字段需提供默认值，改变结构需显式迁移并测试旧档。地标、照片、猫和纪念章等用数字索引记录，优先追加新项。重排前先做旧索引映射，避免老玩家的收藏换了对象。

## 重建地形时才需要 Python

普通建模直接读入库数据即可。需要重算时单独开分支，并保留输入来源和生成前后的差异。在 `game/` 的独立 Python 3.12 环境中执行以下命令。版本取自本次实际使用的环境。

```sh
python -m pip install numpy==2.3.5 scipy==1.17.1 shapely==2.2.0
python tools/bake_grades.py
node tools/grade-check.mjs
```

[地基脚本](../game/tools/bake_grades.py) 从 `yuquan.json` 与 `relief.json` 离线拟合 `levels.json`。只有更新源数据时才需要运行 [bake_map.py](../game/tools/bake_map.py) 或 [bake_relief.py](../game/tools/bake_relief.py)。它们可能访问外部地图服务、读取本地 `reference/` 缓存并改写数据。地图和高程会随来源更新，先检查建筑 ID、道路、地基和校门，再重新拟合。

画面上的网格间距不代表测量精度。保留 OpenStreetMap 署名和 ODbL 数据文件。实景图片仅供参照，原始街景、视频、个人照片和标注了个人位置的截图不随源码提交。

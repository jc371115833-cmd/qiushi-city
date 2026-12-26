# 求是之城开发文档

[返回游戏首页](../README.md) · [当前版本](../CHANGELOG.md) · [提交规则](../CONTRIBUTING.md)

## 第一次加入项目

1. 按[首页](../README.md)安装依赖，进游戏骑上正门的小电驴，按 M 导航至图书馆。记住上坡、下坡和镜头的感觉。
2. 看[开发指南](development.md)，确定任务涉及的模块。修地图时先查[实景与建模记录](../game/地图校核.md)。
3. 按[协作流程](../CONTRIBUTING.md)创建任务分支。让 AI 动手前，把[根目录规则](../AGENTS.md)和[AI 开发指南](ai-development.md)一起交给它。
4. 依据[测试指南](testing.md)回归。把实际结果和没测的情况写进提交说明，再发起 Pull Request。

## 常用入口

| 问题 | 文件 |
| --- | --- |
| 为什么地图上标记正确，传送却不对 | [目的地和标记](../game/src/places.ts) · [到达点抽查](../game/tools/arrivals.mjs) |
| 为什么人物在坡上漂浮或掉到楼下 | [地基](../game/src/grades.ts) · [实际地面](../game/src/relief.ts) · [移动](../game/src/motion.ts) · [碰撞](../game/src/campus.ts) |
| 怎么复现下坡、外梯或剧情结局 | [测试指南](testing.md) · [下坡实操](../game/tools/roll-input.mjs) · [外梯实操](../game/tools/stair-check.mjs) · [剧情通关](../game/tools/end-check.mjs) |
| AI 应该怎样交代修改 | [提交前说明与示例](ai-development.md) · [校验工具](../game/tools/commit-note.mjs) · [PR 模板](../.github/pull_request_template.md) |

更新某个功能时优先改对应页面。新增长期维护的文档时在本页登记。请将过程日志、个人笔记和原始参考照片留在本地。

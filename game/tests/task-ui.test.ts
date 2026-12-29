import assert from 'node:assert/strict'
import test from 'node:test'
import { interactionChoices } from '../engine/controls/roaming'
import type { DirectionInfo } from '../gameplay/navigation/guidance'
import { progressWidth, trackingText } from '../ui/hud/directions'
import { interactionMarkup } from '../ui/hud/interaction'
import { taskBoard, taskSteps, type TaskItem } from '../ui/tasks/board'

test('同时靠近人物和载具时，新键位分开互动，旧键位仅为主目标标注 E', () => {
  assert.deepEqual(interactionChoices('', ''), [])
  assert.deepEqual(interactionChoices('对话', '骑车', 'unified'), [
    { action: 'interact', label: '对话', key: 'E' },
    { action: 'mount', label: '骑车', key: 'F' },
  ])
  assert.deepEqual(interactionChoices('对话', '骑车', 'legacy'), [
    { action: 'interact', label: '对话', key: 'E' },
    { action: 'mount', label: '骑车', key: '点按' },
  ])
  assert.deepEqual(interactionChoices('', '下车', 'legacy'), [
    { action: 'mount', label: '下车', key: 'E' },
  ])
  const html = interactionMarkup('进入<A&B>', '上车')
  assert.match(html, /data-act="interact".*进入&lt;A&amp;B&gt;.*data-act="mount".*上车/)
  assert.doesNotMatch(html, /<A&B>/)
})

test('路线只补充当前委托，停稳采样、上车、到达与室内提示优先', () => {
  const task = { title: '实验课', hint: '停稳采样 0.8 秒' }
  const route: DirectionInfo = {
    mission: true, label: '实验室', kind: 'right', text: '32 m 后右转', remaining: 99,
    heading: 0, angle: .4, street: '中轴路', transfer: false,
  }
  assert.equal(trackingText(task, route), '实验室 · 32 m 后右转')
  assert.equal(trackingText({ ...task, local: true }, route), task.hint)
  assert.equal(trackingText(task, { ...route, mission: false }), task.hint)
  assert.equal(trackingText(task, { ...route, kind: 'arrive' }), task.hint)
  assert.equal(trackingText(task, { ...route, kind: 'bearing' }), task.hint)
  assert.equal(trackingText(task, null), task.hint)
  assert.equal(progressWidth(2, 4), '50%')
  assert.equal(progressWidth(-1, 4), '0%')
  assert.equal(progressWidth(8, 4), '100%')
  assert.equal(progressWidth(2, 0), '0%')
  assert.equal(progressWidth(NaN, 3), '0%')
})

test('步骤支持顺序进度与手记独立收集，长路线可折叠，重玩不覆盖当前站', () => {
  const steps = [{ label: '起点' }, { label: '观测点', note: '停稳 1.2 秒' }, { label: '终点' }]
  const active = taskSteps(steps, 1)
  assert.match(active, /<details class="tb-route" open>/)
  assert.match(active, /第 2 \/ 3 步 · 观测点/)
  assert.equal(active.match(/class="tb-step done"/g)?.length, 1)
  assert.equal(active.match(/aria-current="step"/g)?.length, 1)
  assert.match(active, /停稳 1\.2 秒/)
  const replay = taskSteps(steps.map((step, i) => ({ ...step, complete: i > 0 })), 1)
  assert.equal(replay.match(/class="tb-step done"/g)?.length, 2)
  assert.equal(replay.match(/aria-current="step"/g)?.length, 1)
  assert.doesNotMatch(taskSteps([...steps, ...steps, ...steps], 99), /aria-current=| open>/)
  assert.equal(taskSteps([], 0), '')
})

test('预览与接取是独立动作，保留区域动作标识、锁定状态与进度上限', () => {
  const base: TaskItem = { id: 'a', title: '甲', subtitle: '校门', icon: 'walk', color: '#70e1bf' }
  const selected = { ...base, id: 'b', title: '乙', locked: true, select: 'pickJob.b' }
  const html = taskBoard({
    label: '完成委托', completed: 7, total: 5,
    items: [
      { ...base, quick: { label: '接取', disabled: false } },
      selected,
      { ...base, id: 'c', complete: true, quick: { label: '重玩', disabled: true } },
    ],
    detail: {
      item: selected, category: '签名', byline: '同学', instructions: '绕行 <北门> & 返回',
      steps: [], actions: [{ action: 'startJob.b', label: '接受委托', disabled: true }],
    },
  })
  assert.match(html, /5 \/ 5/)
  assert.match(html, /width:100%/)
  assert.equal(html.match(/data-task-pick=/g)?.length, 3)
  assert.equal(html.match(/data-mission=/g)?.length, 2)
  assert.match(html, /aria-pressed="true"\s+data-task-pick="b" data-act="pickJob.b"/)
  assert.match(html, /data-mission="c"[^>]+ disabled>/)
  assert.match(html, /data-act="startJob.b"[^>]+ disabled>/)
  assert.match(html, /待解锁/)
  assert.match(html, /绕行 &lt;北门&gt; &amp; 返回/)
})

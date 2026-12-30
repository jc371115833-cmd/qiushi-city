import { createRoutes } from '../../../engine/scene/routes.js'
import { clearPath } from '../../../gameplay/roaming/encounters.js'

export const { branchTraffic, campusWalks } = createRoutes({
  clearPath,
  bays: [
    [20.6, 368, 0.025],
    [72.5, 369, 0],
    [80, 356, 0.03],
    [88.6, 270, -0.07],
    [182.3, 44, -0.07],
    [82, -22, 0],
  ],
  bikes: [
    ['南门', 36, 375, 0],
    ['慎思路', -10, 248, -0.07],
    ['阳明路', 81, 155, -0.07],
    ['图书馆北楼', 24, -62, 1.5],
    ['北园', -318, -279, 0],
  ],
  line: '南园环线',
  path: (data) => data.roads.find((r) => r.id === 29724361).points.slice(0, -1),
})

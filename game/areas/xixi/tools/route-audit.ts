import {auditScene,landScene} from '../../../tests/navigationScene.js'
import {campus} from '../src/locations.js'
import {branchTraffic} from '../src/routes.js'
import {furnish} from '../src/furniture.js'

auditScene(landScene(campus,branchTraffic,furnish))

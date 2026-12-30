import { testNotebookScene } from '../../../tests/notebookScene.js'
import { campus } from '../src/locations.js'
import { furnish } from '../src/furniture.js'
import { branchTraffic, campusWalks } from '../src/routes.js'

testNotebookScene(campus, { branchTraffic, campusWalks, furnish, room: 'humanities' })

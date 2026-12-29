import type {V3} from '../math'
import {abovePad} from './grades'
import {inWard} from './buildings/clinic'
import {inShop} from './streets/service'
import {inFirst} from './dining/refectory'
import {inMathHall} from './buildings/mathCentre'
import {oldFoyer} from './buildings/gateHalls'
import {inAtrium} from './buildings/bme'
import {inFourth} from './dining/fourth'
import {inEthnic} from './dining/ethnic'
import {insideYishan} from './dining/yishan'
import {insidePing} from './sports/pingHall'
import {insideTheatre} from './buildings/theatre'
import {insideScience} from './buildings/scienceHall'
import {insideLibrary} from './buildings/library'
import {insideStudy} from './buildings/studyHalls'
import {inDiner} from './dining/dining'

// A high ceiling can be many metres beyond the short canopy test used for
// street awnings. Rain, room sound, wings and vehicles share these volumes.
export function indoorSpace(p:V3){
  if(inFourth(p))return 'fourth'
  if(inEthnic(p))return 'ethnic'
  if(insideYishan(p))return 'yishan'
  if(insidePing(p))return 'ping'
  if(insideTheatre(p))return 'theatre'
  if(insideScience(p))return 'science'
  if(inMathHall(p))return 'math'
  if(inAtrium(p))return 'bme'
  if(oldFoyer.inside(p))return 'eleven'
  if(insideLibrary(p))return 'library'
  if(insideStudy(p))return 'study'
  if(inDiner(p.x,p.z)&&abovePad(p)<9)return 'second'
  if((inShop(p.x,p.z)||inWard(p.x,p.z))&&abovePad(p)<3.86)return 'shop'
  if(inFirst(p.x,p.z)&&abovePad(p)<4.33)return 'first'
  return null
}
export const indoors=(p:V3)=>indoorSpace(p)!==null

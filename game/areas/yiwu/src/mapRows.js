import { compactStation, objectName, stationName, tr } from './language.js'
import { launches, decorated } from './kiteRules.js'
import { roomLabels } from './rooms.js'

const number = n => String(n).padStart(2,'0')
const alias = site => tr(site.en,site.name)

// The index of a playable door must stay aligned with the collision model.
// The college's map number includes buildings with no playable interior.
export function buildingRows(entries,buildings) {
  const footprint = buildings.filter(b=>!b.kind)
  return [...entries,...footprint].map((site,index)=>({
    section:'building', index, at:site, symbol:'gate', reference:!site.kind,
    number:number(site.id), prefix:'#', topicName:site.name,
    get name() { return objectName(site) },
    get caption() { return this.prefix+this.number+' '+this.name },
    get hint() {
      return site.kind ? roomLabels(site.kind).slice(0,2).join(' · ')
        : alias(site)+tr(' · 仅外观，可定位',' · Exterior only')
    },
    get title() { return this.caption+' / '+alias(site)+' · '+this.hint },
  }))
}

export function placeDetails(stop,index,best) {
  const course = launches.find(c=>c.stop===stop[6])
  const name = stationName(stop)
  const alternate = tr(stop[7],stop[0])
  const numberText = number(index+1)
  let hint = alternate, seen = false
  if (course) {
    const score = best(course)
    seen = decorated(score)
    hint = tr('风筝会 · '+course.name,'Kite Fest · '+course.en)
    if (score) hint += tr(' · 最佳 ',' · Best ')+score+' / 100'
  }
  return {
    name, hint, seen, number:numberText, caption:numberText+' '+compactStation(stop),
    title:name+' · '+alternate+(course?' · '+hint:''),
    terms:[alternate,course?.name,course?.en,course?.kite,course?.kiteEn,course?.partner.city,course?.partner.cityEn].join(' '),
  }
}

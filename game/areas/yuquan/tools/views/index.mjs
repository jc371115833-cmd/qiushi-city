import axis from './axis.mjs'
import dining from './dining.mjs'
import flight from './flight.mjs'
import gates from './gates.mjs'
import halls from './halls.mjs'
import life from './life.mjs'
import research from './research.mjs'
import sports from './sports.mjs'
import terrain from './terrain.mjs'

// name -> [camera X,Y,Z, target X,Y,Z, hour, fov, menu, quality, weather, song time, fountain on]
// Both heights are offsets above the local pad, as in tests/scenery.html.
export const views=new Map()
for(const group of [axis,dining,flight,gates,halls,life,research,sports,terrain]){
  for(const [name,view] of group){
    if(views.has(name))throw new Error('重复机位 '+name)
    if(!/^[a-zA-Z][a-zA-Z0-9]*$/.test(name)||view.length<6||view.length>13||
      (view.length===13&&typeof view[12]!=='boolean')||
      !view.slice(0,6).every(Number.isFinite))throw new Error('无效机位 '+name)
    views.set(name,view)
  }
}

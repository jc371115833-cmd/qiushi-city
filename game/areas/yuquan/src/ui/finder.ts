import {MapDirectory,type MapRow} from '../../../../ui/map/directory'
import {directory,groups,searchPlaces,type Group,type Kind} from '../navigation/directory'
import {type Game} from '../game'
import {rides} from '../content'
import {dist} from '../math'
import {PINS,PLACES} from '../world/places'

const kinds:Record<Kind,string>={校门:'gate',吃喝:'bowl',服务:'shop',教学:'book',宿舍:'home',运动:'basketball',景观:'pin',周边:'map'}
const symbols:Partial<Record<number,string>>={58:'hospital',151:'hospital',62:'tea',69:'tea',71:'parcel',78:'tea',79:'tea',80:'bowl',81:'shop',83:'shop',43:'flag'}

export class PlaceFinder extends MapDirectory{
  constructor(game:Game,choose:(row:MapRow)=>void,changed:()=>void,travel:()=>void){
    const search=(query:string,group:string):MapRow[]=>searchPlaces(query,group as Group,game.journal.places,game.p)
      .map(({i,kind,seen,distance})=>({
        section:'landmark',index:i,name:PLACES[i].name,at:PINS[i],hint:PLACES[i].zone,
        symbol:symbols[i]||kinds[kind],terms:directory[i].terms.join(' '),seen,distance
      }))
    super({
      groups,search,choose,changed,position:()=>game.p,
      canTransfer:()=>!(game.active||game.parcels||game.heatLevel||game.swim||game.concert||game.wave||
        game.aerial||game.rc.open||game.seminar.round||game.hoops),
      transfer:row=>{choose(row);travel()},
      list:section=>{
        if(section==='landmark')return search('','全部').slice(0,15)
        if(section==='building')return search('','全部')
          .filter(row=>['教学','宿舍','吃喝','服务'].includes(directory[row.index].kind))
          .map(row=>({...row,section}))
        return game.crowd.parked.map((v,index)=>{
          const status=game.p.ride===v?'驾驶中':'停放'
          return {section,index,at:v,name:rides[v.kind].name,hint:status,model:v.kind,status,
            symbol:v.kind==='bike'||v.kind==='scooter'?'bike':'car',distance:dist(v,game.p)}
        }).sort((a,b)=>a.distance-b.distance)
      }
    })
  }
}

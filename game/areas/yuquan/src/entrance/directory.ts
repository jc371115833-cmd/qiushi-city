// Stable IDs are also the integration interface for future campuses.
// Real routes always come from the build catalogue, never from a guessed URL.
export const guide=[
  {id:'yuquan',name:'玉泉校区',region:'杭州',en:'YUQUAN',feature:'沿林荫道赴一场早八之约',intro:'自由驾驶 · 剧情与社团'},
  {id:'zhoushan',name:'舟山校区',region:'舟山',en:'ZHOUSHAN',feature:'划过湖面，夜登启真塔',intro:'皮划艇 · 试驾 · 灯塔夜游'},
  {id:'xixi',name:'西溪校区',region:'杭州',en:'XIXI',feature:'在南北园之间，拾回一首诗',intro:'世纪之光 · 拾遗 · 连字成诗'},
  {id:'huajiachi',name:'华家池校区',region:'杭州',en:'HUAJIACHI',feature:'穿过紫藤，去湖畔寻荷',intro:'植物园 · 和平岛 · 蜻蜓点水'},
  {id:'zijingang',name:'紫金港校区',region:'杭州',en:'ZIJINGANG',feature:'紫金港',intro:'这个校区的漫游地图和校园任务尚未开放。'},
  {id:'zhijiang',name:'之江校区',region:'杭州',en:'ZHIJIANG',feature:'之江',intro:'这个校区的漫游地图和校园任务尚未开放。'},
  {id:'haining',name:'海宁校区',region:'海宁',en:'HAINING',feature:'海宁',intro:'这个校区的漫游地图和校园任务尚未开放。'},
]
export type Link={id:string,name:string,href:string}
export function destinations(links:Link[],offline=false){
  const routes=new Map(links.map(item=>[item.id,item]))
  const cards=[...guide]
  for(const {id,name} of links){
    if(!cards.some(a=>a.id===id))cards.push({id,name,region:'',en:id.toUpperCase(),feature:name,intro:'自由探索'})
  }
  return cards.map(card=>{
    const target=routes.get(card.id)
    const state=target?'open':offline&&['xixi','zhoushan','huajiachi'].includes(card.id)?'web':'planned'
    return {...card,name:target?.name??card.name,href:target?.href,state}
  })
}

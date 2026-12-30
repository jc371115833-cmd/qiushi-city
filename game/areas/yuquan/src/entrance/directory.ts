// Stable IDs are also the integration interface for future campuses.
// Real routes always come from the build catalogue, never from a guessed URL.
export const guide=[
  {id:'yuquan',name:'玉泉校区',region:'杭州',en:'YUQUAN',feature:'沿林荫道赴一场早八之约',intro:'自由驾驶 · 剧情与社团'},
  {id:'zhoushan',name:'舟山校区',region:'舟山',en:'ZHOUSHAN',feature:'划过湖面，夜登启真塔',intro:'皮划艇 · 试驾 · 灯塔夜游'},
  {id:'xixi',name:'西溪校区',region:'杭州',en:'XIXI',feature:'在南北园之间，拾回一首诗',intro:'世纪之光 · 拾遗 · 连字成诗'},
  {id:'huajiachi',name:'华家池校区',region:'杭州',en:'HUAJIACHI',feature:'穿过紫藤，去湖畔寻荷',intro:'植物园 · 和平岛 · 蜻蜓点水'},
  {id:'zhijiang',name:'之江校区',region:'杭州',en:'ZHIJIANG',feature:'沿月轮山路去看钱塘江',intro:'复拍 · 古树拓印 · 巡桥'},
  {id:'yiwu',name:'一带一路国际医学院',region:'义乌',en:'YIWU',feature:'与四城伙伴交换问候',intro:'双语护照 · 四城风筝会'},
  {id:'haining',name:'海宁国际校区',region:'海宁',en:'HAINING',feature:'在求真湖畔点亮书院灯影',intro:'启尔桥 · 钟楼 · 转镜引光'},
  {id:'zijingang',name:'紫金港校区',region:'杭州',en:'ZIJINGANG',feature:'紫金港',intro:'自由探索'},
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
    // The portable bundle cannot know which campuses a web host publishes.
    const state=target?'open':offline?'offline':'planned'
    return {...card,name:target?.name??card.name,href:target?.href,state}
  })
}

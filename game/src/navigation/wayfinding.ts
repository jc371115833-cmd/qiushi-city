import {type V2,dist} from '../math'

// The two street names identify the faces on adjacent sides of a post.
// Local +x is campus north and -z is west on the upright campus plan.
// Keep the base OSM import intact. The university spells 体苑路 with 苑.
export const streetNames:Record<number,string>={
  554475680:'崇德路',468226919:'崇德路',468226923:'崇德路',523957342:'崇德路',
  581615327:'体苑路',1408201220:'体苑路',555050873:'体苑路',555050874:'体苑路',
  468226925:'体苑路',30411673:'体苑路',515866869:'创新路',
  30411667:'树人路',30411669:'树人路',30411671:'树人路'
}
export const inscriptions={
  '求是南路':'Qiushi South Rd.','求是北路':'Qiushi North Rd.','树人路':'Shuren Rd.',
  '创新路':'Chuangxin Rd.','崇德路':'Chongde Rd.','智泉路':'Zhiquan Rd.','体苑路':'Tiyuan Rd.',
  '图书馆前':'Library','小桥门通道':'Xiaoqiao Gate'
}
type Street=keyof typeof inscriptions
export type Compass='东'|'西'|'南'|'北'
export type SignFace={name:Street,left:Compass,right:Compass,first:number[],second:number[]}
export type Guidepost=V2&{no:number,angle:number,side:number,along:SignFace,across:SignFace}

// Numbering follows the 2017 public plan. Edge offsets are estimates on
// the present street geometry. Lists point to playable entrances and include
// current services, so reading a sign never leads to a defunct location.
function post(no:number,x:number,z:number,angle:number,name:Street,cross:Street,
  west:number[],east:number[],south:number[],north:number[]):Guidepost{
  const side=name==='求是南路'||name==='创新路'?1:-1
  return {no,x,z,angle,side,along:side===1?
    {name,left:'东',right:'西',first:east,second:west}:
    {name,left:'西',right:'东',first:west,second:east},
    across:{name:cross,left:'南',right:'北',first:south,second:north}}
}
export const guideposts=[
  post(1,-33.41,-125.76,.019,'求是南路','崇德路',[3,6,21,4],[50,68,0],[23,16],[2,49,67,10]),
  post(2,-31.788,-239.65,.012,'求是南路','体苑路',[6,21,4,56],[3,50,68,0],[23,64,16],[2,5,8,9,58]),
  post(3,-34.926,-392.759,.023,'求是南路','智泉路',[21,4,56],[6,3,50,0],[65,24,85,15],[5,20,51,58,14]),
  post(4,-25.285,-470.283,-.019,'求是南路','图书馆前',[4,18,43],[21,6,3,0],[56,53,42,36],[20,17,7,19]),
  post(5,32.462,-125.279,.003,'求是北路','崇德路',[2,5,20,4,17],[49,48,0],[3,50,23,16],[67,8,10,22]),
  post(6,32.662,-238.25,-.02,'求是北路','体苑路',[5,20,4,17],[2,49,0],[3,6,23,64,16],[8,7,9,69,58]),
  post(7,41.48,-391.258,.01,'求是北路','智泉路',[20,4,17],[5,2,49,0],[28,24,15],[52,51,58,112,14]),
  post(8,26.92,-469.34,0,'求是北路','图书馆前',[4,18,43],[20,5,2,0],[56,53,36],[17,19,39]),
  post(9,477.2,-137.2,.038,'树人路','崇德路',[12,99,101,125],[109,62,13],[11,66,67,0],[121,122,123,124]),
  post(10,475.49,-279.297,.033,'树人路','体苑路',[99,101,114,125],[12,11,62,13],[10,73,69,9,7],[102,57,58,112]),
  post(11,473.805,-380.271,.027,'树人路','智泉路',[101,114,125,132],[99,12,11,13],[100,19,9,15],[103,72,58,112,71,14]),
  post(12,316.213,-130.97,.066,'小桥门通道','崇德路',[10,73,8,7,9],[66,116,37,22],[67,49,0],[11,117,118,13]),
  post(13,322.228,-241.652,.113,'小桥门通道','体苑路',[9,7,51,114],[10,73,66,22],[8,5,23],[98,99,12,57,58]),
  post(14,311.79,-393.65,.038,'小桥门通道','智泉路',[19,100,114],[9,7,10,22],[51,52,28,15],[98,103,72,58,71,14]),
  post(15,-249.394,-250.827,-.004,'创新路','体苑路',[65,24,42],[68,0],[64,23,16],[2,3,8,9,58])
]
export function nearbyGuide(p:V2){
  return guideposts.findIndex(v=>Math.abs(v.x-p.x)<3.35&&dist(p,v)<3.35)
}
export function streetsAt(v:Guidepost){
  return v.along.name+' · '+v.across.name
}

import {shopFrame} from '../shopFrame'
import type {Campus} from '../campus'
import {heading,type Point} from '../../math'

// The inner edge of the long west gallery is the datum. Looking into
// the court from the red house, u increases to the right and d toward us.
export const court=shopFrame(526831006,6,7)
const f=court
export const zhiAnnex=-8201
export const lower=7.023,story=3.864,roof=lower+2*story+.52,topD=roof+2*story
export const blocks={
  west:[-60.52,f.w,-18.506,0],
  lift:[-19.421,-2.082,-22.41,-18.506],
  turn:[-60.52,-25.331,0,15.453],
  left:[-20.648,0,0,50.801],
  right:[f.w,72.051,-27.577,32.772],
  annex:[-60.355,-38.258,21.986,48.218]
} satisfies Record<string,[number,number,number,number]>

export type Extent=[number,number,number,number]
// Keep this ring clockwise, including the two south-facing recesses.
// The detached block in the university plan has its own map footprint.
const {west:[end,,back],lift:[lo,hi,rear],turn:[,turn,,toe],left:[left,,,tip],right:[,outer,north,front]}=blocks
export const courtFootprint=[
  [outer,north],[f.w,north],[f.w,back],[hi,back],[hi,rear],[lo,rear],[lo,back],[end,back],
  [end,toe],[turn,toe],[turn,0],[left,0],[left,tip],[0,tip],[0,0],[f.w,0],[f.w,front],[outer,front]
].map(([u,d])=>f.pt(u,d))
export const annexFootprint=f.box(...blocks.annex)
export const entryD=28.643
export const courtEntry:[number,number]=[13,1-entryD/tip]
export const courtDoor=f.spot(0,entryD)
const arrival=f.spot(23.714,entryD)
export const courtVisit={name:'智泉大楼',...arrival,yaw:heading(arrival,courtDoor),zone:'图书馆东北侧'}
export const coreBoxes:Extent[]=[
  [17.786,35.548,back,-3.821],[-20.648,-3.77,18.575,38.711],
  [end,turn,back,toe],[-20.648,-4.176,back,5.557],
  [-20.648,-2.146,43.097,tip],[f.w+2.797,outer,-27.577,19.001],
  [f.w,outer,19.001,front]
]
export const columns:Point[]=[]
for(const u of [1.171,9.428,17.786,22.129,31.205,35.548,48.41,52.417]){
  for(const d of [-1.543,-16.762])if(d> -2||u<17||u>36)columns.push([u,d])
}
for(const d of [7.471,15.384,23.46,33.826,41.977,49.264]){
  columns.push([-1.162,d])
  if(d<18||d>39&&d<43)columns.push([-18.969,d])
}
for(const d of [-25.861,-17.266,-8.431,.422,9.419,18.248])columns.push([f.w+1.033,d])
export const roofCage:Extent=[3.081,11.669,-15.446,-6.283]
export const cageHeight=4.823
export const hatches:{area:Extent,y:number}[]=[
  {area:[56.523,65.804,-21.727,-15.151],y:topD},
  {area:[-16.193,-8.557,36.544,42.921],y:roof},
  {area:[-55.699,-48.047,-14.976,-9.951],y:roof}
]
export const hatchHeight=2.943
export const pierWidth=.849
export const landing=.468,risers=3,tread=.442
// The wide stair in front of the west arcade has two stepped flights
// separated by a level-access strip. Run the rear down to the road too.
export const deck={a:-4.176,b:f.w+2.797,rear:-13.486,wall:-6.581,edge:4.456}
export const ramps=[[.661,3.228],[40.836,44.611]]
export const run=5.568,lip=deck.edge-tread*risers
export const lobbySteps=[
  {...deck,side:false},
  {a:22.431,b:34.855,wall:-3.77,edge:1.917,side:true}
]
export function courtFloor(x:number,z:number){
  const {u,d}=f.toLocal(x,z)
  if(u>=deck.a&&u<=deck.b){
    if(d>=deck.rear&&d<deck.wall)return landing*(d-deck.rear)/(deck.wall-deck.rear)
    if(d>=lip&&d<=lip+run&&ramps.some(([a,b])=>u>=a&&u<=b))return landing*(1-(d-lip)/run)
  }
  for(const s of lobbySteps){
    const along=s.side?d:u,depth=s.side?u:d
    if(along<s.a||along>s.b||depth<s.wall||depth>s.edge)continue
    return landing*Math.min(risers,Math.floor((s.edge-depth)/tread)+1)/risers
  }
  return 0
}

// The tree alleys and the walk from the east wing are split at the
// cross path. This also gives the two lobbies level, unobstructed views.
export const courtGrass:Extent[]=[
  [5.167,37.832,10.243,15.937],[13.688,37.832,18.467,26.169],
  [13.688,37.832,31.117,47.652],[47.584,52.562,6.336,31.816],
  [47.584,52.562,34.121,49.453],[-35.247,-23.028,20.314,46.713]
]
export const courtPaving=[
  f.box(end,f.w+3.379,back-.752,5.721),f.box(5.154,37.837,5.719,10.244),f.box(-21.872,5.169,0,tip+2.229),
  f.box(5.162,38.551,15.93,18.47),f.box(5.162,13.692,18.46,47.689),
  f.box(13.67,38.791,26.161,31.124),f.box(5.115,40.271,47.651,53.802),
  f.box(37.831,47.586,5.68,52.631),f.box(47.56,f.w+3.112,31.813,34.13),
  f.box(52.562,f.w+3.222,5.333,31.818),f.box(47.553,52.567,49.452,53.846),
  f.box(-61.138,-21.679,15.795,20.315),f.box(-38.257,-35.234,19.952,50.954),
  f.box(-23.033,-21.638,19.94,50.951),f.box(-60.368,-21.818,48.215,52.439),
  f.box(39.539,46.19,-37.285,1.4),f.box(2.34,7.745,-37.045,back+.341)
]
export const courtTrees:Point[]=[]
for(const u of [7.632,13.098,19.033,25.17,31.37,36.157]){
  for(const d of [11.599,14.674])courtTrees.push([u,d])
}
for(const d of [9.538,16.478,23.405,29.437,38.58,46.223])courtTrees.push([49.606,d])
for(const d of [22.594,35.944,42.618])courtTrees.push([15.835,d])
courtTrees.push([30.812,21.236],[28.408,36.738],[22.426,43.437])
for(const d of [23.863,33.484,43.541])courtTrees.push([-26.51,d])
export const rails:Extent[]=[
  [12.777,12.859,19.083,25.161],[12.777,12.859,32.074,47.19]
]
export const hydrants:Point[]=[[32.918,35.88],[48.794,26.237]]
export function inCourt(x:number,z:number){
  if(x<116||x>255||z< -514||z> -429)return false
  const {u,d}=f.toLocal(x,z)
  return u>=end-1&&u<outer+.1&&d>north&&d<tip+3
}
export function courtSolids(w:Campus){
  for(const [key,b] of Object.entries(blocks)){
    if(key==='annex')continue
    w.solid(f.box(...b),key==='right'?topD:roof,'智泉外廊',lower)
  }
  w.solid(f.box(...roofCage),roof+cageHeight,'智泉屋顶格栅',roof)
  for(const {area,y} of hatches)w.solid(f.box(...area),y+hatchHeight,'智泉屋顶机房',y)
  for(const b of coreBoxes)w.solid(f.box(...b),lower,'智泉楼厅')
  const r=pierWidth/2
  for(const [u,d] of columns)w.solid(f.box(u-r,u+r,d-r,d+r),lower,'智泉方柱')
  for(const b of rails)w.solid(f.box(...b),1.018,'庭院栏杆')
  for(const [u,d] of hydrants)w.solid(f.box(u-.191,u+.191,d-.144,d+.144),1.014,'消火栓')
}

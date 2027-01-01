import type {taskBoard,TaskItem} from '../../../ui/tasks/board'
import {byId,race} from './campus'
import type {Game} from './game'
import {goalIds,jobs} from './journal'
import {subjects} from './photography'
import {designs} from './plates'
import {tasks} from './screening'
import {houses} from './sketches'
import {assignments,stories} from './gazette'
import {grove} from './grove'
import {covered,surveySteps} from './voyage'
import {crossing} from './river-route'

type Board=Parameters<typeof taskBoard>[0]
type Detail=Board['detail']
const action=(id:string,label:string,icon?:string)=>({action:id,id,label,icon})
const progress=(n:number,total:number)=>n+' / '+total

/** A preview of the local journal. Never start, resume or abandon a game on selection. */
export function activities(game:Game,selected='chime'):Board{
  const {journal:book,station,checkpoint}=game
  const timed=checkpoint>=0
  const best=book.best?'最佳 '+book.best.toFixed(2)+' 秒':'从正门到图书馆'
  const issues=book.paper?.issues??[]
  const spans=covered(book.voyage)
  const items:TaskItem[]=[
    {...jobs[0],subtitle:station?'下一站 · '+station.name:'拨准三只旧表',icon:'bell',color:'#ffda43',
      complete:book.complete,active:!!station&&!timed},
    {...jobs[1],subtitle:best,icon:'bike',color:'#70e1bf',complete:!!book.best,active:timed},
    {id:'film',title:'月轮放映会',subtitle:'筹备 '+progress(book.clips.length,tasks.length),icon:'play',
      color:'#ecab87',complete:book.clips.length===tasks.length},
    {id:'photos',title:'古建复拍',subtitle:'机位 '+progress(book.photos.length,subjects.length),icon:'camera',
      color:'#89cefa',complete:book.photos.length===subjects.length},
    {id:'sketch',title:'山居速写',subtitle:'手稿 '+progress(book.sketches.length,houses.length),icon:'book',
      color:'#c7dfa1',complete:book.sketches.length===houses.length},
    {id:'plates',title:'月轮藏书票',subtitle:'套印 '+progress(book.prints?.length??0,designs.length),icon:'flag',
      color:'#f0b3c8',complete:book.prints?.length===designs.length},
    {id:'survey',title:'钱塘巡桥',subtitle:'已巡 '+progress(spans.length,crossing.spans)+' 孔',icon:'route',
      color:'#87dfed',complete:!!book.voyage},
    {id:'grove',title:'古树寻访',subtitle:'叶拓 '+progress(book.leaves?.length??0,grove.length),icon:'book',
      color:'#b3e097',complete:book.leaves?.length===grove.length},
    {id:'paper',title:'山窗校刊',subtitle:book.paper?.draft?'在编 · '+stories[book.paper.draft.topic].section:'已刊 '+progress(issues.length,assignments.length)+' 期',
      icon:'book',color:'#ffb99a',complete:issues.length===assignments.length},
  ]
  const item=items.find(row=>row.id===selected)??items[0]
  function detail():Detail{
    switch(item.id){
      case 'ascent':return {
        item,category:'骑行计时',byline:timed?'已通过 '+progress(checkpoint-1,race.length-1)+' 个路标':best,
        instructions:'从正门骑至图书馆，依次穿过山路上的金色路标。按住 Shift 加速，弯前按空格刹车。骑行期间暂停校时。',
        warning:'下车、快旅或离开游戏会结束计时。最佳成绩自动保存。',
        steps:[{label:'正门出发'},{label:'沿金色路标上山'},{label:'抵达图书馆台阶'}],
        current:timed?1:undefined,
        actions:timed?[action('continue','继续骑行','play'),action('stop','结束计时')]:[action('ascent','从正门起跑','bike')],
      }
      case 'film':return {
        item,category:'短片筹备',byline:'之江一日 · 小礼堂',
        instructions:'走进老楼，把校园影像准备好。完成五站后到小礼堂放映，也可以到文创店设计电影票。',
        steps:tasks.map(t=>({label:t.title,note:t.place,complete:book.clips.includes(t.id)})),
        actions:[action('program','查看放映计划','play')],
      }
      case 'photos':return {
        item,category:'地标摄影',byline:'月轮拾景 · 六处古建',
        instructions:'在指定机位对准建筑细节，圆环变金色时按快门。集齐六处可保存《月轮拾景》插画。',
        steps:subjects.map(s=>({label:s.title,note:byId(s.id).name,complete:book.photos.includes(s.id)})),
        actions:[action('historicAlbum','选择复拍机位','camera')],
      }
      case 'sketch':return {
        item,category:'观察建筑',byline:'月轮山居图',
        instructions:'沿山路找齐五栋房子。站在屋前看清门窗和外廊的区别，再补完速写。',
        steps:houses.map(h=>({label:byId(h.id).name,note:h.old,complete:book.sketches.includes(h.id)})),
        actions:[action('sketchbook','翻开速写本','book')],
      }
      case 'plates':return {
        item,category:'借版与套印',byline:'四号楼与五号楼',
        instructions:'在四号楼外文馆借印版，带到五号楼对准两道颜色。印好的藏书票可保存为图片。',
        steps:designs.map(d=>({label:d.title,note:d.clue,complete:book.prints?.includes(d.id)})),
        actions:[action('prints','查看藏书票','flag')],
      }
      case 'survey':return {
        item,category:'模型艇试航',byline:book.voyage?'最快 '+book.voyage.seconds.toFixed(1)+' 秒':'月轮桥廊 · 望江台',
        instructions:'从望江台遥控模型艇。驶到水尺旁制动抄表，穿过桥孔，再停稳靠泊。手记保留最快航迹和已巡桥孔。',
        steps:surveySteps.map(label=>({label,complete:!!book.voyage})),
        actions:[action('survey','查看试航与航迹','route')],
      }
      case 'grove':return {
        item,category:'自然观察',byline:'枫香与古樟',
        instructions:'前往两株古树，观察叶脉并拓印叶片。集齐两张叶拓可以保存叶谱。',
        steps:grove.map(t=>({label:t.name,note:t.site,complete:book.leaves?.includes(t.id)})),
        actions:[action('grove','翻开叶谱','book')],
      }
      case 'paper':return {
        item,category:'校刊采编',byline:'山窗报摊 · 乔禾',
        instructions:'去报摊选题，采访同学、拍摄校园，再由你选标题和版式，付印两期校刊。',
        steps:assignments.map(s=>({label:stories[s.id].section,note:s.name,complete:issues.some(i=>i.topic===s.id)})),
        // The shared paper-plane button already owns the DOM id "paper".
        actions:[{...action('paper',book.paper?.draft?'继续采编':'查看山窗校刊','book'),id:'readGazette'}],
      }
      default:return {
        item,category:'校园委托',byline:'同怀堂 · 月轮钟声',
        instructions:'钟楼的指针停住了。按线索拨准三只旧表，回到草坪，唤醒同怀堂的钟声。',
        steps:goalIds.map((id,i)=>({label:byId(id).name,note:id==='clock'?'敲响钟楼':'拨准旧表',
          complete:station?i<book.next:book.complete})),
        current:station?book.next:undefined,
        actions:station?[action('jumpTo','直达'+station.name,'bolt'),action('navigate','沿路前往'),action('giveUp','放弃校时')]:
          [action('start',book.complete?'再次校时':'开始校时','bell'),...(book.complete?[action('card','保存明信片')]:[])],
      }
    }
  }
  const state=detail()
  if(timed&&item.id!=='ascent'){
    state.warning='骑行计时中。请先在「骑上月轮山」中结束计时，再开始其他活动。'
    state.actions=[action('returnRace','返回计时','bike')]
  }
  return {label:'之江活动',completed:items.filter(it=>it.complete).length,total:items.length,items,detail:state}
}

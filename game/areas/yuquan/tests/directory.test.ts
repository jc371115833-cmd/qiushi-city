import {test} from 'node:test'
import assert from 'node:assert/strict'
import {directory,searchPlaces,gatePlaces,groups,type Group} from '../src/navigation/directory'
import {PLACES} from '../src/world/places'

const find=(s:string,g:Group='全部',visited:number[]=[])=>searchPlaces(s,g,visited,{x:0,z:12}).map(v=>v.i)
test('Every destination has a category and gates are distinct',()=>{
  assert.equal(find('').length,PLACES.length)
  for(const {i,kind} of directory){
    assert.ok(groups.includes(kind),PLACES[i].name)
    assert.equal(find(PLACES[i].name)[0],i,PLACES[i].name)
  }
  assert.equal(gatePlaces.length,7)
  assert.deepEqual(new Set(find('','校门')),new Set([0,22,13,14,15,36,43]))
  assert.equal(find('','未到访',[1,22,69]).length,PLACES.length-3)
})
test('Common names, numerals, IME forms and road names find entrances',()=>{
  for(const [query,i] of [['校医院',58],['毛像',27],['毛主席',27],['教一',2],['十一教',49],['教１',2],['18教',65],['第十四教学楼',68],['一舍',10],['大ｕ',10],['菜鸟',71],['邮递',71],['小桥门',22],['快递',71],['食天一隅',57],['古茗',69],['小乐惠',59],['gu ming',69],['BG树',47],['启园店',70],['西门',36],['2舍',73],['求是小路门',43]] as const)assert.equal(find(query)[0],i,query)
  assert.ok(find('玉古路','校门').includes(13))
  assert.deepEqual(find('无结果 xyz <b>'),[])
  assert.deepEqual(find('三食堂','运动'),[])
})

test('activity and achievement names lead to playable entrances in the map finder',()=>{
  for(const [q,i] of [['我就在楼下',52],['听声寻人',52],['麦思威 拉花',12],['杯中玉泉',12],
    ['咖啡拉花',12],['自由游泳',37],['随便游',37],['樱花合影',150]] as const)
    assert.equal(find(q)[0],i,q)
  assert.deepEqual(new Set(find('团结向上 双泉')),new Set([29,30]))
  assert.deepEqual(find('坐下看双泉 北池'),[29])
  assert.deepEqual(find('双泉 南池'),[30])
})

test('nearby services resolve by branch, old name and street number',()=>{
  assert.deepEqual(new Set(find('瑞幸')),new Set([62,103]))
  for(const [q,i] of [['瑞幸咖啡智泉路店',103],['求是便利7号',103],['瑞幸新桥门店',62],['新桥门收发室',109],['求是茶叶',104],['达克布蕾',105],['眼镜店',107],['KFC',108],['电信',111],['留学生宿舍',112],['ICZU',112],['祖国万岁',113],['国旗杆',113]] as const)
    assert.equal(find(q)[0],i,q)
})

test('all 32 residence numbers lead to the corresponding approach, including the paired block',()=>{
  const places=[10,73,98,99,100,101,66,114,116,117,118,102,119,120,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,76,75,115]
  for(const [i,id] of places.entries())for(const q of [(i+1)+'舍','学生'+(i+1)+'舍','dorm'+(i+1),(i+1)+'号宿舍']){
    assert.equal(find(q)[0],id,q)
  }
  assert.equal(find('公主楼')[0],114)
  assert.equal(find('U字楼')[0],115)
})

// The themed specials and their effects are fictional. Dish numbers are stable save IDs.
export const SPECIAL_SECONDS=120
export const windows=[
  {name:'春 · 面档',effect:'踏云跳',text:'脚步变轻，一跃跳上树冠。',color:'#256947',icon:'jump'},
  {name:'夏 · 清味',effect:'追风跑',text:'步行、奔跑速度提高近五成。',color:'#1c7185',icon:'bolt'},
  {name:'秋 · 煲仔',effect:'雁阵纸机',text:'投一次纸飞机，同时飞出五架。',color:'#995124',icon:'plane'},
  {name:'冬 · 热汤',effect:'无限续航',text:'驾驶和纸翼加速不消耗能量。',color:'#535987',icon:'bolt'}
]
export const specials=[
  ['立春','春笋雪菜面','春笋出土，早八的同学也该出被窝了。'],
  ['雨水','虾仁片儿川','撑伞能挡住雨，撑不住这一碗的香。'],
  ['惊蛰','爆鳝葱油面','雷没响，锅里先噼里啪啦了。'],
  ['春分','双浇拌面','白天黑夜各一半，浇头也一样。'],
  ['清明','艾草手擀面','春天能揉进面里，假期能拉长吗？'],
  ['谷雨','龙井鸡丝面','师傅说别拿茶汤洗筷子。'],
  ['立夏','乌米饭配茶叶蛋','称完体重再吃，立夏的仪式感。'],
  ['小满','凉拌茭白','小满的碗里，阿姨还是打了个大满。'],
  ['芒种','冰镇杨梅汤','这杯不加冰，赶去交作业的路上会化。'],
  ['夏至','麻酱凉面','白昼这么长，吃完还来得及睡个午觉。'],
  ['小暑','荷叶清香饭','揭开荷叶，食堂里也有了曲院风荷。'],
  ['大暑','桂花绿豆沙','后排那位同学，空调遥控器放回去。'],
  ['立秋','酱鸭煲仔饭','贴秋膘之前，先把车停好。'],
  ['处暑','菌菇滑鸡煲','砂锅的余温比暑假更持久。'],
  ['白露','莲藕排骨煲','藕断丝连，像你和没写完的报告。'],
  ['秋分','南瓜小米煲','一半软糯，一半锅巴，室友已经分好了。'],
  ['寒露','板栗牛腩煲','板栗已剥，省下的时间可以抢座。'],
  ['霜降','萝卜焖肉煲','今天萝卜甜，食堂门口的桂花也甜。'],
  ['立冬','鲜肉小馄饨','皮薄，馅大，书包里还有一双筷子。'],
  ['小雪','鱼圆豆腐汤','没等到雪，碗里先白了。'],
  ['大雪','笋干老鸭煲','炖汤用了两节大课，趁热喝。'],
  ['冬至','黑芝麻汤圆','最后一颗汤圆，给还在做实验的同学。'],
  ['小寒','砂锅鱼头','锅里咕嘟一声，走廊里少了三件羽绒服。'],
  ['大寒','腌笃鲜','天再冷，这一勺已经尝得到春天了。']
] as const
export const courseOf=(id:number)=>Math.floor(id/6)
export const sampledWindows=(dishes:number[])=>new Set(dishes.map(courseOf)).size
export function recommend(dishes:number[],counter:number){
  const untried=specials.findIndex((_,i)=>courseOf(i)===counter&&!dishes.includes(i))
  return untried<0?counter*6:untried
}

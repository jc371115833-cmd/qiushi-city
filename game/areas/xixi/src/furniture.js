import { bookExhibit, createFurnisher, drawBook, lessonColumns } from '../../../engine/scene/furniture.js'

export const furnish = createFurnisher({
  label: 'XIXI',
  sky: '#b7d5ca',
  hills: ['#a7bdaf', '#77a39b', '#427d7b', '#325c60', '#203e4c'],
  prints: {
    dawn: '书院春晓', morning: '书院晨光', dusk: '西溪暮色', moon: '西溪月色',
    exhibition: '北园书声', jogging: '北园晨跑', residence: '北园晨光',
  },
  reading: ['文史阅览室', 'HUMANITIES    /    READING ROOM'],
  stacks: ['文学与历史', 'LITERATURE    /    HISTORY'],
  lesson: ['诗与江南', '杜牧     /     江南春'],
  notes: ['读诗笔记', '杜牧     /     江南春'],
  lab: {
    subject: 'HUMANITIES', style: 'archive',
    titles: ['古籍修复', '数字人文'], posters: ['古籍典藏', '江南春'],
  },
  dorm: '听雨',
  meals: [
    ['西溪食堂  ·  家常风味', '东坡肉/时蔬小炒/番茄炒蛋/冬瓜汤'],
    ['西溪食堂  ·  面点小食', '片儿川/小笼包/鲜肉馄饨/葱油拌面'],
  ],
  exhibition: '文史典藏',
  club: '西溪诗会',

  drawLesson: lessonColumns([
    ['千里莺啼绿映红', '声色    莺啼 · 绿树 · 红花'],
    ['水村山郭酒旗风', '动静    水村 · 酒旗 · 春风'],
    ['南朝四百八十寺', '古今    南朝寺院'],
    ['多少楼台烟雨中', '远近    烟雨楼台'],
  ]),
  drawEmblem: drawBook,
  buildExhibit: bookExhibit,
})

import { bookExhibit, createFurnisher, drawBook, lessonColumns } from '../../../engine/scene/furniture.js'
import { destinations, yiwu, eventClock } from './cities.js'

// ljy6978's bilingual exhibition uses the same clock as the passport.
function drawExchange({ g, w, h, title, subtitle, text, rect }) {
  const colors = ['#3bd0b1', '#ff966b', '#ffcf57', '#80baf1']
  rect(0, 0, w, h, '#0b3243')
  text(title, 39, h * 0.199, 53, '#fff3d6')
  text(subtitle, 41, h * 0.298, 22, '#95d4d2')
  const group = [...destinations, yiwu]
  const dial = Math.min(79, h * 0.166)
  group.forEach((city, i) => {
    const x = 138 + i * 241, y = h * 0.579
    g.fillStyle = colors[i]
    g.beginPath()
    g.arc(x, y, dial, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#0b3243'
    g.beginPath()
    g.arc(x, y, dial - 6, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = colors[i]
    g.lineWidth = 6
    g.lineCap = 'round'
    const a = eventClock(city, 17).hour * Math.PI / 6
    g.beginPath()
    g.moveTo(x, y - dial * 0.77)
    g.lineTo(x, y)
    g.lineTo(x + dial * 0.55 * Math.sin(a), y - dial * 0.55 * Math.cos(a))
    g.stroke()
    g.textAlign = 'center'
    text(city.cityEn.toUpperCase(), x, h * 0.83, 24, colors[i])
    text(city.greeting.replace('!', ''), x, h * 0.947, 33, '#fff9dd')
  })
}

export const furnish = createFurnisher({
  label: 'YIWU',
  layouts: ['reading', 'student', 'dorm2', 'teaching', 'lab', 'canteen', 'office', 'hotel', 'sport', 'exchange'],
  sky: '#b7d5ca',
  hills: ['#a7bdaf', '#77a39b', '#427d7b', '#325c60', '#203e4c'],
  prints: {
    morning: '湖畔晨光', dusk: '双江湖暮色', moon: '双江湖月色',
    jogging: '环湖晨跑', residence: '义乌晨光',
  },
  periodicals: '阅见世界',
  stacks: ['医学与人文', 'MEDICINE    /    HUMANITIES'],
  lesson: ['国际医学讲堂', 'CAMPUS ORIENTATION'],
  notes: ['校园词汇', 'CAMPUS DICTIONARY'],
  office: '综合办公室',
  reception: { hotel: '交流中心前台', office: '访客接待' },
  lab: {
    subject: 'OPTICS', style: 'archive',
    titles: ['光学互动室', '数字影像室'], posters: ['光谱世界', '校园词汇'],
  },
  captions: { research: 'YIWU    /    IMAGING' },
  meals: [
    ['双江湖食堂  ·  家常风味', '东坡肉/时蔬小炒/番茄炒蛋/冬瓜汤'],
    ['双江湖食堂  ·  面点小食', '片儿川/小笼包/鲜肉馄饨/葱油拌面'],
  ],
  gallery: {
    kind: 'exchange',
    headings: [['世界问候展', 'WORLD GREETINGS    /    YIWU 17:00'], ['伙伴城市展', 'PARTNER CITIES    /    YIWU 17:00']],
    style: drawExchange,
    archive: [['Jambo', 'NAIROBI    /    你好'], ['Salom', 'TASHKENT    /    你好']],
    landscapes: [['สวัสดี', 'BANGKOK    /    曼谷'], ['你好', 'YIWU    /    义乌']],
  },
  club: '国际交流周',

  drawLesson: lessonColumns([
    ['国际馆', 'International Hall'],
    ['图书馆', 'Library'],
    ['学术交流中心', 'Academic Exchange Center'],
    ['教学楼', 'Learning and Teaching Building'],
  ]),
  drawEmblem: drawBook,
  buildExhibit: bookExhibit,
})

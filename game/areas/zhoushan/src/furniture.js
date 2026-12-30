import { createFurnisher } from '../../../engine/scene/furniture.js'

// sadlywo's island prints, ocean physics boards and research vessel.
const PI = Math.PI
const BOTH = [-1, 1]

export const furnish = createFurnisher({
  label: 'ZHOUSHAN',
  layouts: [
    'library', 'student', 'dorm2', 'dorm3', 'dorm4', 'teaching', 'lab',
    'dorm', 'canteen', 'office', 'medical', 'hotel', 'sport', 'history',
  ],
  sky: '#91cdce',
  hills: ['#91b7b6', '#4b959c', '#23798b', '#195971', '#113b52'],
  sunset: /月|酒店|海岛印象|听潮/,
  prints: {
    dawn: '逐浪东海', morning: '东海日出', dusk: '海岛印象', moon: '海上明月',
    exhibition: '山海之间', jogging: '海岛晨光', residence: '东海晨光',
  },
  captions: {
    reading: 'ZHOU SHAN    /    ISLANDS',
    stacks: 'ISLANDS    /    EAST CHINA SEA',
    office: 'ZHEJIANG UNIVERSITY    /    ZHOUSHAN',
    laboratory: 'OCEAN RESEARCH    /    WAVE DYNAMICS',
    research: 'OCEAN OBSERVATION',
    dorm: 'ISLAND DAYS    /    ZHOUSHAN',
    college: 'OCEAN COLLEGE',
    guest: 'EVENING ON THE EAST CHINA SEA',
    studio: 'ISLAND PRINT STUDIO',
    club: 'ZHOU SHAN    /    ART CLUB',
    residence: 'ZHOU SHAN    /    STUDENT RESIDENCE',
    exhibition: 'ZHOU SHAN    /    OCEAN COLLEGE',
  },
  reading: ['海洋文献阅览室', 'MARINE SCIENCES    /    READING ROOM'],
  stacks: ['海洋科学与技术', 'P7    /    OCEANOGRAPHY'],
  lesson: ['波动与海洋', '海洋物理学     /     线性波动'],
  classroom: ['海洋科学', 'EXPLORING OUR OCEANS'],
  notes: ['潮汐与波浪', 'WAVE DYNAMICS'],
  lab: {
    subject: 'OCEAN RESEARCH', style: 'plot',
    titles: ['海洋观测实验室', '海洋工程实验室'], posters: ['海洋观测', '潮汐与波浪'],
  },
  dorm: '听潮',
  dorm4: '望海',
  meals: [
    ['知味馆  ·  家常风味', '红烧带鱼/时蔬小炒/番茄炒蛋/紫菜汤'],
    ['知味馆  ·  面点小食', '海鲜面/小笼包/鲜肉馄饨/葱油拌面'],
  ],
  reception: { hotel: '海际酒店' },
  exhibition: '海洋学科',
  club: '海岛采风',

  drawLesson({ h, fg, accent, rect, curve, text }) {
    const mid = h * 0.62
    for (let i = 0; i <= 10; i++) rect(451 + i * 49, h * 0.4, 1, h * 0.43, fg + '42')
    for (let i = -3; i <= 3; i++) rect(451, mid + (i * h) / 14, 490, 1, fg + '42')
    rect(450, h * 0.4, 2, h * 0.43, fg)
    rect(450, mid, 503, 2, fg)
    for (const phase of [0, PI / 2]) {
      curve(451, 940, (x) => mid - Math.sin((x - 451) * 0.031 + phase) * h * 0.16, phase ? accent : fg)
    }
    text('η(x,t) = A cos(kx − ωt)', 48, h * 0.54, 30, fg, false)
    text('k = 2π / λ', 48, h * 0.68, 28, fg, false)
    text('T = 2π / ω', 48, h * 0.81, 28, fg, false)
    text('x', 952, mid + 12, 22, fg, false)
  },

  drawEmblem(g, h, { title, sunset, rect }) {
    const lighthouse = /日出|听潮|晨光|东海/.test(title)
    if (lighthouse) {
      rect(329, h * 0.42, 39, h * 0.24, '#fff9df')
      rect(329, h * 0.51, 39, h * 0.077, '#d66842')
      rect(323, h * 0.407, 51, h * 0.023, '#23334d')
      rect(332, h * 0.357, 33, h * 0.05, '#d66842')
      rect(338, h * 0.363, 21, h * 0.037, '#fff9df')
      rect(326, h * 0.344, 45, h * 0.013, '#23334d')
    } else if (sunset) {
      g.beginPath()
      g.moveTo(608, h * 0.68)
      g.lineTo(686, h * 0.452)
      g.lineTo(686, h * 0.68)
      g.fillStyle = '#fff0d7'
      g.fill()
      rect(598, h * 0.692, 130, h * 0.024, '#f9ddaa')
    }
  },

  buildExhibit(box, x, z, { CLAY, BLUE, WHITE, SLATE, STEEL, GOLD }) {
    // Research vessel with a wheelhouse, radio mast and sampling winch.
    box(x, 1.008, z, 1.213, 0.076, 0.276, CLAY)
    box(x, 1.105, z, 1.388, 0.127, 0.296, BLUE)
    box(x, 1.171, z, 1.371, 0.024, 0.304, WHITE)
    box(x - 0.216, 1.242, z, 0.449, 0.119, 0.236, WHITE)
    box(x - 0.296, 1.337, z, 0.268, 0.075, 0.241, SLATE)
    box(x - 0.296, 1.388, z, 0.305, 0.027, 0.247, WHITE)
    box(x - 0.235, 1.467, z, 0.012, 0.148, 0.012, STEEL)
    box(x - 0.235, 1.519, z, 0.11, 0.013, 0.019, STEEL)
    for (const t of BOTH) box(x + 0.472, 1.266, z + t * 0.11, 0.035, 0.175, 0.024, GOLD)
    box(x + 0.472, 1.365, z, 0.035, 0.024, 0.248, GOLD)
  },
})

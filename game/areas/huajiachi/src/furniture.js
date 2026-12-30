import { createFurnisher } from '../../../engine/scene/furniture.js'

const BOTH = [-1, 1]

export const furnish = createFurnisher({
  label: 'HUAJIACHI',
  sky: '#c6dcaa',
  hills: ['#c3c77d', '#a5b951', '#77964b', '#507644', '#314f3b'],
  prints: {
    dawn: '稻田秋色', morning: '阡陌晨光', dusk: '稻田暮色', moon: '华家池月色',
    exhibition: '阡陌之间', jogging: '华家池晨跑', residence: '华家池晨光',
  },
  reading: ['农学阅览室', 'AGRICULTURE    /    READING ROOM'],
  stacks: ['农学与植物学', 'AGRICULTURE    /    BOTANY'],
  lesson: ['植物与光', '植物生理学     /     光合作用'],
  notes: ['叶片与光合作用', 'BOTANY    /    PHOTOSYNTHESIS'],
  lab: {
    subject: 'BOTANY', style: 'campus',
    titles: ['植物形态', '植物生理'], posters: ['田间观察', '光合作用'],
  },
  dorm: '听荷',
  meals: [
    ['华家池食堂  ·  家常风味', '葱油鸡/清炒时蔬/茄子煲/玉米汤'],
    ['华家池食堂  ·  面点小食', '雪菜肉丝面/小笼包/鲜肉馄饨/葱油拌面'],
  ],
  exhibition: '农学春秋',
  club: '田野写生',

  drawLesson({ g, h, board, fg, accent, text }) {
    text('叶绿体吸收光能', 48, h * 0.52, 33, fg)
    text('原料    二氧化碳和水', 48, h * 0.7, 30, fg, false)
    text('产物    有机物和氧气', 48, h * 0.86, 30, accent, false)
    // Draw the midrib and paired veins in the same frame as the blade.
    g.save()
    g.translate(690, h * 0.645)
    g.rotate(-0.33)
    g.beginPath()
    g.moveTo(-131, 0)
    g.quadraticCurveTo(-68, -130, 156, 0)
    g.quadraticCurveTo(-68, 130, -131, 0)
    g.fillStyle = board ? '#599b65' : '#8bb665'
    g.fill()
    g.beginPath()
    g.moveTo(-170, 0)
    g.lineTo(156, 0)
    for (const j of [-85, -43, -1, 41]) {
      for (const s of BOTH) {
        g.moveTo(j, 0)
        g.lineTo(j + 52, s * (36 - j * 0.19))
      }
    }
    g.strokeStyle = fg
    g.lineWidth = 3
    g.stroke()
    g.restore()
    g.beginPath()
    g.arc(910, h * 0.465, 24, 0, 2 * Math.PI)
    g.fillStyle = accent
    g.fill()
  },

  drawEmblem(g, h) {
    // Three bowed panicles of ripe grain above the fields.
    for (const x of [686, 787, 888]) {
      g.save()
      g.translate(x, h)
      g.scale(1, h / 500)
      g.rotate((x - 787) * 0.0016)
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(10, -173, -53, -247)
      g.strokeStyle = '#f6d187'
      g.lineWidth = 5
      g.stroke()
      g.fillStyle = '#ffe099'
      for (let i = 0; i < 5; i++) {
        for (const s of BOTH) {
          g.beginPath()
          g.ellipse(-47 + 8 * i + 10 * s, -238 + 21 * i, 7, 16, s * 0.82, 0, Math.PI * 2)
          g.fill()
        }
      }
      g.restore()
    }
  },

  buildExhibit(box, x, z, { JADE, GOLD }) {
    // Field plots separated by irrigation channels.
    box(x, 1.012, z, 1.39, 0.08, 0.78, JADE)
    for (const t of BOTH) {
      for (let i = -2; i <= 2; i++) {
        box(x + 0.266 * i, 1.09, z + t * 0.18, 0.237, 0.08, 0.32, (i + t) % 3 ? GOLD : 0x799856)
      }
    }
  },
})

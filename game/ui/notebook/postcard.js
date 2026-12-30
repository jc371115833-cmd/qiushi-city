// Shared from sadlywo's Xixi and Huajiachi journals. See the campus NOTICE files.
// The campus keeps its own illustration and typography. Cover and keepsake
// always draw from the same art, local results and original station order.
export function cover({art}) {
  return `<svg aria-hidden="true" viewBox="0 0 560 250" preserveAspectRatio="xMidYMid slice">${art}</svg>`
}

// The card is generated entirely from the journal artwork, even when offline.
export async function saveCard({art, fontSize, spacing}, { story, route, state }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="1140" viewBox="0 0 560 570"
    font-family="Microsoft YaHei, PingFang SC, sans-serif" fill="#183f41">
    <rect width="560" height="570" fill="#fcf7e9"/>
    <svg width="560" height="250">${art}</svg>
    <text x="28" y="293" font-size="26" font-weight="bold" letter-spacing="3">${story.name}</text>
    <text x="532" y="291" font-size="13" text-anchor="end" letter-spacing="2">浙江大学 · 校园漫游</text>
    ${route
      .map(
        (goal, i) => `<g transform="translate(28 ${312 + i * 78})">
      <path d="M0 0H504" stroke="#ccd4c6"/>
      <g transform="translate(29 39) rotate(-6)" stroke="#b6402d" fill="none">
        <rect x="-27" y="-19" width="54" height="38" rx="6" stroke-width="2"/>
        <rect x="-24" y="-16" width="48" height="32" rx="4"/>
        <text y="6" fill="#b6402d" stroke="none" text-anchor="middle" font-size="18" font-family="KaiTi, STKaiti, serif">${story.pieces[i]}</text>
      </g>
      <text x="78" y="30" font-size="12" fill="#5a786d">${goal.label} · ${state.best[i]} 分</text>
      <text x="78" y="56" font-size="${fontSize}" letter-spacing="${spacing}">${story.notes[i]}</text>
    </g>`,
      )
      .join('')}
  </svg>`
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  canvas.getContext('2d').drawImage(image, 0, 0)
  const link = document.createElement('a')
  link.download = story.name + '·纪念明信片.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}

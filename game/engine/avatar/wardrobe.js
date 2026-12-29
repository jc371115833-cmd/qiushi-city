/** Persist these ids. Array order also preserves the original three styles and four faces. */
export const faces = [
  { id: 'qinglang', name: '清朗', tone: '#e1b399', brow: '004', skin: 'male3' },
  { id: 'yanchuan', name: '砚川', tone: '#d19a7d', brow: '008', skin: 'male' },
  { id: 'zhixia', name: '知夏', tone: '#efbfa8', brow: '002', skin: 'female3' },
  { id: 'muqing', name: '沐晴', tone: '#e8b79e', brow: '001', skin: 'female' },
]

// Shell, yoke, trousers, bag and trim. The lightweight mesh and the GLB
// share the same swatches, including the graduation reward.
export const uniforms = [
  { id: 'qiushi-blue', name: '求是蓝', kit: [0x1d61bf, 0xf1f5f4, 0x2d3542, 0xf58725, 0xff962c] },
  { id: 'night-black', name: '夜行黑', kit: [0x212631, 0x3b4552, 0x272e3b, 0xe7b044, 0xffda69] },
  { id: 'mint-green', name: '薄荷绿', kit: [0x1c897f, 0xe2f5ec, 0x344145, 0xdc7643, 0xffad60] },
  { id: 'maple-red', name: '枫叶红', kit: [0xb73339, 0xf3e7d2, 0x30354a, 0x20304c, 0xffbf67] },
  { id: 'jacaranda', name: '蓝花楹', kit: [0x464797, 0x81c1ea, 0x293049, 0xb2ce40, 0xdff747] },
  { id: 'bayberry', name: '杨梅紫', kit: [0x713651, 0xffeaca, 0x3d3541, 0xd99b65, 0xefa56a] },
  { id: 'cloud-white', name: '云朵白', kit: [0xfaf6eb, 0x2d4f7a, 0x2b3852, 0x497bbe, 0xe65739] },
  { id: 'graduation', name: '毕业限定', kit: [0xe97c26, 0x2d3940, 0x32363a, 0x1f373f, 0xe1efbc] },
]

// Matching jackets when a device cannot draw the full skinned model.
export const travelKits = [
  [0xe8eeec, 0x2a5781, 0x293c54, 0x35618e, 0xe9ad5e],
  [0x35695f, 0xd4dbb1, 0x41434a, 0x484e50, 0xef983d],
  [0xe19498, 0xfff7e0, 0x5b5e79, 0xd2b597, 0xb74456],
]

export const looks = [
  { id: 'qinghai', name: '晴海', color: '#3982b9' },
  { id: 'songfeng', name: '松风', color: '#39746a' },
  { id: 'luoying', name: '落樱', color: '#dc8f96' },
  ...uniforms.map(({ id, name, kit }) => ({ id, name, color: '#' + kit[0].toString(16).padStart(6, '0') })),
]

export function defaultFace(look) {
  return look === 2 ? 2 : look === 1 ? 1 : 0
}

// The three original looks have their own hair and accessories. The campus
// jackets reuse a head style per face, so a new jacket needs no extra JPEGs.
export function headStyle(look, face) {
  return look === 1 || look === 2 ? look : look >= 3 && face >= 2 ? 2 : 0
}

export function portraitPath(look, face) {
  return 'character/portrait-' + headStyle(look, face) + face + '.jpg'
}

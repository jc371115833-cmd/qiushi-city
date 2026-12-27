// Options and saves do not depend on the WebGL renderer.
export const weatherNames={sun:'晴空',rain:'阵雨',mist:'山雾',fall:'金秋'}
export type Weather=keyof typeof weatherNames
export const qualityNames={auto:'自动',high:'精细',balanced:'均衡',light:'流畅'}
export type Quality=keyof typeof qualityNames

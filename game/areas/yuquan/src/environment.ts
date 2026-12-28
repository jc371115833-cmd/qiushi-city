// Options and saves do not depend on the WebGL renderer.
export const weatherNames={sun:'晴空',rain:'阵雨',mist:'山雾',fall:'金秋',spring:'春樱'}
export type Weather=keyof typeof weatherNames
const cycle=Object.keys(weatherNames) as Weather[]
export const nextWeather=(weather:Weather)=>cycle[(cycle.indexOf(weather)+1)%cycle.length]
export const isWeather=(value:unknown):value is Weather=>typeof value==='string'&&Object.hasOwn(weatherNames,value)

export const qualityNames={auto:'自动',high:'精细',balanced:'均衡',light:'流畅'}
export type Quality=keyof typeof qualityNames
export const isQuality=(value:unknown):value is Quality=>typeof value==='string'&&Object.hasOwn(qualityNames,value)

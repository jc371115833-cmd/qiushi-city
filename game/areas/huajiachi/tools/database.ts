import {readFileSync} from 'node:fs'

export function database(){
  return readFileSync(new URL('../src/huajiachi.json',import.meta.url),'utf8')
}

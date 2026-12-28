import {readFileSync} from 'node:fs'

export function database(){
  return readFileSync(new URL('../src/xixi.json',import.meta.url),'utf8')
}

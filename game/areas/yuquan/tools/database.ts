import geography from '../src/data/yuquan.json'
import levels from '../src/data/levels.json'
import {mapDatabase} from '../src/distribution'

export function database(){return mapDatabase(geography,levels)}

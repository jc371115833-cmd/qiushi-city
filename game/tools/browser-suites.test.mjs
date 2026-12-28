import test from 'node:test'
import assert from 'node:assert/strict'
import {selectCases,selectSuites,suites} from './browser-suites.mjs'

test('one registry covers the default browser run, named groups and --all',()=>{
  const defaults=selectSuites([])
  assert.deepEqual(defaults.slice(0,4),['yuquan:smoke','yuquan:touch','yuquan:landscape','yuquan:end'])
  assert.deepEqual(defaults.filter(key=>key.endsWith(':smoke')),[...suites.keys()].filter(key=>key.endsWith(':smoke')))
  assert.deepEqual(selectSuites(['jade','flight','yuquan:jade']),['yuquan:jade','yuquan:flight'])
  assert.deepEqual(selectSuites(['--all']),[...suites.keys()])
  for(const args of [['--all','jade'],['--list','abc'],['touch','typo']]){
    assert.throws(()=>selectSuites(args),/没有这组测试/)
  }
})

test('a bad width or shop ID fails even if some other selections are valid',()=>{
  const screens=[[1440,850,false],[390,844,true],[844,390,true]]
  assert.deepEqual(selectCases(screens,[]),screens)
  assert.deepEqual(selectCases(screens,['844','390']),screens.slice(1))
  assert.deepEqual(selectCases([0,1,3,2],['2','0']),[0,2])
  for(const args of [['480'],['844','844px'],['390','0'],['--solo']]){
    assert.throws(()=>selectCases(screens,args),/可选 1440 390 844/)
  }
  assert.throws(()=>selectCases([0,1],['2']),/可选 0 1/)
  assert.throws(()=>selectCases([],[]),/缺少测试用例/)
})

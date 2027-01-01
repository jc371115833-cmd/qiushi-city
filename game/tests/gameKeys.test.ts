import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gameKey} from '../platform/gameKeys'

test('七校区按物理键、字母或旧浏览器键码统一识别 WASD 和上下车键',()=>{
  for(const ch of 'WASDEF'){
    const code='Key'+ch
    for(const input of [
      {code,key:ch.toLowerCase()},{code,key:'Process',keyCode:229},{key:ch},
      {code:'Unidentified',key:ch.toLowerCase()},{code:'',keyCode:ch.charCodeAt(0)},
      {code:'Unidentified',which:ch.charCodeAt(0)},{code:ch,key:'Process'},
    ])assert.equal(gameKey(input),code)
  }
  assert.equal(gameKey({code:'KeyW',key:'z'}),'KeyW')
  assert.equal(gameKey({code:'',key:'Process',keyCode:229}),'')
  assert.equal(gameKey({key:'水'}),'')
})

test('方向键、数字 0、Shift 和空格的替代表示不丢失，未知按键不误触',()=>{
  assert.equal(gameKey({key:'0'}),'Digit0')
  assert.equal(gameKey({key:'0',location:3}),'Numpad0')
  assert.equal(gameKey({keyCode:96}),'Numpad0')
  assert.equal(gameKey({key:'9'}),'Digit9')
  assert.equal(gameKey({keyCode:105}),'Numpad9')
  assert.equal(gameKey({key:'`'}),'Backquote')
  assert.equal(gameKey({keyCode:192}),'Backquote')
  assert.equal(gameKey({key:'Shift',location:2}),'ShiftRight')
  assert.equal(gameKey({keyCode:16}),'ShiftLeft')
  assert.equal(gameKey({key:' '}),'Space')
  assert.equal(gameKey({key:'ArrowRight'}),'ArrowRight')
  assert.equal(gameKey({keyCode:38}),'ArrowUp')
  assert.equal(gameKey({code:'ControlLeft',key:'Control'}),'ControlLeft')
  assert.equal(gameKey({}),'')
})

test('camera and dialog shortcuts fall back to labels and legacy virtual keys',()=>{
  for(const [key,keyCode,code] of [
    ['+',187,'Equal'],['-',189,'Minus'],['Escape',27,'Escape'],['Enter',13,'Enter'],['/',191,'Slash'],
    ['F2',113,'F2'],
  ] as const){
    assert.equal(gameKey({key}),code)
    assert.equal(gameKey({keyCode}),code)
  }
  assert.equal(gameKey({code:'Unidentified',key:'+',location:3}),'NumpadAdd')
  assert.equal(gameKey({key:'-',location:3}),'NumpadSubtract')
  assert.equal(gameKey({which:107}),'NumpadAdd')
  assert.equal(gameKey({which:109}),'NumpadSubtract')
  assert.equal(gameKey({code:'Unidentified',which:113}),'F2')
  assert.equal(gameKey({code:'KeyW',key:'F2'}),'KeyW')
  assert.equal(gameKey({code:'KeyP',key:'+'}),'KeyP')
})

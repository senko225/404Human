import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {library,selectNotes} from '../library.mjs'
test('主管和同供應商成員隔離，授權可撤回，舊版本不能覆寫',()=>{
 const notes=library(new DatabaseSync(':memory:'))
 const save={op:'save',body:'先測試',category:'核心',readers:[]}
 notes.change(save,'甲')
 const get=role=>selectNotes(notes.list(),role,'測試','乙')
 assert.match(get('boss'),/先測試/)
 assert.equal(get('claude'),'')
 const old=notes.list()[0]
 notes.change({...old,op:'save',readers:['claude']})
 assert.match(get('claude'),/先測試/)
 assert.equal(get('codex'),'')
 assert.throws(()=>notes.change({...old,op:'archive'}))
 notes.change({...notes.list()[0],op:'save',readers:[]})
 assert.equal(get('claude'),'')
})
test('鎖定禁止修改與封存，封存不再送出，還原後生效',()=>{
 const notes=library(new DatabaseSync(':memory:'))
 notes.change({op:'save',body:'偏好內容',category:'偏好',readers:['agy']},'甲')
 const change=op=>notes.change({...notes.list()[0],op})
 change('lock')
 assert.throws(()=>change('save'));assert.throws(()=>change('archive'))
 change('lock');change('archive')
 assert.equal(selectNotes(notes.list(),'boss','','甲'),'')
 change('archive')
 assert.match(selectNotes(notes.list(),'agy','','乙'),/偏好內容/)
})

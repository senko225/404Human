import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {library} from '../library.mjs'
import {captureStore} from '../capture.mjs'
import {createSearch} from '../search.mjs'
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const notes=library(db),capture=captureStore(db,notes)
 const save=(body,readers=[])=>notes.change({op:'save',body,readers,category:'專案'},'甲')
 const update=(id,op,extra={})=>notes.change({...notes.list().find(n=>n.id===id),op,...extra})
 const ingest=body=>capture.ingest({on:true,id:'a',history:[{who:'user',mode:'live',text:body,time:1}]},0,'甲',[{body,category:'專案'}])
 return {db,notes,capture,save,update,ingest}
}
test('舊版本不可覆蓋新資料，還原不會擴大讀取權',t=>{
 const {notes,save,update}=setup(t)
 const id=save('舊版',['codex','agy'])
 const stale=notes.list()[0]
 update(id,'save',{body:'新版',readers:['agy','claude']})
 assert.throws(()=>notes.change({...stale,op:'restore',from:1}))
 update(id,'restore',{from:1})
 const versions=notes.versions(id)
 assert.deepEqual(versions.map(n=>n.body),['舊版','新版','舊版'])
 assert.deepEqual(versions[0].readers,['agy'])
 update(id,'lock')
 assert.throws(()=>update(id,'restore',{from:2}))
 assert.equal(notes.versions(id).length,4)
})
test('相同內容阻擋並保留原始資料，既有重複項仍可封存',t=>{
 const {notes,save,update}=setup(t)
 const id=save('SQLITE 測試。')
 assert.throws(()=>save('ＳＱＬＩＴＥ  測試'))
 const other=save('另一筆')
 assert.throws(()=>update(other,'save',{body:'sqlite 測試'}))
 assert.equal(notes.versions(other).length,1)
 update(id,'archive')
 save('sqlite 測試')
 assert.throws(()=>update(id,'archive'))
})
test('取代為單一交易，失敗不會錯誤封存，成功不繼承共享',t=>{
 const {notes,save,capture,ingest,update}=setup(t)
 const id=save('目前專案使用 SQLite。',['agy'])
 ingest('目前專案使用 PostgreSQL。')
 const x=capture.pending()[0]
 const replace=()=>capture.review(x.id,'replace',{id,version:1})
 const duplicate=save(x.body)
 assert.throws(replace)
 assert.equal(notes.versions(id).length,1)
 assert.equal(capture.pending().length,1)
 update(duplicate,'archive')
 replace()
 assert.equal(notes.versions(id)[0].archived,1)
 assert.deepEqual(notes.list().find(n=>!n.archived).readers,[])
 assert.equal(capture.pending().length,0)
})
test('必須確認封存後刪除，移除版本、提取紀錄與索引',t=>{
 const {notes,db,ingest,update}=setup(t)
 const index=createSearch()
 t.after(()=>index.close())
 ingest('專案使用本機快取。')
 const {id}=notes.list()[0]
 index.sync({projects:[]},notes.list())
 assert.equal(index.search('快取').length,1)
 const confirm='永久刪除'
 assert.throws(()=>update(id,'delete',{confirm}))
 update(id,'archive')
 assert.throws(()=>update(id,'delete',{confirm:'刪除'}))
 update(id,'delete',{confirm})
 assert.throws(()=>notes.versions(id))
 for(const table of ['revisions','memories','proposals'])assert.equal(db.prepare('SELECT * FROM '+table).all().length,0)
 index.sync({projects:[]},notes.list())
 assert.deepEqual(index.search('快取'),[])
})

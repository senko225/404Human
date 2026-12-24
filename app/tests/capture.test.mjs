import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import {library} from '../library.mjs'
import {captureStore,parseReply} from '../capture.mjs'
const body='目前專案使用 SQLite。', item={category:'專案',body}
function setup(){
 const db=new DatabaseSync(':memory:'),notes=library(db),capture=captureStore(db,notes)
 const add=(x=item,override={})=>capture.ingest({id:'abc',on:true,history:[{mode:'live',time:12,who:'user',text:x.body,...override}]},0,'甲',[x])
 return {notes,capture,add}
}
test('嚴格分隔公開訊息和候選，拒絕越權欄位、破損標籤',()=>{
 const raw=items=>'<public>完成</public><memory>'+JSON.stringify(items)+'</memory>'
 assert.deepEqual(parseReply(raw([item])),{text:'完成',items:[item]})
 for(const x of [[{...item,readers:['agy']}],[item,item,item,item],[null],{body}]){
  assert.deepEqual(parseReply(raw(x)),{text:'完成',items:[]})
 }
 assert.throws(()=>parseReply('<memory>[]</memory>'))
 assert.deepEqual(parseReply('<public>完成</public><memory>['),{text:'完成',items:[]})
})
test('只接受本輪使用者親自陳述，排除示範、引文、敏感文字',()=>{
 const {notes,capture,add}=setup()
 for(const o of [{mode:'demo'},{who:'claude'},{text:'不是'+body},{text:'成員說：\\n'+body},{text:body+'API_KEY=123abc'}])add(item,o)
 assert.equal(notes.list().length+capture.pending().length,0)
})
test('去重、衝突待審，鎖定和成員權限保持原樣',()=>{
 const {notes,capture,add}=setup()
 add();add()
 assert.equal(notes.list().length,1)
 const first=notes.list()[0]
 assert.deepEqual(first.readers,[])
 notes.change({...first,op:'lock'})
 add({...item,body:'目前專案使用 Postgres。'})
 const proposal=capture.pending()[0]
 assert.equal(proposal.position,0)
 capture.review(proposal.id,'accept')
 assert.throws(()=>capture.review(proposal.id,'accept'))
 assert.equal(notes.list().length,2)
 assert.equal(notes.list().find(n=>n.id===first.id).locked,1)
})
test('偏好及規則需要確認，略過後不重複提示',()=>{
 const {notes,capture,add}=setup()
 const pref={category:'偏好',body:'我偏好繁體中文。'}
 add(pref);add({...item,body:'專案必須使用 TypeScript。'})
 assert.equal(capture.pending().length,2)
 capture.review(capture.pending().find(x=>x.category==='偏好').id,'dismiss')
 add(pref)
 assert.equal(capture.pending().length,1)
 assert.equal(notes.list().length,0)
})

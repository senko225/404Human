import test from 'node:test'
import assert from 'node:assert/strict'
import {createSearch,recent,BUDGET} from '../search.mjs'
const msg=(text,time=1,mode='live',who='user')=>({text,time,mode,who})
const doc=(body,id='1',extra={})=>({id,body,category:'專案',updated:5,readers:[],source:'測試',version:1,...extra})
function fixture(t,history=[]){
 const idx=createSearch()
 t.after(()=>idx.close())
 const room={id:'r',name:'聊天室',history}
 const sync=notes=>idx.sync({projects:[{name:'Blender',rooms:[room]}]},notes)
 return {idx,room,sync}
}
test('中文混合查詢、字詞排序、跳過示範與系統、截取長文命中處',t=>{
 const {idx,sync,room}=fixture(t,[msg('渲染設定'),msg('渲染快取',3,'demo'),msg('渲染快取',5,'live','system'),msg('渲染'+'前文'.repeat(1600)+'渲染快取使用SQLite資料庫')])
 sync([])
 assert.match(idx.search('渲染快取')[0].excerpt,/渲染快取/)
 assert.equal(idx.search('渲染').length,2)
 assert.equal(idx.search('sqlite').length,1)
 assert.equal(idx.search('快').length,1)
 assert.deepEqual(idx.search('"*)'),[])
 room.history.push(msg('新資料'))
 sync([])
 assert.equal(idx.search('新資料')[0].excerpt,'新資料')
 assert.equal(idx.search('新資料').filter(x=>x.excerpt==='新資料').length,1)
})
test('主管和成員讀取分離，更新權限、封存及撤回後立刻生效',t=>{
 const {idx,sync}=fixture(t,[msg('資料庫設計')])
 const ask=role=>idx.context('資料庫',role,'else',new Set())
 sync([doc('資料庫權限')])
 assert.equal(ask('boss').refs.length,2)
 assert.equal(ask('codex').refs.length,0)
 sync([doc('資料庫權限','1',{version:2,readers:['codex']})])
 assert.equal(ask('codex').refs[0].version,2)
 sync([doc('資料庫權限','1',{version:3})])
 assert.equal(ask('codex').text,'')
 sync([doc('資料庫權限','1',{archived:1,version:4})])
 assert.equal(ask('boss').refs.length,1)
})
test('本輪每位成員的回答都會交給主管，不因先完成而被切掉',()=>{
 const ids=['a','b','c','d','e'],labels={user:'使用者',...Object.fromEntries(ids.map(x=>[x,x]))}
 const room=size=>({history:[{who:'user',mode:'live',text:'舊問題'},{who:'a',mode:'live',text:'舊回答'},{who:'user',mode:'live',text:'問題'},...ids.map((who,i)=>({who,mode:'live',text:'<'+i+'x'.repeat(i===4?40:size)+i+'>'})),{who:'system',mode:'live',text:'訊息'}]})
 const full=recent(room(2300),labels,3);for(const i of [0,1,2,3,4])assert.ok(full.text.includes('<'+i)&&full.text.includes(i+'>'));for(const i of [3,4,5,6,7])assert.ok(full.skip.has(i))
 // Too long for everyone: the long ones lose the same amount, the short one nothing, and the order stays.
 const cut=recent(room(9000),labels,3).text,parts=cut.split('\n');assert.ok(cut.length<=13010);assert.equal(parts.length,5);assert.ok(parts[4].endsWith('4>'));const sizes=parts.slice(0,4).map(x=>x.length);assert.ok(Math.max(...sizes)-Math.min(...sizes)<=1);for(const i of [0,1,2,3])assert.ok(parts[i].startsWith(ids[i]+'：<'+i)&&parts[i].includes(' […] ')&&parts[i].endsWith(i+'>'))
 const small=recent(room(2300),labels,3,9500).text;assert.ok(small.length<=9510);for(const i of [0,1,2,3,4])assert.ok(small.includes('<'+i))
 assert.match(recent(room(50),labels,3).text,/舊問題[^]*舊回答[^]*問題[^]*<0/)
})
test('近期對話不重複載入，召回有總上限且保留鎖定項目',t=>{
 const {idx,sync,room}=fixture(t,Array.from({length:400},(_,i)=>msg('調整燈光'+i,i)))
 const {skip,text}=recent(room,{user:'使用者'})
 assert.equal(skip.size,30)
 assert.ok(text.length<=9500)
 sync([])
 const history=idx.context('燈光','boss','r',skip)
 assert.equal(history.refs.length,3)
 assert.ok(history.refs.every(x=>x.pos<370))
 sync([doc('務必保留','pin',{locked:1}),...Array.from({length:80},(_,i)=>doc('燈光'.repeat(298)+i,String(i)))])
 const result=idx.context('燈光','boss','r',skip)
 assert.ok(result.text.length<=BUDGET)
 assert.equal(result.refs[0].id,'pin')
 assert.equal(result.text.split('\n').length,result.refs.length)
})


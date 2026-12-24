import test from 'node:test'
import assert from 'node:assert/strict'
import {forkRoom} from '../branch.mjs'
import {createSearch} from '../search.mjs'
const source={id:'a',name:'來源',on:false,players:['codex'],memory:{codex:'秘密'},jobs:[{}],rounds:[{}],history:[
 {who:'user',text:'public',time:1,mode:'live',attachments:[{}]},
 {who:'codex',text:'reply',time:2,mode:'live',replyTo:{position:0,time:1},refs:[{}],step:'private'},
 {who:'user',text:'futuremessage',time:3,mode:'live'}
]}
const point={room:'a',position:1,time:2}
test('分支截斷歷史並隔離工作、記憶、附件與引用物件',()=>{
 const child=forkRoom(source,{id:'b'},point)
 assert.equal(child.history.length,2)
 assert.deepEqual(child.history[1].replyTo,{position:0,time:1})
 assert.doesNotMatch(JSON.stringify(child),/refs|step|memory|attachments|jobs|rounds|futuremessage/)
 child.history[1].replyTo.time=7
 child.players.push('agy')
 assert.equal(source.history[1].replyTo.time,1)
 assert.deepEqual(source.players,['codex'])
 assert.equal(child.on,false)
})
test('分支拒絕缺漏、過期與跨房間起點',()=>{
 for(const bad of [undefined,{...point,room:'b'},{...point,time:1},{...point,position:8}])assert.throws(()=>forkRoom(source,{},bad))
})
test('分支主管的自動歷史檢索不帶入原對話後續內容',t=>{
 const idx=createSearch()
 t.after(()=>idx.close())
 const child=forkRoom(source,{id:'b',name:'分支'},point)
 idx.sync({projects:[{name:'測試',rooms:[source,child]}]},[])
 assert.match(idx.context('futuremessage','boss','b',new Set()).text,/futuremessage/)
 assert.doesNotMatch(idx.context('futuremessage','boss','b',new Set(),true).text,/futuremessage/)
 assert.match(idx.context('public','boss','b',new Set(),true).text,/public/)
})

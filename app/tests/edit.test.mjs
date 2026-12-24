import test from 'node:test'
import assert from 'node:assert/strict'
import {reviseRoom} from '../branch.mjs'
const source={id:'s',name:'測試',on:true,players:['codex'],models:{codex:{model:'test'}},history:[
 {who:'user',time:1,text:'first',mode:'live'},
 {who:'codex',time:2,text:'response',mode:'live'},
 {who:'user',time:3,text:'again',mode:'live',replyTo:{position:1,time:2},attachments:[{name:'x'}]}
]}
const point=position=>({position,time:position+1,room:'s'})
test('首則重試保留模型設定與原文，分支從空白開始',()=>{
 const child={}
 reviseRoom(source,child,point(0),[{name:'測試 · 重試 1'}],[])
 assert.equal(child.name,'測試 · 重試 2')
 assert.deepEqual(child.history,[])
 assert.deepEqual(source.models,child.models)
 assert.notEqual(source.models,child.models)
 assert.equal(source.history.length,3)
})
test('重試驗證作者與附件，保留引用並排除原訊息',()=>{
 assert.throws(()=>reviseRoom(source,{},point(1),[],[]))
 assert.throws(()=>reviseRoom(source,{},point(2),[],[]),/附件/)
 const child={}
 assert.deepEqual(reviseRoom(source,child,point(2),[],[{}]),{position:1,time:2})
 assert.equal(child.history.length,2)
 assert.equal(child.branch.position,2)
})
test('複製的歷史仍須重選附件，不保留原始檔名',()=>{
 const source2={...source,history:[{...source.history[0],needsFiles:true}]}
 assert.throws(()=>reviseRoom(source2,{},point(0),[],[]),/附件/)
})

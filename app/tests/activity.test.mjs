import test from 'node:test'
import assert from 'node:assert/strict'
import {attachTask,publicActivity,startRound} from '../rounds.mjs'
const room=()=>({id:'room',players:['codex','agy'],history:[{text:'任務'}],rounds:[]})
test('獨立工作控制器與預覽只存在於本輪，停止整輪會取消剩餘任務',()=>{
 const r=room(),a=startRound(r,{boss:'claude'},'live',true)
 const x=attachTask(a,{id:'1',role:'codex'}),y=attachTask(a,{id:'2',role:'agy'})
 x.preview='第一則'
 y.preview='第二則'
 assert.equal(a.round.concurrency,2)
 assert.deepEqual(publicActivity(a).tasks,[{id:'1',role:'codex',preview:'第一則'},{id:'2',role:'agy',preview:'第二則'}])
 assert.doesNotMatch(JSON.stringify(r),/第一則|第二則|ctrl|preview/)
 x.ctrl.abort()
 assert.ok(x.signal.aborted&&!y.signal.aborted&&!a.ctrl.signal.aborted)
 a.tasks.delete('1')
 assert.equal(publicActivity(a).preview,'第二則')
 a.ctrl.abort()
 assert.ok(y.signal.aborted)
})
test('未明確要求並行時維持依序執行',()=>{
 for(const value of [undefined,'true',1,false])assert.equal(startRound(room(),{},'demo',value).round.concurrency,1)
})

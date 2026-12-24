import test from 'node:test'
import assert from 'node:assert/strict'
import {startRound,attachTask,cancelTask,publicActivity,initialize,recover,priorResult,finish,retryTask} from '../rounds.mjs'
const manager={boss:'codex'}
function fixture(){
 const r={id:'room',on:false,players:['codex','claude'],history:[{who:'user',text:'任務'}],rounds:[]}
 const a=startRound(r,manager,'live',true)
 const step={id:'first',role:'codex',kind:'codex',task:'工作',status:'工作中'}
 r.jobs.push(step)
 const task=attachTask(a,step)
 return {a,r,step,task,request:{roundId:a.round.id,stepId:step.id,confirm:true}}
}
test('個別取消只影響指定任務，重啟後不重新送出',()=>{
 const {a,r,step,task}=fixture()
 const sibling=attachTask(a,{id:'second',role:'claude'})
 task.preview='尚未完成'
 assert.throws(()=>cancelTask(a,'old',step.id))
 cancelTask(a,a.round.id,step.id)
 assert.ok(task.signal.aborted&&!sibling.signal.aborted&&!a.ctrl.signal.aborted)
 assert.equal(publicActivity(a).role,'claude')
 assert.doesNotMatch(JSON.stringify(publicActivity(a)),/尚未完成/)
 assert.throws(()=>cancelTask(a,a.round.id,step.id))
 initialize(r)
 const resumed=recover(r,manager,a.round.id,'continue')
 assert.equal(priorResult(resumed,'codex','codex'),'')
 assert.equal(step.status,'已取消')
})
test('重試需確認，拒絕過期、成功、附件、設定變動與額度不足',()=>{
 const {a,r,step,request}=fixture()
 step.status='失敗'
 finish(a)
 for(const patch of [{confirm:false},{roundId:'old'},{stepId:'other'}])assert.throws(()=>retryTask(r,manager,{...request,...patch}))
 assert.throws(()=>retryTask(r,{boss:'agy'},request))
 r.history[0].attachments=[{}]
 assert.throws(()=>retryTask(r,manager,request))
 delete r.history[0].attachments
 step.status='已完成'
 assert.throws(()=>retryTask(r,manager,request))
 step.status='失敗'
 r.jobs.push(...Array(5).fill({status:'已完成'}))
 assert.throws(()=>retryTask(r,manager,request),/上限/)
 assert.equal(a.round.status,'未完整')
})
test('重試中斷不能自動派工或重複提交，略過後保留失敗紀錄',()=>{
 const {a,r,step,request}=fixture()
 step.status='失敗'
 finish(a)
 const next=retryTask(r,manager,request)
 assert.equal(next.cursor,1)
 assert.equal(next.retry.id,step.id)
 assert.throws(()=>retryTask(r,manager,request))
 r.jobs.push({...step,id:'retry',retryOf:step.id,status:'工作中'})
 initialize(r)
 assert.throws(()=>recover(r,manager,a.round.id,'continue'))
 assert.equal(recover(r,manager,a.round.id,'skip'),null)
 assert.equal(a.round.status,'未完整')
 assert.equal(r.jobs[1].status,'已略過')
 assert.throws(()=>retryTask(r,manager,request),/已經重試/)
})

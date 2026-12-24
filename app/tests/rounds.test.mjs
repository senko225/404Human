import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {initialize,startRound,recover,priorResult,finish,verify} from '../rounds.mjs'
import {library} from '../library.mjs'
const manager={boss:'claude'}
function setup(mode='live'){
 const r={jobs:[],on:true,players:['codex'],history:[{who:'user',text:'測試',mode}]}
 initialize(r)
 const a=startRound(r,manager,mode)
 r.jobs.push({id:'test',kind:'boss',role:'boss',status:'已完成',reply:1})
 r.history.push({who:'boss',mode,step:'test',text:'@Codex'})
 return a
}
test('重啟後不會重新發送成功或結果未知的步驟',()=>{
 const a=setup()
 a.r.jobs.push({kind:'codex',role:'codex',status:'工作中'})
 const r=structuredClone(JSON.parse(JSON.stringify(a.r)))
 initialize(r)
 assert.throws(()=>startRound(r,manager,'live'))
 assert.throws(()=>recover(r,manager,a.round.id,'continue'))
 assert.throws(()=>recover(r,{boss:'agy'},a.round.id,'skip'))
 const b=recover(r,manager,a.round.id,'skip')
 assert.equal(priorResult(b,'boss','boss'),'@Codex')
 assert.equal(priorResult(b,'codex','codex'),'')
 assert.equal(priorResult(b,'boss','end'),null)
 finish(b)
 assert.equal(b.round.status,'未完整')
 assert.throws(()=>recover(r,manager,b.round.id,'continue'))
})
test('恢復只接續尚未執行的步驟，拒絕錯置回覆',()=>{
 const a=setup()
 initialize(a.r)
 const b=recover(a.r,manager,a.round.id,'continue')
 assert.equal(priorResult(b,'boss','boss'),'@Codex')
 assert.equal(priorResult(b,'codex','codex'),null)
 initialize(a.r)
 a.r.history[1].step='wrong'
 assert.throws(()=>priorResult(recover(a.r,manager,a.round.id,'continue'),'boss','boss'))
})
test('必須明確驗收，失敗與示範不得累積成功經驗，寫入具原子性',()=>{
 const db=new DatabaseSync(':memory:'),notes=library(db)
 const submit=(a,opts={},persist=()=>{})=>verify(a.r,{id:a.round.id,lesson:'已驗證的方法',evidence:'已經比對結果',result:'pass',checked:true,...opts},db,notes,'測試',persist)
 const demo=setup('demo');finish(demo);assert.throws(()=>submit(demo))
 const fail=setup();finish(fail);submit(fail,{result:'fail'});assert.equal(fail.round.status,'未通過')
 const a=setup();finish(a)
 assert.throws(()=>submit(a,{checked:false}))
 assert.throws(()=>submit(a,{},()=>{throw Error('storage')}))
 assert.equal(a.round.status,'待驗收')
 assert.equal(notes.list().length,0)
 submit(a)
 assert.equal(notes.list()[0].category,'經驗')
 assert.deepEqual(notes.list()[0].readers,[])
 assert.throws(()=>submit(a))
 assert.equal(notes.list().length,1)
 db.close()
})

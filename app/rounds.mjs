import {roundLimit} from './members.mjs'
import {randomUUID} from 'node:crypto'
function ensure(ok,msg){if(!ok)throw Error(msg)}
const legacySettings=(r,m)=>[r.on,r.players,m.boss,m.model||'',...(m.profile||Object.keys(r.models||{}).length?[m.profile||null,['codex','claude','agy'].map(x=>r.models?.[x]||null)]:[])]
function settings(r,m){
 const parts=legacySettings(r,m)
 // Keep v1.5 recovery signatures byte-for-byte for unchanged built-in teams.
 const custom=r.members?.filter(member=>r.players.includes(member.id)&&member.id.startsWith('member_'))
 if(custom?.length)parts.push(custom.map(({id,provider,name,duty})=>[id,provider,name,duty,r.models?.[id]||null]))
 return JSON.stringify(parts)
}
export function initialize(r){
 r.rounds??=[]
 const last=r.rounds.at(-1)
 if(last){
  r.jobs=last.steps
  if(last.status==='進行中')last.status='等待恢復'
 }
 for(const j of r.jobs)if(['工作中','等待中'].includes(j.status))j.status='已中斷'
}
export function startRound(r,m,mode,parallel=false,collabPlan=null){
 ensure(r.rounds.at(-1)?.status!=='等待恢復','請先在任務看板處理中斷的工作。')
 const concurrency=collabPlan?([2,3].includes(collabPlan.concurrency)?collabPlan.concurrency:1):(parallel===true?2:1)
 const round={id:randomUUID(),mode,concurrency,settings:settings(r,m),started:Date.now(),position:r.history.length-1,status:'進行中',steps:[]}
 if(collabPlan){
  round.collab=collabPlan.requested
  round.resolvedCollab=collabPlan.resolved
  if(collabPlan.web)round.web=true
  if(collabPlan.probe)round.probe=true
  if(collabPlan.lens)round.lens=true
  if(collabPlan.cast)round.cast=collabPlan.cast
  if(collabPlan.reason)round.collabReason=collabPlan.reason
 }
 r.rounds.push(round)
 r.jobs=round.steps
 return session(r,round)
}
function session(r,round){
 return {r,round,topic:r.history[round.position].text,mode:round.mode,ctrl:new AbortController(),tasks:new Map(),paused:false,cursor:0}
}
export function recover(r,m,id,decision){
 const round=r.rounds.at(-1)
 ensure(round&&round.id===id&&round.status==='等待恢復','找不到可恢復的工作。')
 ensure(['continue','skip','end'].includes(decision),'請指定恢復方式。')
 if(decision==='end'){round.status='已停止';return null}
 ensure(!r.history[round.position]?.attachments?.length,'附件僅用於當輪，請結束後重新附加。')
 ensure(settings(r,m)===round.settings,'請先還原原本的主管、模型與成員設定，或結束這一輪。')
 const unknown=round.steps.filter(j=>j.status==='已中斷')
 ensure(!unknown.length||decision==='skip','有結果未知的步驟，請明確選擇略過或結束。')
 for(const j of unknown)j.status='已略過'
 // A manual retry is a single isolated attempt, never a request to replay dispatch.
 if(round.steps.at(-1)?.retryOf){
  round.status='未完整'
  round.ended=Date.now()
  return null
 }
 round.status='進行中'
 return session(r,round)
}
export function priorResult(a,role,kind){
 const step=a.round.steps[a.cursor++]
 if(!step)return null
 ensure(step.role===role&&step.kind===kind,'歷史步驟不符，停止恢復。')
 if(['已略過','失敗','已取消'].includes(step.status))return ''
 const m=a.r.history[step.reply]
 ensure(step.status==='已完成'&&m?.who===role&&m.mode===a.mode&&m.step===step.id,'找不到已確認的回覆，停止恢復。')
 return m.text
}
// An automatic second try that worked replaces the hidden first one.
const replaced=(steps,j)=>steps.some(x=>x.auto&&x.retryOf===j.id&&x.status==='已完成')
export function finish(a,failed=false){
 a.round.status=failed||!a.round.steps.length||a.round.steps.some(j=>j.status!=='已完成'&&!replaced(a.round.steps,j))?'未完整':a.mode==='demo'?'示範結束':'待驗收'
 a.round.ended=Date.now()
}
export function verify(r,b,db,notes,source,persist){
 const round=r.rounds.find(x=>x.id===b.id)
 ensure(round?.mode==='live'&&round.status==='待驗收'&&round.steps.length&&round.steps.every(j=>replaced(round.steps,j)||j.status==='已完成'&&r.history[j.reply]?.step===j.id),'只有完整回覆的真實討論可以驗收。')
 ensure(['pass','fail'].includes(b.result),'請選擇驗收結果。')
 const passed=b.result==='pass'
 ensure(typeof b.evidence==='string'&&b.evidence.trim().length>=4&&b.evidence.length<=400,'請填寫 4 到 400 字的驗收依據。')
 if(passed)ensure(b.checked===true&&typeof b.lesson==='string'&&b.lesson.trim().length>=4&&b.lesson.length<=600,'請確認已親自驗證並填寫經驗。')
 const previous=round.status
 db.exec('BEGIN IMMEDIATE')
 try{
  const noteId=passed?notes.change({op:'save',category:'經驗',body:b.lesson,readers:[]},source):null
  round.verdict={evidence:b.evidence.trim(),noteId,time:Date.now()}
  round.status=passed?'已驗收':'未通過'
  persist()
  db.exec('COMMIT')
 }catch(e){
  db.exec('ROLLBACK')
  round.status=previous;delete round.verdict
  throw e
 }
}

// Controllers and partial text belong only to the running session, never to SQLite.
export function attachTask(a,step){
 const ctrl=new AbortController()
 const task={id:step.id,role:step.role,ctrl,signal:AbortSignal.any([a.ctrl.signal,ctrl.signal])}
 a.tasks.set(step.id,task)
 return task
}
export function publicActivity(a){
 if(!a)return null
 const tasks=Array.from(a.tasks.values(),({id,role,preview})=>({id,role,preview}))
 return {room:a.r.id,roundId:a.round.id,role:tasks[0]?.role??null,preview:tasks[0]?.preview,tasks,mode:a.mode,paused:a.paused,waiting:a.waiting||[],...(a.round.collab?{collab:a.round.collab,resolvedCollab:a.round.resolvedCollab,collabReason:a.round.collabReason||'',...(a.round.web?{web:true}:{}),...(a.round.probe?{probe:true}:{}),...(a.round.lens?{lens:true}:{})}:{})}
}

export function cancelTask(a,roundId,stepId){
 ensure(a&&a.round.id===roundId&&!a.ctrl.signal.aborted,'此輪已結束或已切換。')
 const live=a.tasks.get(stepId)
 const step=a.round.steps.find(item=>item.id===stepId)
 ensure(live&&step?.status==='工作中'&&!live.signal.aborted,'此任務已結束或取消。')
 step.status='已取消'
 step.ended=Date.now()
 a.tasks.delete(stepId)
 live.ctrl.abort()
}

// Keep previous attempts in the ledger so retries never erase cost or change an old verdict.
export function retryTask(r,manager,{roundId,stepId,confirm}){
 const round=r.rounds.at(-1)
 ensure(confirm===true,'請先確認重試這項任務。')
 ensure(round&&round.id===roundId&&round.status==='未完整','僅能重試最近未完整的一輪。')
 ensure(round.steps.length<roundLimit,'本輪已達呼叫上限。')
 ensure(!r.history[round.position]?.attachments?.length,'原附件已釋放，請重新附加後發起新一輪。')
 ensure(settings(r,manager)===round.settings,'團隊或模型設定已變更，請重新發起討論。')
 const step=round.steps.find(item=>item.id===stepId)
 ensure(step&&['失敗','已取消'].includes(step.status),'只能重試失敗或已取消的任務。')
 ensure(!round.steps.some(item=>item.retryOf===stepId),'此任務已經重試，請查看最新結果。')
 const a=session(r,round)
 a.cursor=round.steps.length
 a.retry=step
 round.status='進行中'
 delete round.ended
 return a
}

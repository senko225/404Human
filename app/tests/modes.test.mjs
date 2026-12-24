import test from 'node:test'
import assert from 'node:assert/strict'
import {collabIds,resolveCollab,modePolicy,memberCap} from '../modes.mjs'
import {dispatchMembers} from '../dispatch.mjs'
import {startRound,initialize,recover,publicActivity} from '../rounds.mjs'

test('接受六種協作模式並拒絕無效模式',()=>{
 for(const id of collabIds){
  const plan=resolveCollab({collab:id,topic:'一般任務',players:['codex','claude']})
  assert.equal(plan.requested,id)
  assert.ok(['compare','free','quick','research','creative'].includes(plan.resolved))
 }
 assert.equal(resolveCollab({topic:'未指定'}).requested,'free')
 assert.throws(()=>resolveCollab({collab:'debate'}),/無效/)
})

test('自動模式依關鍵字、長度與附件決定模式、依據與併發數',()=>{
 const players=['codex','claude','agy']
 const creative=resolveCollab({collab:'auto',topic:'請幫這個新功能腦力激盪幾個創意命名',players})
 assert.equal(creative.resolved,'creative')
 assert.equal(creative.concurrency,2)
 assert.ok(creative.reason)

 const research=resolveCollab({collab:'auto',topic:'請比較兩種快取架構的利弊與風險',players})
 assert.equal(research.resolved,'research')
 assert.equal(research.concurrency,2)
 assert.ok(research.reason)

 const byAttachment=resolveCollab({collab:'auto',topic:'看看這個',players,hasAttachments:true})
 assert.equal(byAttachment.resolved,'research')
 assert.match(byAttachment.reason,/附件/)

 const byLength=resolveCollab({collab:'auto',topic:'請說明'.repeat(60),players})
 assert.equal(byLength.resolved,'research')
 assert.match(byLength.reason,/較長/)

 const quick=resolveCollab({collab:'auto',topic:'簡短說明什麼是快取？',players})
 assert.equal(quick.resolved,'quick')
 assert.equal(quick.concurrency,1)
 assert.ok(quick.reason)

 const free=resolveCollab({collab:'auto',topic:'大家一起討論這週的介面調整規劃並分配工作吧',players})
 assert.equal(free.resolved,'free')
 assert.equal(free.concurrency,1)
 assert.ok(free.reason)

 const manualSeq=resolveCollab({collab:'auto',topic:'請比較兩種方案的優缺點',parallel:false,players})
 assert.equal(manualSeq.resolved,'research')
 assert.equal(manualSeq.concurrency,1)
})

test('快速回答強制單路單成員且不觸發動態派工或追問',async()=>{
 const plan=resolveCollab({collab:'quick',topic:'快速解釋',parallel:true,players:['codex','claude']})
 assert.equal(plan.concurrency,1)
 assert.equal(plan.policy.maxMembers,1)
 assert.equal(plan.policy.allowFollow,false)

 const called=[]
 const result=await dispatchMembers({
  players:['codex','claude','agy'],chosen:['codex'],managed:false,
  concurrency:plan.concurrency,maxMembers:plan.policy.maxMembers,allowFollow:plan.policy.allowFollow,
  signal:new AbortController().signal,
  targets:text=>text.includes('@claude')?['claude']:[],
  run:async id=>{called.push(id);return '@claude @codex'}
 })
 assert.deepEqual(called,['codex'])
 assert.deepEqual(result.order,['codex'])
 assert.equal(result.follow,null)
})

test('快速回答保留人數上限，明確點名多位時以點名人數為限',()=>{
 const quick=modePolicy('quick')
 assert.equal(memberCap(quick),1)
 assert.equal(memberCap(quick,1),1)
 assert.equal(memberCap(quick,2),2)
 assert.equal(memberCap(modePolicy('free'),2),null)
})

test('中斷恢復與活動快照保留協作模式與併發設定',()=>{
 const r={id:'room',on:false,players:['codex','claude'],history:[{who:'user',text:'比較風險'}],rounds:[]}
 const plan=resolveCollab({collab:'auto',topic:'比較兩種方案風險',players:r.players})
 const a=startRound(r,{boss:'codex'},'live',false,plan)
 assert.equal(a.round.collab,'auto')
 assert.equal(a.round.resolvedCollab,'research')
 assert.equal(a.round.concurrency,2)
 assert.equal(publicActivity(a).resolvedCollab,'research')
 assert.ok(publicActivity(a).collabReason)

 initialize(r)
 assert.equal(r.rounds[0].status,'等待恢復')
 const resumed=recover(r,{boss:'codex'},a.round.id,'continue')
 assert.equal(resumed.round.collab,'auto')
 assert.equal(resumed.round.resolvedCollab,'research')
 assert.equal(resumed.round.collabReason,plan.reason)
 assert.equal(resumed.round.concurrency,2)
 assert.match(modePolicy(resumed.round.resolvedCollab).promptRule,/研究/)
})

test('對照模式三路同時且各自獨立，只剩一位時改為直接回答',()=>{
 const players=['codex','claude','agy'],ask=x=>resolveCollab({collab:'compare',topic:'題目',players,...x})
 assert.equal(ask().concurrency,3)
 assert.equal(ask({parallel:false}).concurrency,3)
 assert.ok(ask().policy.independent&&!ask().policy.allowFollow)
 assert.equal(ask({mentioned:['codex']}).resolved,'free')
 assert.equal(ask({mentioned:['codex','agy']}).resolved,'compare')
 assert.equal(ask({players:['codex']}).resolved,'free')
})

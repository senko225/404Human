import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {library,selectNotes} from '../library.mjs'
import {createMember,initializeMembers,selectTeam,checkProvider} from '../members.mjs'
import {delegation,splitPlan,profile,choose} from '../models.mjs'
function team(){
 const r={players:[],memory:{},models:{}}
 initializeMembers(r)
 for(const name of ['校對','撰寫','研究','設計'])r.players.push(createMember(r,{provider:'codex',name}))
 return r
}
test('六次呼叫保留主管開場與總結，拒絕重複及外部成員',()=>{
 const r=team()
 assert.deepEqual(selectTeam(r,r.players,true),r.players)
 assert.throws(()=>selectTeam(r,[...r.players,'agy'],true))
 assert.equal(selectTeam(r,[...r.players,'codex','agy'],false).length,6)
 assert.throws(()=>selectTeam(r,r.members.map(m=>m.id),false))
 for(const ids of [[],['boss'],['foreign'],['agy','agy']])assert.throws(()=>selectTeam(r,ids,true))
})
test('自訂角色依實際 CLI 驗證，投入分配只接受本輪身分及個人上限',()=>{
 const r=team(),[a,b]=r.players
 const rows=[{model:'test',levels:['low','high','max']}]
 checkProvider(r,{}, {role:a,provider:'codex'})
 assert.throws(()=>checkProvider(r,{}, {role:a,provider:'claude'}))
 assert.throws(()=>checkProvider(r,{}, {role:'foreign',provider:'codex'}))
 r.models[a]=profile(rows,{model:'test',effort:'low',cap:'high'})
 r.models[b]=profile(rows,{model:'test',effort:'low',cap:'max'})
 assert.ok(delegation(r).includes('校對'))
 const raw='<public>分工</public><memory>[]</memory><effort>'+JSON.stringify({[a]:'max',[b]:'high',codex:'high',boss:'max'})+'</effort>'
 const {choices}=splitPlan(raw,r.players)
 assert.deepEqual(choices,{[a]:'max',[b]:'high'})
 assert.equal(choose(rows,r.models[a],choices[a]).effort,'low')
 assert.equal(choose(rows,r.models[b],choices[b]).effort,'high')
})
test('同 CLI 成員不能繼承彼此的記憶權限，撤回立即生效',()=>{
 const db=new DatabaseSync(':memory:')
 try{
  const r=team(),[a,b]=r.players,lib=library(db)
  const save={op:'save',category:'核心',body:'校對專用',readers:[a]}
  assert.throws(()=>lib.change(save,'其他對話'))
  lib.change(save,'測試',r.players)
  const read=id=>selectNotes(lib.list(),id,'校對')
  assert.match(read(a),/校對專用/)
  assert.equal(read(b),'')
  assert.equal(read('codex'),'')
  lib.change({...lib.list()[0],op:'save',readers:[]},'測試',r.players)
  assert.equal(read(a),'')
 }finally{db.close()}
})

import {demoReply,reviewRecipients,mentions} from '../members.mjs'
test('自訂團隊示範只點名參與者，關閉主管也有獨立樣本',()=>{
 const r=team()
 assert.deepEqual(mentions(r,demoReply(r,'boss',{})),r.players)
 assert.deepEqual(mentions(r,demoReply(r,r.players[1],{})),[r.players[0]])
 for(const id of r.players)assert.ok(demoReply(r,id,{claude:'檢查'}))
})
test('交叉審查依實際 CLI 去重並拒絕舊名單或未啟用成員',()=>{
 const r=team(),[a,b]=r.players
 r.memberRevision=3
 assert.throws(()=>reviewRecipients(r,[a,b],3),/不同/)
 assert.throws(()=>reviewRecipients(r,[a,'claude'],3),/啟用/)
 r.players.push('claude')
 assert.throws(()=>reviewRecipients(r,[a,'claude'],2),/更新/)
 assert.deepEqual(reviewRecipients(r,[a,'claude'],3),['codex','claude'])
})

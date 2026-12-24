import test from 'node:test'
import assert from 'node:assert/strict'
import {migrate} from '../memory.mjs'
import {initializeMembers,identity,createMember,mentions} from '../members.mjs'
import {initialize,startRound,recover} from '../rounds.mjs'
import {forkRoom} from '../branch.mjs'

function old(){
 return {id:'room',name:'舊對話',on:true,players:['codex'],jobs:[],history:[{time:1,who:'user',text:'test',mode:'live'}],memory:{codex:'A'},models:{codex:{model:'same'}}}
}
const manager={boss:'codex',note:'主管秘密',model:'same'}
test('v1.5 既有對話及封存資料重啟後識別碼固定，保留中斷任務',()=>{
 const r=old()
 initialize(r)
 const a=startRound(r,manager,'live')
 const data={manager,projects:[{rooms:[r]}],archivedProjects:[{rooms:[old()]}]}
 migrate(data)
 const copy=JSON.parse(JSON.stringify(data))
 migrate(copy)
 assert.deepEqual(copy,data)
 const x=copy.projects[0].rooms[0]
 assert.deepEqual(x.members.map(m=>m.id),['codex','claude','agy'])
 assert.deepEqual(copy.archivedProjects[0].rooms[0].members,x.members)
 initialize(x)
 assert.equal(recover(x,manager,a.round.id,'continue').topic,'test')
 assert.equal(identity(x,manager,'codex').note,'A')
})
test('同模型的主管和成員依 ID 取用各自設定，名稱變更不移動記憶',()=>{
 const r=old()
 initializeMembers(r)
 const id=createMember(r,{name:'審查員',provider:'codex',duty:'驗證'})
 r.models[id]={model:'same',effort:'low'}
 r.memory[id]='B'
 r.players.push(id)
 r.members.at(-1).name='複核員'
 const x=structuredClone(r)
 assert.deepEqual(['boss','codex',id].map(key=>identity(x,manager,key).note),['主管秘密','A','B'])
 assert.equal(identity(x,manager,id).pref.effort,'low')
 assert.deepEqual(mentions(x,'@複核員 請與 @Codex 和 @複核員 一起驗證'),['codex',id])
 const branch=forkRoom(x,{memory:{}},{room:r.id,time:1,position:0})
 assert.equal(identity(branch,manager,id).note,'')
 assert.notEqual(branch.members,x.members)
 initialize(x)
 const a=startRound(x,manager,'live')
 initialize(x)
 x.models[id].effort='high'
 assert.throws(()=>recover(x,manager,a.round.id,'continue'))
})
test('禁止重複或越權身分，名稱按最長別名解析',()=>{
 const r=old()
 initializeMembers(r)
 for(const name of ['主管','Ｃｏｄｅｘ','AGY','everyone','<img>','cLaUdE'])assert.throws(()=>createMember(r,{name,provider:'codex'}))
 assert.throws(()=>createMember(r,{name:'測試',provider:'boss'}))
 assert.equal(r.members.length,3)
 const id=createMember(r,{name:'Code Review',provider:'claude'})
 createMember(r,{name:'Code',provider:'claude'})
 assert.deepEqual(mentions(r,'@Code Review @AGY @claude @CodexTest'),['claude','agy',id])
 assert.throws(()=>initializeMembers({...r,members:[...r.members,{...r.members[0],id:'../boss'}]}))
})

import {saveMember} from '../members.mjs'
test('編輯自訂成員保留 ID、模型和備註，拒絕越權變更與舊版覆寫',()=>{
 const r=old()
 initializeMembers(r)
 const profile={name:'分析師',provider:'codex',avatar:'agy',color:'#aaeebb',duty:'分析'}
 const {member:{id}}=saveMember(r,{profile,revision:0})
 r.memory[id]='備註'
 r.models[id]={model:'test'}
 const before=structuredClone(r)
 for(const patch of [{revision:0},{id:'codex'},{profile:{...profile,provider:'agy'}},{profile:{...profile,name:'Claude Code'}}]){
  assert.throws(()=>saveMember(r,{id,profile,revision:1,...patch}))
  assert.deepEqual(r,before)
 }
 const saved=saveMember(r,{id,revision:1,profile:{...profile,name:'數據分析'}})
 assert.equal(saved.member.id,id)
 assert.equal(saved.member.name,'數據分析')
 assert.equal(r.memory[id],'備註')
 assert.equal(r.models[id].model,'test')
 assert.deepEqual(r.players,['codex'])
 r.rounds=[{status:'等待恢復'}]
 assert.throws(()=>saveMember(r,{id,profile,revision:2}),/中斷/)
})

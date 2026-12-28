import {dispatchMembers} from './dispatch.mjs'
import {health} from './health.mjs'
import {openSetup} from './setup.mjs'
import {changeIdea} from './ideas.mjs'
import {hiddenStore} from './hidden.mjs'
import {takeQuotes,withoutQuotes} from './quotes.mjs'
import {firstLang,langs,pick as inLang,labelsFor} from './lang.mjs'
import {buildPrompt} from './prompt.mjs'
import {resolveCollab,modePolicy,memberCap,assignLenses,lensTask,lensSummary} from './modes.mjs'
import {createMember,defaultMembers,identity,mentions,selectTeam,roundLimit,checkProvider,saveMember,reviewRecipients,demoReply,namesLead} from './members.mjs'
import {publicAnswer} from './stream.mjs'
import {forkRoom,reviseRoom} from './branch.mjs'
import {validateReply} from './reply.mjs'
import {validateFiles} from './attachments.mjs'
import {catalog,profile,resolveModel,splitPlan} from './models.mjs'
import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import {ask as askCli,ids,names,detect} from './cli.mjs'
import {apiAsk,apiModels,checkBase,checkConnection,isApi,keyStore,newId,usable} from './apis.mjs'
import {execFile} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {attachTask,publicActivity,cancelTask,retryTask,initialize,startRound,recover,priorResult,finish,verify} from './rounds.mjs'
import {createSearch,recent} from './search.mjs'
import {migrate} from './memory.mjs'
import {library} from './library.mjs'
import {captureStore,parseReply} from './capture.mjs'
import {workspace} from './workspace.mjs'
import * as picker from './picker.mjs'
import {devTasks} from './devtasks.mjs'
import {workTasks} from './worktasks.mjs'
import {collaboration} from './collaboration.mjs'
const root=dirnameOf(), port=Number(process.env.HUMAN_PORT||40428),host='127.0.0.1:'+port,url='http://'+host
function dirnameOf(){return fileURLToPath(new URL('.',import.meta.url))}
const data=resolve(process.env.HUMAN_DATA||join(root,'data'))
mkdirSync(data,{recursive:true})
const db=new DatabaseSync(join(data,'human.db'))
const hidden=hiddenStore(data),keys=keyStore(data)
const editFile=workspace(db,picker.pick,[root,data])
let reviewRoom
const review=collaboration(editFile,async(agent,prompt,signal,id)=>{
 const {provider,pref}=identity(reviewRoom,manager,agent)
 const cfg=await modelFor(provider,pref)
 return ask(provider,prompt,join(data,'reviews',id,agent),signal,cfg.model,cfg.effort)
},broadcast)
db.exec('CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, body TEXT)')
const save=db.prepare('INSERT OR REPLACE INTO state VALUES (1,?)')
const room=name=>({id:randomUUID(),name,history:[],jobs:[],rounds:[],memory:{},members:defaultMembers(),players:[...ids],on:true})
const project=(name,lang=state.lang)=>({name,rooms:[inLang(lang,'新對話','New conversation')].map(room)})
const kept=JSON.parse(db.prepare('SELECT body FROM state').get()?.body||'null'),lang=firstLang(!kept)
const state=kept||{lang,projects:[project(inLang(lang,'我的想法','My ideas'),lang)]}
if(!langs.includes(state.lang))state.lang=lang
migrate(state)
const manager=state.manager
// A restored database is not trusted to hold well-formed connections.
state.apis=(Array.isArray(state.apis)?state.apis:[]).filter(c=>{try{checkConnection(c);return isApi(c.id)}catch{return false}})
// A provider is one of the CLIs or an API connection the user added.
const connection=id=>state.apis.find(c=>c.id===id)
const known=id=>ids.includes(id)||isApi(id)&&!!connection(id)&&!connection(id).off
// Which sources may be called at all: 'both', 'cli' or 'api'. ask() below is what enforces it.
if(!['cli','api'].includes(state.use))state.use='both'
const allowed=id=>state.use==='both'||(state.use==='api')===isApi(id)
const ready=id=>allowed(id)&&(isApi(id)?usable(connection(id),keys):!!installed[id])
const able=(r,mode='live')=>mode==='demo'?r.players:r.players.filter(id=>allowed(identity(r,manager,id).provider))
function setUse(use){
 check(['both','cli','api'].includes(use),'無效的使用來源。')
 check(!active&&!review.status(),'請等協作結束後再設定。')
 const fits=id=>use==='both'||(use==='api')===isApi(id),works=id=>isApi(id)?usable(connection(id),keys):!!installed[id]
 const next=[...ids,...state.apis.map(c=>c.id)].filter(id=>fits(id)&&works(id))
 check(use!=='api'||next.length,'還沒有可以使用的 API 連線，請先新增。')
 check(use!=='cli'||next.length,'沒有找到已安裝的 CLI。')
 state.use=use
 // The Lead must come from an allowed source. The previous one returns when it is allowed again.
 const aside=manager.aside
 if(aside&&fits(aside.boss)&&(known(aside.boss))){delete manager.aside;delete manager.profile;Object.assign(manager,aside)}
 else if(!fits(manager.boss)){
  manager.aside??={boss:manager.boss,model:manager.model||'',...(manager.profile?{profile:manager.profile}:{})}
  manager.boss=next[0];manager.model='';delete manager.profile
 }
}
const providerName=id=>names[id]||connection(id)?.name||'API'
const modelFor=async(provider,pref,choice)=>isApi(provider)?{model:pref?.model||connection(provider)?.model||'',effort:''}:resolveModel(provider,pref,choice)
const modelList=async(provider,refresh)=>{
 if(!isApi(provider))return catalog(provider,refresh)
 const c=connection(provider)
 check(usable(c,keys),'這個 API 連線需要重新輸入金鑰。')
 return apiModels(c,await keys.get(c))
}
async function ask(provider,prompt,dir,signal,model,effort,files,preview,web){
 check(allowed(provider),'這位成員的來源已關閉，請在「CLI 與 API」調整。')
 if(!isApi(provider))return askCli(provider,prompt,dir,signal,model,effort,files,preview,web)
 const c=connection(provider)
 check(usable(c,keys),'這個 API 連線需要重新輸入金鑰。')
 return apiAsk({...c},await keys.get(c),prompt,signal,model,files,preview)
}
const notes=library(db)
let index=createSearch()
const capture=captureStore(db,notes)
function entries(){
 const origins=new Map(db.prepare('SELECT noteId,room,position,stamp FROM proposals WHERE noteId IS NOT NULL').all().map(x=>[x.noteId,x]))
 return notes.list().map(n=>({...n,origin:origins.get(n.id)}))
}
const sourceOf=r=>state.projects.find(p=>p.rooms.includes(r)).name+' / '+r.name
const clients=new Set(), installed=detect()
let active=null
// CLIs with an install or sign-in window open.
const setups=new Map()
async function checkInstalled(fresh){
 const found=await health(fresh)
 for(const id of ids)installed[id]=found[id]!=='missing'
 return found
}
function startSetup(id,step){
 check(!setups.has(id),'這個 CLI 的視窗已經開啟，請先完成或關閉它。')
 const closed=openSetup(id,step,state.lang)
 setups.set(id,step);broadcast()
 closed.then(()=>checkInstalled(true)).catch(()=>{}).finally(()=>{setups.delete(id);broadcast()})
}
// After the last window closes the service stops too, unless the user chose to keep it. A reload comes back within the wait.
if(state.onClose!=='stay')state.onClose='stop'
let leaving=null
function windowLeft(){
 clearTimeout(leaving)
 leaving=setTimeout(()=>{
  leaving=null
  if(clients.size||state.onClose==='stay')return
  if(active||review.status()||setups.size||dev.status()||work.status())return windowLeft()
  stop(true);dev.halt();work.halt();broadcast();process.exit()
 },8000)
}
const rooms=()=>state.projects.flatMap(p=>p.rooms)
function who(room,id,provider){
 check(room?.members.some(m=>m.id===id),'找不到這位成員，請重新選擇。')
 const m=identity(room,manager,id)
 check(!provider||m.provider===provider,'這位成員的來源已改變，請建立新的任務。')
 check(ready(m.provider),'這位成員目前無法使用，請在「CLI 與 API」檢查。')
 return {name:labelsOf(room,state.lang)[id],provider:m.provider,cli:!isApi(m.provider),settings:()=>modelFor(m.provider,m.pref)}
}
// Development tasks run beside the chat. Members keep their models but get no private notes or memory.
state.dev=Array.isArray(state.dev)?state.dev:[]
const dev=devTasks({list:state.dev,dir:join(data,'dev'),lang:()=>state.lang,notify:()=>broadcast(),
 log:(room,t)=>say(room,'system','開發任務 · '+t.name+'：'+t.status+(t.error?'，'+t.error:''),'live'),
 who,
 async ask(room,{id,provider},prompt,folder,signal){
  const {pref}=identity(room,manager,id),cfg=await modelFor(provider,pref)
  return ask(provider,prompt,join(folder,'review'),signal,cfg.model,cfg.effort)
 }})
async function devCommand(b){
 const t=b.id===undefined?null:dev.find(b.id),room=rooms().find(x=>x.id===(t?.room||b.room))
 if(b.action==='devPick'){const path=await picker.pickFolder();return path?dev.open(path):{cancelled:true}}
 if(b.action==='devDiff')return {...await dev.diff(b.id),tests:[t.before,...t.tries.map(x=>x.test)].map(x=>x?.out||'')}
 if(b.action==='devApply')return {count:await dev.apply(b)}
 if(b.action==='devStop')dev.stop(b.id)
 else if(b.action==='devUndo')return {count:dev.undo(b.id)}
 else if(b.action==='devRemove')dev.remove(b.id)
 else{
  check(room,'找不到頻道')
  if(b.action==='devStart')return {id:dev.begin(b,room)}
  check(b.action==='devAgain');dev.again(b,room)
 }
 return {}
}
// Work mode also runs beside the chat, with real tools in one folder and without private notes or memory.
state.work=Array.isArray(state.work)?state.work:[]
const work=workTasks({list:state.work,dir:join(data,'work'),own:[root,data],lang:()=>state.lang,notify:()=>broadcast(),who,
 push:x=>{const packet='event: work\ndata: '+JSON.stringify(x)+'\n\n';for(const c of clients)c.write(packet)},
 log:(room,t)=>say(room,'system','工作 · '+t.name+'：'+t.status+(t.rounds.at(-1).error?'，'+t.rounds.at(-1).error:''),'live')})
async function workCommand(b){
 if(b.action==='workPick'){const path=await picker.pickFolder('Select the folder a member may work in');return path?work.open(path):{cancelled:true}}
 const t=b.id===undefined?null:work.find(b.id),room=rooms().find(x=>x.id===(t?.room||b.room))
 if(b.action==='workRead')return work.read(b.id)
 if(b.action==='workAnswer')work.answer(b)
 else if(b.action==='workStop')work.stop(b.id)
 else if(b.action==='workUndo')return {count:work.undo(b)}
 else if(b.action==='workRemove')work.remove(b.id)
 else{
  check(room,'找不到頻道')
  if(b.action==='workStart')return {id:work.begin(b,room)}
  check(b.action==='workAgain');work.again(b,room)
 }
 return {}
}
for(const r of rooms())initialize(r)
function snapshot(){return JSON.stringify({...state,dev:dev.list(),work:work.list(),apis:state.apis.map(c=>({...c,ready:usable(c,keys),keyed:keys.has(c)})),archivedProjects:(state.archivedProjects||[]).map(p=>({id:p.rooms[0].id,name:p.name,count:p.rooms.length})),review:review.status()&&{...review.status(),room:reviewRoom.id},notes:entries(),pending:capture.pending(),installed:{...installed,...Object.fromEntries(state.apis.map(c=>[c.id,usable(c,keys)]))},hiddenCount:hidden.count(),active:publicActivity(active),setups:Object.fromEntries(setups)})}
function broadcast(){
 save.run(JSON.stringify(state))
 const packet='data: '+snapshot()+'\n\n'
 for(const c of clients)c.write(packet)
}
function say(r,who,text,mode,via='',refs=[]){
 r.history.push({who,text,mode,via,refs,time:Date.now()})
}
function check(test,msg='無效的操作'){if(!test)throw Error(msg)}
const labelsOf=(r,lang)=>({...names,...labelsFor(lang),...Object.fromEntries(r.members.map(m=>[m.id,m.name]))})

const sample={zh:{
 boss:'@Codex 請檢查渲染腳本。@Antigravity 請規劃畫質比對。@Claude Code 請審查可能的風險。',
 codex:'建議將不變的材質移到迴圈外載入。@Antigravity 可以用相同鏡頭比對前後畫質嗎？',
 agy:'@Codex 可以，我會固定相機、取樣數和隨機種子，再比較兩張輸出圖。',
 claude:'動畫材質可能逐幀改變。建議先分開處理靜態和動態材質，再測試。',
 follow:'收到。補充一項檢查：測試首幀、中間幀和最後一幀，避免遺漏動畫變化。',
 end:'先只快取靜態材質，保留動畫材質的逐幀更新。接著比對三個時間點的畫質和渲染時間，再決定是否採用。'
},en:{
 boss:'@Codex please check the render script. @Antigravity please plan the quality comparison. @Claude Code please review possible risks.',
 codex:'Load materials that never change outside the loop. @Antigravity can you compare quality before and after from the same camera?',
 agy:'@Codex yes. I will fix the camera, sample count and random seed, then compare the two images.',
 claude:'Animated materials may change every frame. Handle static and animated materials separately first, then test.',
 follow:'Understood. One more check: test the first, middle and last frames so no animation change is missed.',
 end:'Cache only static materials first and keep updating animated ones every frame. Then compare quality and render time at three points before deciding.'
}}
const sampleFor=lang=>lang==='en'?sample.en:Object.fromEntries(Object.entries(sample.zh).map(([k,v])=>[k,inLang(lang,v)]))
const policyOf=round=>modePolicy(round.resolvedCollab||'free',round.probe,round.lang)
async function gate(a,signal=a.ctrl.signal){
 while(a.paused)await delay(120,null,{signal})
 signal.throwIfAborted()
}
// Resolve replay slots in dispatch order and commit the batch before starting any CLI.
async function prepareTurns(a,requests){
 await gate(a)
 a.ctrl.signal.throwIfAborted()
 const {r}=a
 const labels=labelsOf(r,a.round.lang)
 // Antigravity gets its prompt on the command line, and Windows allows 32,767 characters there, so it keeps the smaller limit.
 const shared=recent(r,labels,a.round.position+1,requests.some(x=>identity(r,manager,x.role).provider==='agy')?9500:undefined)
 // Independent answers: nobody sees what others wrote this round, also after a retry or recovery.
 const alone=policyOf(a.round).independent&&requests.every(x=>x.kind!=='end')
 const current=alone?{skip:shared.skip,text:recent({history:r.history.slice(0,a.round.position+1)},labels).text}:shared
 const plans=requests.map(({role,task,kind=role,again})=>{
  const prior=priorResult(a,role,kind)
  if(prior!==null)return {prior}
  const member=identity(r,manager,role)
  const j={id:randomUUID(),role,kind,task,status:'工作中',via:member.provider,started:Date.now()}
  if(a.retry)j.retryOf=a.retry.id
  if(again)Object.assign(j,{retryOf:again,auto:true})
  if(kind===role&&a.round.lenses?.[role])j.lens=a.round.lenses[role]
  return {j,member,labels,current}
 })
 const pending=plans.filter(plan=>plan.j)
 check(a.round.steps.length+pending.length<=roundLimit,'已達每輪呼叫上限。')
 for(const plan of pending){
  r.jobs.push(plan.j)
  plan.live=attachTask(a,plan.j)
 }
 if(pending.length)broadcast()
 return plans
}
async function turn(a,role,task,kind=role,again){
 const [plan]=await prepareTurns(a,[{role,task,kind,again}])
 return executeTurn(a,plan)
}
async function executeTurn(a,plan){
 if(!plan.j)return plan.prior
 const {r,mode}=a
 const {j,member,labels,current,live}=plan
 const {provider,note,pref,duty}=member
 const {role,kind,task}=j
 const {signal}=live
 const organising=kind==='end'&&policyOf(a.round).independent
 let received
 try{
 signal.throwIfAborted()
 const messages=current.text
 // Searching members get no private notes or memory, so those can never end up in a query.
 // An API member has no search tool, but the searching members may read its answer, so it gets none either.
 const guarded=mode==='live'&&!!a.round.web&&role!=='boss',web=guarded&&!isApi(provider)
 if(mode==='live')index.sync(state,notes.list())
 const context=mode==='live'&&!guarded?index.context(a.topic,role,r.id,current.skip,!!r.branch):{text:'',refs:[]}
 const policy=policyOf(a.round)
 const prompt=buildPrompt({lang:a.round.lang,room:{...r,players:able(r,mode)},project:state.projects.find(p=>p.rooms.includes(r)).name,labels,role,kind,task,web,policy,note:guarded?'':note,duty,memory:context.text,messages,position:a.round.position,files:a.files,provider:isApi(provider)&&!connection(provider)?.images?'agy':provider,topic:a.topic})
 let output
 if(mode==='demo'){
  await delay(950,null,{signal:signal})
  output=demoReply(r,kind,sampleFor(a.round.lang),a.round.lang)
 }else{

  const cfg=await modelFor(provider,pref,a.round.choices?.[role])
  signal.throwIfAborted()
  Object.assign(j,cfg);broadcast()
  let lastUpdate=0
  const preview=text=>{
   if(organising)text=withoutQuotes(text).trim()
   if(active!==a||signal.aborted||j.status!=='工作中'||!text)return
   live.preview=text
   const now=Date.now()
   if(now-lastUpdate<75||a.paused)return
   lastUpdate=now
   const packet='event: preview\ndata: '+JSON.stringify({room:r.id,role,id:j.id,text})+'\n\n'
   for(const c of clients)if(!c.writableNeedDrain)c.write(packet)
  }
  output=await ask(provider,prompt,join(data,'sessions',role==='boss'&&!r.branch?'global':r.id,role),signal,cfg.model,cfg.effort,a.files,preview,web)
  received=output
  signal.throwIfAborted()
  if(kind==='boss'){
   const split=splitPlan(output,r.players)
   output=split.raw
   a.round.choices=split.choices
  }
 }
 const extracted=kind==='boss'&&mode==='live'?parseReply(output):null
 if(mode==='live')output=publicAnswer(output)
 if(organising&&mode==='live'){
  const taken=takeQuotes(output,r.jobs.filter(x=>x.kind===x.role&&x.status==='已完成').map(x=>({name:labels[x.role],reply:x.reply,text:r.history[x.reply].text})))
  output=taken.text
  if(taken.quotes.length)j.quotes=taken.quotes
 }
 check(output,'未取得公開回覆')
 await gate(a,signal)
 if(extracted?.items.length){
  try{capture.ingest(r,a.round.position,sourceOf(r),extracted.items)}
  catch{say(r,'system','記憶寫入失敗，本次討論將繼續。',mode)}
 }
 if(kind==='boss')j.targets=mentions(r,output).filter(x=>r.players.includes(x))
 j.status='已完成';j.reply=r.history.length
 say(r,role,output,mode,provider,context.refs)
 r.history[j.reply].step=j.id
 return output
 }catch(e){
 if(a.ctrl.signal.aborted)throw e
 if(j.status==='已取消')return ''
 if(signal.aborted)throw e
 j.status='失敗'
 if(/^(公開|主管)回覆格式/.test(e.message)&&received){
  if(e.message.startsWith('公開'))j.hidden=true
  hidden.save({cli:isApi(provider)?providerName(provider):provider,model:j.model||'',kind,reason:e.message,raw:received})
 }
 say(r,'system',(role==='boss'?'主管':labels[role])+' · '+providerName(provider)+'：'+e.message,mode)
 return ''
 }finally{a.tasks.delete(j.id);if(active===a)broadcast()}
}
async function run(a){
 const {r,topic}=a
 let failed=false
 const policy=policyOf(a.round),players=able(r,a.mode)
 const endTask=()=>policy.bossEndTask+(a.round.lenses?lensSummary(a.round.lenses,Object.fromEntries(r.members.map(m=>[m.id,m.name])),a.round.lang):'')
 const explicitMentions=mentions(r,topic).filter(x=>players.includes(x))
 let chosen=[...explicitMentions]
 const managed=!policy.independent&&r.on&&(!chosen.length||namesLead(r,topic))
 const capped=memberCap(policy,explicitMentions.length)
 try{
 if(a.retry){
  const {role,task,kind}=a.retry
  await turn(a,role,task,kind)
  a.retry=null
  // A retried answer can make the missing comparison possible.
  const done=k=>r.jobs.filter(j=>(j.kind==='end')===k&&j.status==='已完成').length
  if(policy.independent&&done(false)>=2&&!done(true)&&!r.jobs.some(j=>j.kind==='end')&&r.jobs.length<roundLimit)await turn(a,'boss',endTask(),'end')
  return
 }
 if(managed){
 const plan=await turn(a,'boss',policy.bossPlanTask)
 chosen=mentions(r,plan).filter(x=>players.includes(x))
 if(capped)chosen=chosen.slice(0,capped)
 if(!chosen.length)return
 }else if(policy.independent){
  // Keep the cast with the round, so recovery asks the same members.
  chosen=a.round.cast??=chosen.length?chosen:r.players.filter(id=>a.mode==='demo'||ready(identity(r,manager,id).provider))
  check(chosen.length>=2,'對照至少需要兩位可以使用的成員，請在「協作成員」或「CLI 與 API」調整。')
  check(chosen.length<roundLimit,'對照最多 5 位成員，請用 @ 指定要參與的人。')
  if(a.round.lens)a.round.lenses??=assignLenses(chosen,r.rounds.filter(x=>x!==a.round&&x.lenses).length)
 }else if(!chosen.length)chosen=capped?players.slice(0,capped):[...players]
 const {follow}=await dispatchMembers({
  players,chosen,managed,...(policy.independent?{reserve:1}:{}),signal:a.ctrl.signal,concurrency:a.round.concurrency||1,
  maxMembers:capped,allowFollow:policy.allowFollow,
  targets:reply=>mentions(r,reply),
  onWaiting:ids=>{a.waiting=ids},
  prepare:batch=>prepareTurns(a,batch.map(role=>({role,task:policy.memberTask+lensTask(a.round.lenses?.[role],a.round.lang)}))),
  run:(_,plan)=>executeTurn(a,plan)
 })
 // A hidden answer would leave a gap in the comparison. Ask that member once more if the budget allows.
 // The choice depends only on saved steps, so recovery replays it in the same order.
 if(policy.independent){
  const lost=r.jobs.slice(0,chosen.length).filter(j=>j.hidden).slice(0,roundLimit-chosen.length-1)
  for(const j of lost)await turn(a,j.role,j.task,j.kind,j.id)
 }
 if(policy.allowFollow&&follow&&!r.jobs.some(j=>j.role===follow&&j.kind===follow&&j.status!=='已完成'))await turn(a,follow,policy.followTask,'follow')
 if(policy.independent&&r.jobs.filter(j=>j.kind!=='end'&&j.status==='已完成').length<2)throw Error('少於兩位成員完成回覆，無法對照。可在任務看板重試失敗的成員。')
 if(managed||policy.independent)await turn(a,'boss',endTask(),'end')
 }catch(e){failed=true;if(!a.ctrl.signal.aborted)say(r,'system',e.message,a.mode)}
 finally{if(active===a){finish(a,failed);active=null;broadcast()}}
}
function stop(interrupt=false){
 if(!active)return
 const a=active;active=null;a.ctrl.abort()
 a.round.status=interrupt?'等待恢復':'已停止'
 for(const j of a.r.jobs)if(j.status==='工作中')j.status=interrupt?'已中斷':'已停止'
 say(a.r,'system',interrupt?'本輪中斷，請從任務看板決定是否繼續。':'本輪已停止。',a.mode)
}
function command(b){
 let r=rooms().find(x=>x.id===b.room);check(r,'找不到頻道')
 const p=state.projects.find(x=>x.rooms.includes(r))
 if(['renameProject','archiveProject','restoreProject'].includes(b.action)){
  const restore=b.action==='restoreProject'
  const archived=state.archivedProjects||[]
  const list=restore?archived:state.projects
  const target=list.find(x=>x.rooms[0].id===b.id)
  check(target&&target.name===b.previous,'專案已變更，請重新選擇。')
  check(!target.rooms.includes(active?.r)&&!(review.status()&&target.rooms.includes(reviewRoom)),'請等此專案的協作結束再操作。')
  if(b.action==='archiveProject'){
   check(!target.rooms.some(x=>x.rounds?.at(-1)?.status==='等待恢復'),'請先在任務看板處理中斷的工作。')
   list.splice(list.indexOf(target),1)
   archived.push(target);state.archivedProjects=archived
   if(!state.projects.length)state.projects.push(project(inLang(state.lang,'未命名專案','Untitled project')))
  }else{
   check(typeof b.name==='string'&&b.name.trim()&&b.name.trim().length<=30,'請輸入 1 至 30 個字元的專案名稱。')
   check(!state.projects.some(x=>x!==target&&x.name===b.name.trim()),'名稱已存在，請換一個名稱。')
   target.name=b.name.trim()
   if(restore){
    archived.splice(archived.indexOf(target),1)
    state.projects.push(target)
    for(const channel of target.rooms)initialize(channel)
   }
  }
  index.close();index=createSearch()
  broadcast();return target.rooms[0].id
 }
 if(['project','room','branch'].includes(b.action)){
 check(typeof b.name==='string'&&b.name.trim()&&b.name.length<=30)
 const list=b.action==='project'?state.projects:p.rooms
 check(!list.some(x=>x.name===b.name.trim()),'名稱已存在')
 const item=b.action==='project'?project(b.name.trim()):room(b.name.trim())
 if(b.action==='branch')forkRoom(r,item,b.point)
 list.push(item);broadcast();return item.rooms?.[0].id||item.id
 }
 if(b.action==='lookup'){
  check(typeof b.query==='string'&&b.query.length<=200)
  index.sync(state,notes.list())
  return JSON.stringify(index.search(b.query))
 }
 if(b.action==='versions')return JSON.stringify(notes.versions(b.id))
 if(b.action==='review'){
  check(!active,'請等待本輪結束後再確認。')
  capture.review(b.id,b.op,b.target)
  index.sync(state,notes.list())
  broadcast()
  return JSON.stringify({pending:capture.pending(),notes:entries()})
 }
 if(b.action==='note'){
  check(!active,'請等待本輪結束後再調整記憶。')
  if(b.op==='save'&&b.memberRevision!==undefined)check(b.memberRevision===(r.memberRevision??0),'成員資料已變更，請重新開啟記憶中心核對權限。')
  notes.change(b,sourceOf(r),r.members.map(m=>m.id))
  index.sync(state,notes.list())
  broadcast()
  return JSON.stringify(entries())
 }
 if(b.action==='setLang'){
  check(langs.includes(b.lang),'無效的語言設定。')
  state.lang=b.lang
  broadcast();return 'ok'
 }
 if(b.action==='setUse'){
  setUse(b.use)
  broadcast();return 'ok'
 }
 if(b.action==='clearHidden'){
  hidden.clear()
  broadcast();return 'ok'
 }
 if(b.action==='idea'){
  const id=changeIdea(state,r,sourceOf(r),b)
  broadcast()
  return id
 }
 if(b.action==='verify'){
  check(!active,'請等目前討論結束再驗收。')
  verify(r,b,db,notes,sourceOf(r),()=>save.run(JSON.stringify(state)))
  broadcast();return r.id
 }
 if(b.action==='cancelTask'){
  check(active?.r===r,'此對話沒有執行中的任務。')
  cancelTask(active,b.roundId,b.stepId)
  broadcast()
  return r.id
 }
 if(b.action==='retryTask'){
  check(!active&&!review.status(),'請等待目前工作結束。')
  active=retryTask(r,manager,b)
  void run(active)
  return r.id
 }
 if(b.action==='recover'){
  check(!active,'已有進行中的討論。')
  active=recover(r,manager,b.id,b.decision)
  broadcast()
  if(active)void run(active)
  return r.id
 }
 if(b.action==='send'){
 check(r.rounds.at(-1)?.status!=='等待恢復','請先在任務看板處理中斷的工作。')
 check(!active||active.r===r,'其他頻道正在討論，請先停止該輪。')
 selectTeam(r,r.players,r.on)
 const demo=b.mode==='demo'
 check(demo||b.mode==='live')
 const topic=demo?inLang(state.lang,'怎麼縮短 Blender 渲染時間，同時保留畫質？','How can I cut Blender render time without losing quality?'):b.text?.trim()
 check(typeof topic==='string'&&topic&&topic.length<=2400,'請輸入 1 到 2400 字')
 let replyTo=demo||b.revise?undefined:validateReply(r,b.replyTo)
 const files=demo?[]:validateFiles(b.attachments)
 const team=able(r,b.mode)
 if(!demo){
  check(mentions(r,topic).every(id=>r.players.includes(id)),'被點名的成員尚未啟用。')
  check(mentions(r,topic).every(id=>team.includes(id)),'被點名的成員來源已關閉，請在「CLI 與 API」調整。')
  check(team.length,'這個對話沒有可用來源的成員，請在「協作成員」或「CLI 與 API」調整。')
 }
 const collabPlan=b.collab!==undefined?resolveCollab({collab:b.collab,topic,parallel:b.parallel,players:team,mentioned:mentions(r,topic).filter(id=>team.includes(id)),hasAttachments:files.length>0}):null
 check(b.web===undefined||typeof b.web==='boolean','無效的聯網設定。')
 if(b.web){
  check(!demo&&['compare','research'].includes(b.collab),'聯網查證只能用於對照或研究模式。')
  check(!files.length,'聯網查證不能搭配附件，避免附件內容進入搜尋。')
  collabPlan.web=true
 }
 check(b.lens===undefined||typeof b.lens==='boolean','無效的視角設定。')
 check(!b.lens||!demo&&b.collab==='compare','不同視角只能用於對照模式。')
 const earlier=r.rounds
 if(b.revise){
  check(!demo&&!active&&!review.status(),'請等待目前的協作結束後再重新生成。')
  const target=room('')
  replyTo=reviseRoom(r,target,b.revise,p.rooms,files,inLang(state.lang,'重試','retry'))
  r=target
  p.rooms.push(r)
 }
 if(collabPlan?.resolved==='compare'){
  // Replying to a comparison asks about that comparison, so the same members answer.
  const asked=replyTo&&earlier.find(x=>x.resolvedCollab==='compare'&&x.steps.some(s=>s.kind==='end'&&s.status==='已完成'&&s.reply===replyTo.position))
  if(asked){
   collabPlan.probe=true
   const cast=(asked.cast||[]).filter(id=>r.players.includes(id)&&ready(identity(r,manager,id).provider))
   if(cast.length>1&&!mentions(r,topic).length)collabPlan.cast=cast
  }else if(b.lens)collabPlan.lens=true
 }
 stop()
 say(r,'user',topic,b.mode)
 if(replyTo)r.history.at(-1).replyTo=replyTo
 if(files.length)r.history.at(-1).attachments=files.map(({name,type})=>({name,type}))
 active=startRound(r,manager,b.mode,b.parallel,collabPlan)
 if(state.lang!=='zh-Hant')active.round.lang=state.lang
 active.files=files
 void run(active)
 }else if(['stop','pause'].includes(b.action)){
 check(active?.r===r,'此頻道沒有工作')
 if(b.action==='stop')stop()
 else active.paused=!active.paused
 }else{
 check(active?.r!==r,'請先停止本輪再變更設定。')
 if(b.action==='saveMember'){
  check(!review.status(),'請等交叉審查完成後再修改成員。')
  check(b.id!==undefined||known(b.profile?.provider),'找不到這個 API 連線。')
  const saved=saveMember(r,b)
  broadcast()
  return JSON.stringify(saved)
 }
 if(b.action==='config'){
  if(b.memberRevision!==undefined)check(b.memberRevision===(r.memberRevision??0)&&b.previous===JSON.stringify([r.on,r.players,manager.boss,manager.model||'']),'團隊設定已變更，請重新開啟。')
 check(b.boss===manager.boss||allowed(b.boss),'主管的來源已關閉，請在「CLI 與 API」調整。')
 check((known(b.boss)||b.boss===manager.boss)&&typeof b.on==='boolean'&&Array.isArray(b.players))
 const selected=selectTeam(r,b.players,b.on)
 check(typeof b.model==='string'&&/^(?:[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,89})?$/.test(b.model),'請輸入 CLI 支援的模型 ID')
 if(b.boss!==manager.boss||b.model!==manager.model)check(!active,'請等本輪結束後再變更全域主管。')
 if(manager.boss!==b.boss||manager.model!==b.model){delete manager.profile;delete manager.aside}
 manager.boss=b.boss;manager.model=b.model;r.on=b.on;r.players=selected
 }else if(b.action==='memory'){
 check((b.role==='boss'||r.members.some(m=>m.id===b.role))&&typeof b.text==='string')
 if(b.role==='boss'){
  check(!active,'請等本輪結束後再修改全域主管記憶。')
  check(b.text.length<=Math.max(4000,manager.note.length),'主管備註上限 4000 字元')
  manager.note=b.text
 }else{
  check(b.text.length<=800)
  r.memory[b.role]=b.text
 }
 }else throw Error('未知操作')
 }
 broadcast();return r.id
}
// Adding, checking and removing API connections. The key comes in once and is never sent back.
async function apiCommand(b){
 const old=b.id===undefined?undefined:connection(b.id)
 check(b.id===undefined||old,'找不到這個 API 連線。')
 const key=typeof b.key==='string'?b.key.trim():''
 if(b.action==='apiModels'){
  check(['openai','anthropic'].includes(b.kind),'無效的 API 格式。')
  const c={...old,kind:b.kind,base:checkBase(b.base)}
  return JSON.stringify(await apiModels(c,key||(old?await keys.get(c):'')))
 }
 const idle=()=>check(!active&&!review.status(),'請等協作結束後再設定。')
 idle()
 if(b.action==='removeApi'){
  check(old)
  const used=manager.boss===old.id||[...state.projects,...(state.archivedProjects||[])].some(p=>p.rooms.some(r=>r.members.some(m=>m.provider===old.id)))
  keys.remove(old.id)
  if(manager.aside?.boss===old.id)delete manager.aside
  if(manager.boss===old.id){manager.boss=[...ids,...state.apis.map(c=>c.id)].find(id=>id!==old.id&&ready(id))||'claude';manager.model='';delete manager.profile}
  // Old conversations still name members that used it, so keep the name and nothing else in use.
  if(used)old.off=true
  else state.apis.splice(state.apis.indexOf(old),1)
  broadcast();return 'ok'
 }
 check(old||state.apis.filter(c=>!c.off).length<12,'最多 12 個 API 連線。')
 const next={id:old?.id||newId(),...checkConnection(b,state.apis.filter(c=>c!==old&&!c.off))}
 check(key||usable(next,keys),'請輸入 API 金鑰。更換網址後也需要重新輸入。')
 const target=b.join===true&&!old?rooms().find(x=>x.id===b.room):undefined
 // Try the member first, so a name already taken stops everything before the key is stored.
 const join=r=>createMember(r,{name:next.name,provider:next.id,color:'#f2c879'})
 if(target){check(target.rounds.at(-1)?.status!=='等待恢復','請先在任務看板處理中斷的工作。');join({...target})}
 if(key)await keys.set(next,key)
 try{idle()}catch(e){if(!old)keys.remove(next.id);throw e}
 if(old){
  for(const k of Object.keys(old))delete old[k]
  Object.assign(old,next)
 }else state.apis.push(next)
 let joined=false
 if(target){
  const id=join(target)
  target.memberRevision=(target.memberRevision??0)+1
  if(target.players.length<roundLimit-(target.on?2:0)){target.players.push(id);joined=true}
 }
 broadcast();return JSON.stringify({id:next.id,joined})
}
const files={'/dev.js':['dev.js','text/javascript'],'/work.js':['work.js','text/javascript'],'/apis.js':['apis.js','text/javascript'],'/hans.js':['hans.js','text/javascript'],'/en.js':['en.js','text/javascript'],'/i18n.js':['i18n.js','text/javascript'],'/':['index.html','text/html'],'/style.css':['style.css','text/css'],'/markdown.js':['markdown.js','text/javascript'],'/app.js':['app.js','text/javascript'],'/points.js':['points.js','text/javascript'],'/icons.svg':['icons.svg','image/svg+xml'],'/logo.svg':['logo.svg','image/svg+xml']}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('X-Content-Type-Options','nosniff')
 try{
 check(req.headers.host===host&&(!req.headers.origin||req.headers.origin===url)&&(!req.headers['sec-fetch-site']||['none','same-origin'].includes(req.headers['sec-fetch-site'])),'拒絕跨站連線')
 if(leaving)windowLeft()
 if(req.method==='GET'&&req.url==='/status')return res.end(JSON.stringify({app:'404Human',version:'1.15.0',busy:!!active||!!review.status()||!!dev.status()||!!work.status()}))
 if(req.method==='GET'&&Object.hasOwn(files,req.url)){
 const [file,type]=files[req.url];res.setHeader('Content-Type',type+'; charset=utf-8');
 const body=readFileSync(join(root,'public',file))
 return res.end(file==='index.html'?body.toString('utf8').replace('lang="zh-Hant"','lang="'+state.lang+'"'):body)
 }
 if(req.method==='GET'&&req.url==='/events'){
 res.writeHead(200,{'Content-Type':'text/event-stream','Connection':'keep-alive'})
 clients.add(res);res.on('close',()=>clients.delete(res));return res.write('data: '+snapshot()+'\n\n')
 }
 check(req.method==='POST'&&req.url==='/command'&&req.headers.origin===url&&req.headers['content-type']==='application/json')
 let data='';req.setEncoding('utf8')
 for await(const s of req){data+=s;check(data.length<5600000)}
 const b=JSON.parse(data)
 if(b.action!=='send')check(data.length<(b.action==='file'?1600000:20000))
 if(b.action==='health'){
  return res.end(JSON.stringify(await checkInstalled(b.refresh===true)))
 }
 if(b.action==='setupCli'){startSetup(b.provider,b.step);return res.end('ok')}
 if(b.action==='leaving'){windowLeft();return res.end('ok')}
 if(b.action==='setClose'){
  check(['stop','stay'].includes(b.value),'無效的操作')
  state.onClose=b.value;broadcast();return res.end('ok')
 }
 if(b.action==='catalog')return res.end(JSON.stringify(await modelList(b.provider,b.refresh===true)))
 if(b.action==='setModel'||b.action==='setModels'){
  const edits=b.action==='setModel'?[b]:b.edits
  const target=rooms().find(x=>x.id===b.room)
  check(target&&!active&&!review.status(),'請等協作結束後再設定。')
  check(Array.isArray(edits)&&edits.length>0&&edits.length<=target.members.length+1)
  for(const edit of edits)checkProvider(target,manager,edit)
  check(new Set(edits.map(x=>x.role)).size===edits.length)
  const changes=await Promise.all(edits.map(async edit=>{
   const boss=edit.role==='boss'
   check(known(edit.provider),'找不到這個 API 連線。')
   const pref=profile(edit.effort?await catalog(edit.provider):[],edit,boss)
   return {edit,boss,pref}
  }))
  const room=rooms().find(x=>x.id===b.room)
  check(room&&!active&&!review.status(),'請等協作結束後再設定。')
  for(const {edit,boss} of changes){
   checkProvider(room,manager,edit)
   if(b.action==='setModels'){
    const current=boss?manager.profile||{model:manager.model}:room.models?.[edit.role]
    check(['model','effort','cap'].every(k=>(current?.[k]||'')===edit.original?.[k]),'其他視窗已改動設定，請重新開啟確認。')
   }
  }
  for(const {edit,boss,pref} of changes){
   if(boss){
    manager.model=pref.model
    if(pref.effort)manager.profile=pref
    else delete manager.profile
   }else{
    room.models??={}
    if(pref.model)room.models[edit.role]=pref
    else delete room.models[edit.role]
   }
  }
  broadcast();return res.end('ok')
 }
 if(['apiModels','saveApi','removeApi'].includes(b.action))return res.end(await apiCommand(b))
 if(/^dev[A-Z]/.test(b.action))return res.end(JSON.stringify(await devCommand(b)))
 if(/^work[A-Z]/.test(b.action))return res.end(JSON.stringify(await workCommand(b)))
 if(b.action==='cancelReview'){review.cancel(b.id);return res.end('ok')}
 if(review.status())check(!['send','recover','config','shutdown','file'].includes(b.action),'檔案交叉審查中，請先等待或中止。')
 if(b.action==='file'){
  const project=state.projects.find(p=>p.rooms.some(r=>r.id===b.room))
  check(project,'找不到專案')
  if(b.op==='collaborate'){
   check(!active,'請等目前討論結束再送審。')
   const room=project.rooms.find(r=>r.id===b.room)
   check(reviewRecipients(room,b.team,b.memberRevision??0).every(allowed),'這位成員的來源已關閉，請在「CLI 與 API」調整。')
   if(b.expectedModels!==undefined)check(JSON.stringify(b.expectedModels)===JSON.stringify(b.team.map(id=>room.models?.[id]||null)),'模型設定已變更，請重新確認送審對象。')
   reviewRoom=room
   const result=review.start(b,project.rooms[0].id,room.players,state.lang)
   const id=review.status()?.id
   res.on('close',()=>{if(id&&review.status()?.id===id)review.cancel(id)})
   return res.end(JSON.stringify(await result))
  }
  check(['pick','apply','close','preview'].includes(b.op),'未知檔案操作')
  if(b.op==='apply')check(!active,'請等目前協作結束再寫入檔案。')
  const result=await editFile(b,project.rooms[0].id)
  res.setHeader('Content-Type','application/json; charset=utf-8')
  return res.end(JSON.stringify(result))
 }
 if(b.action==='shutdown'){if(b.idleOnly)check(!active&&!dev.status()&&!work.status(),'正在討論');stop(true);dev.halt();work.halt();broadcast();res.end('bye');setTimeout(()=>process.exit(),250);return}
 res.end(command(b))
 }catch(e){res.writeHead(400);res.end(e.message)}
})
function launch(){
 if(process.argv.includes('--desktop'))execFile('powershell.exe',['-NoProfile','-Command',`$edge="\${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe"; if(Test-Path $edge){Start-Process $edge '--app=${url}'}else{Start-Process '${url}'}`],{windowsHide:true})
}
server.on('error',e=>{if(e.code==='EADDRINUSE')fetch(url+'/logo.svg').then(r=>r.text()).then(s=>{if(s.includes('404Human'))launch();else console.error('Port occupied')});else throw e})
server.listen(port,'127.0.0.1',()=>{broadcast();console.log('404Human '+url);launch()})
process.on('SIGINT',()=>{stop(true);dev.halt();work.halt();broadcast();process.exit()})





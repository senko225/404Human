const $=s=>document.querySelector(s)
const el=id=>document.getElementById(id)
const h=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const icon=n=>`<svg aria-hidden="true"><use href="/icons.svg#${n}"/></svg>`
const btn=(a,i,t='',c='',d=false)=>`<button class="${c}" data-a="${a}" title="${h(t||a)}" ${d?'disabled':''}>${i?icon(i):''}${h(t)}</button>`
const defaultNames={boss:T('主管'),codex:'Codex',claude:'Claude Code',agy:'Antigravity',user:T('你'),system:T('系統')}
const members=['codex','claude','agy']
// Everything that can answer: the CLIs plus the API connections that are ready.
const isApi=id=>String(id).startsWith('api_')
const apiReady=()=>(state?.apis||[]).filter(c=>c.ready)
// The reader can limit calls to the CLIs or to the APIs. The server enforces it; the page only explains it.
const allowed=id=>!['cli','api'].includes(state?.use)||(state.use==='api')===isApi(id)
const usablePlayers=()=>(r?.players||[]).filter(id=>allowed(roster[id]?.provider))
const providerIds=current=>[...members,...(state?.apis||[]).filter(c=>c.ready||c.id===current).map(c=>c.id)]
const bossIds=()=>providerIds(state.manager.boss).filter(id=>allowed(id)||id===state.manager.boss)
const providerName=id=>defaultNames[id]||state?.apis?.find(c=>c.id===id)?.name||'API'
let names=defaultNames,roster={},memberIds=members,rosterKey='',mentionRE
function setRoster(list){
 for(const c of state.apis||[])defaultNames[c.id]=c.name
 const key=JSON.stringify([list,(state.apis||[]).map(c=>c.name)])
 if(key===rosterKey)return
 rosterKey=key
 stamp=''
 roster=Object.fromEntries(list.map(m=>[m.id,m]))
 memberIds=list.map(m=>m.id)
 names={...defaultNames,...Object.fromEntries(list.map(m=>[m.id,m.name]))}
 mentionRE=mentionPattern(list.filter(m=>!members.includes(m.id)).map(m=>m.name))
}
function paintMembers(root){
 for(const icon of root.querySelectorAll('[data-member-color]')){
  const color=roster[icon.dataset.memberColor]?.color
  if(color)icon.closest('article,.member,.teamChoice,.liveTask')?.style.setProperty('--c',color)
  if(color)icon.style.setProperty('--c',color)
 }
}
const paths={
 codex:'M2 4h20v15H14v2h3v1H7v-1h3v-2H2z M4 6v11h16V6z M6 8h2v2h2v3H8v2H6v-2h2v-3H6zM12 13h5v2h-5z',
 boss:'M4 2l4 3 4-4 4 4 4-3-2 6H6zM3 9h18v3h2v6h-2v3H3v-3H1v-6h2zM7 13v4h3v-4zM14 13v4h3v-4z',
 claude:'M2 5h2v3h2V5h2v6H6v2H4v-2H2zM16 5h2v3h2V5h2v6h-2v2h-2v-2h-2zM6 11h2V9h8v2h2v2h2v5h-3v-2h-2v3h-2v-3h-2v3H9v-3H7v2H4v-5h2zM9 12v2h2v-2zM13 12v2h2v-2z',
 agy:'M20 2h2v7l-4 5v4l-5 4v-5l-2 1-5-5 1-2H2l4-5h5l5-4zM14 6v4h4V6zM6 16l2 2-5 4z',
 api:'M7 2h3v5h4V2h3v5h3v7h-3v3h-3v5h-4v-5H7v-3H4V7h3zM9 10v2h2v-2zM13 10v2h2v-2z',
 user:'M7 3h10v2h2v8h-2v3H7v-3H5V5h2zM7 8v4h2v2h6v-2h2V9h-4V7h-3v1zM4 17h5l3 3 3-3h5v5H4z',system:'M10 2h4v13h-4zm0 16h4v4h-4z'}
const avatar=x=>`<div class="avatar ${x}" ${roster[x]&&!members.includes(x)?'data-member-color="'+x+'"':' '}><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${paths[roster[x]?.avatar||x]}"/></svg></div>`
const options=(list,current)=>list.map(x=>`<option value="${x}" ${x===current?'selected':''}>${names[x]}</option>`).join('')
let state,r,p,job,room=localStorage.room,stamp='',timer,connected=false
const drafts=(()=>{try{return JSON.parse(sessionStorage.drafts||'{}')}catch{return {}}})(),replyDrafts=new Map(),parallelDrafts=new Map(),collabDrafts=new Map(),webDrafts=new Map(),lensDrafts=new Map(),parallelManual=new Map(),cancellingTasks=new Set(),roundLimit=6
const collabLabels={compare:T('對照'),free:T('自由討論'),quick:T('快速回答'),research:T('研究'),creative:T('創意'),auto:T('自動')}
const isParallel=(id=room)=>parallelDrafts.get(id)??['research','creative'].includes(getCollab(id))
// Each conversation keeps its mode after a reload. Others start with the mode chosen last before this page opened.
const saved=(()=>{try{return JSON.parse(localStorage.collab||'{}')}catch{return {}}})(),startMode=saved.last
const getCollab=(id=room)=>collabDrafts.get(id)||[saved[id],startMode].find(x=>Object.hasOwn(collabLabels,x))||'compare'
const useWeb=(id=room)=>['compare','research'].includes(getCollab(id))&&webDrafts.get(id)===true
// Replying to a finished comparison keeps asking about it.
const comparisonAt=position=>r?.rounds?.find(x=>x.resolvedCollab==='compare'&&x.steps.some(s=>s.kind==='end'&&s.status==='已完成'&&s.reply===position))
const isProbe=()=>getCollab()==='compare'&&!!comparisonAt(replyDrafts.get(room)?.position)
const useLens=(id=room)=>getCollab(id)==='compare'&&lensDrafts.get(id)===true
function sendParallel(id=room){
 const collab=getCollab(id)
 if(collab==='quick')return false
 if(collab==='compare')return undefined
 if(collab==='auto'&&!parallelManual.has(id))return undefined
 return isParallel(id)
}
function collabTag(entry){
 if(!entry?.collab)return ''
 if(entry.probe)return T('追問')+(entry.web?T(' · 聯網'):'')
 if(entry.lens)return T('對照 · 不同視角')+(entry.web?T(' · 聯網'):'')
 if(entry.web)return (collabLabels[entry.resolvedCollab]||T('研究'))+T(' · 聯網')
 if(entry.collab==='compare'&&entry.resolvedCollab==='free')return T('單一成員')
 if(entry.collab==='auto'&&entry.resolvedCollab)return T('自動→')+(collabLabels[entry.resolvedCollab]||entry.resolvedCollab)
 return collabLabels[entry.resolvedCollab||entry.collab]||''
}
function drawDispatchMode(){
 const collab=getCollab(room),quick=collab==='quick',autoDefault=collab==='auto'&&!parallelManual.has(room)
 const compare=collab==='compare',mode=quick?false:compare||isParallel(room)
 const bar=el('collabBar')
 if(bar){
  for(const b of bar.querySelectorAll('button[data-collab]')){
   const active=b.dataset.collab===collab
   b.classList.toggle('active',active)
   b.setAttribute('aria-checked',String(active))
   b.disabled=!connected||sending.has(room)
  }
 }
 const webButton=el('webToggle')
 webButton.hidden=!['compare','research'].includes(collab)
 webButton.setAttribute('aria-pressed',String(useWeb()))
 webButton.classList.toggle('active',useWeb())
 webButton.disabled=!connected||sending.has(room)
 const lensButton=el('lensToggle'),probing=isProbe()
 lensButton.hidden=!compare
 lensButton.setAttribute('aria-pressed',String(useLens()&&!probing))
 lensButton.classList.toggle('active',useLens()&&!probing)
 lensButton.disabled=!connected||sending.has(room)||probing
 const group=el('dispatchMode')
 if(group){
  for(const b of group.querySelectorAll('button[data-parallel]')){
   const wantParallel=b.dataset.parallel==='true'
   const active=wantParallel===mode
   b.classList.toggle('active',active)
   b.setAttribute('aria-pressed',String(active))
   b.disabled=!connected||sending.has(room)||(quick&&wantParallel)||compare
   if(wantParallel)b.title=compare?T('對照模式由最多 3 位成員同時各自作答'):quick?T('快速回答模式固定依序單路執行'):T('每批最多 2 位成員同時回覆')
  }
 }
 if(!job&&el('notice')){
  el('notice').textContent=compare?(probing?T('追問 · 成員各自表態，並說明什麼會讓他們改變看法 · 通常 '):useLens()?T('對照 · 成員從不同視角作答，每輪輪換 · 通常 '):T('對照 · 成員同時各自作答，再整理共識、分歧與遺漏 · 通常 '))+(((probing&&comparisonAt(replyDrafts.get(room).position).cast?.filter(id=>usablePlayers().includes(id)).length)||usablePlayers().length||0)+1)+T(' 次呼叫')+(useWeb()?T(' · 聯網成員不讀取私人備註與長期記憶'):''):quick?T('快速回答 · 1 位成員，點名多位時只由他們回覆 · 每輪最多 6 次呼叫'):autoDefault?T('自動模式 · 依問題自動挑選模式與依序／平行 · 每輪最多 6 次呼叫'):collabLabels[collab]+' · '+(mode?T('平行協作（同批最多 2 位）'):T('依序協作'))+T(' · 每輪最多 6 次呼叫')+(useWeb()?T(' · 聯網成員不讀取私人備註與長期記憶'):'')
 }
}
const shownText=m=>m.who==='system'?tr(m.text):m.text
function toast(msg){const t=el('toast');t.textContent=msg;t.hidden=false;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,4200)}
function modal(title,body,ok,action){
 el('popup').innerHTML=`<h2>${h(title)}</h2>`+(ok?`<form id="confirm">${body}<button class="primary">${ok}</button></form>`:body)
 $('dialog').showModal()
 if(ok)el('confirm').onsubmit=e=>{e.preventDefault();$('dialog').close();action()}
}
async function cmd(action,params={}){
 if(!connected&&!['stop','cancelReview','pause'].includes(action))return toast(T('請等本機服務重新連線後再試。'))
 try{
 const res=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,room,...params})})
 const data=await res.text()
 if(!res.ok)throw Error(data)
 return data
 }catch(e){
  toast(e instanceof TypeError?(action==='send'?T('無法確認送出結果，請先查看對話再決定是否重送。'):T('連線失敗，請確認本機服務。')):tr(e.message))
 }
}
function move(id){
 stopVoice(true)
 if(room)drafts[room]=el('input').value
 localStorage.room=room=id;el('input').value=drafts[id]||'';drawFiles();drawDispatchMode()
 $('#find input').value='';el('find').hidden=true
 document.body.classList.remove('showNav');render()
}

function phase(step){
 if(step?.kind==='end')return T('本輪結論')
 if(step?.kind==='follow')return T('補充')
 if(step?.lens)return tr(step.lens)
 if(step?.kind==='boss'&&step.targets?.length)return T('分工')
 return ''
}
function stepTitle(step){
 const label=phase(step)
 return names[step.role]+(label?' · '+label:'')
}
function progressHint(){
 const tasks=job.tasks||[]
 let action
 if(tasks.length>1){
  action=tasks.map(t=>names[t.role]||t.role).join(T('、'))+T(' 平行回覆中')
 }else if(tasks.length===1){
  const current=r.jobs.find(j=>j.id===tasks[0].id)
  action=current?.kind==='end'?T('主管正在整合'):current?.kind==='boss'?T('主管正在分析'):(names[tasks[0].role]||T('團隊'))+(current?.retryOf?T(' 正在重試'):current?.kind==='follow'?T(' 正在補充'):T(' 正在回覆'))
 }else{
  const current=r.jobs.at(-1)
  action=current?.kind==='end'?T('主管正在整合'):current?.kind==='boss'?T('主管正在分析'):(names[job.role]||T('團隊'))+(current?.kind==='follow'?T(' 正在補充'):T(' 正在回覆'))
 }
 const status=job.paused?(job.mode==='demo'?T('示範已暫停'):T('暫停派工，當前回覆可能繼續')):action
 const tag=collabTag(job)
 const prefix=tag&&tag!==collabLabels.free?'['+tag+'] ':''
 const waiting=!job.paused&&job.waiting?.length?T(' · 還有 ')+job.waiting.length+T(' 位待回覆'):''
 return '<div class="dispatch"><span><i class="dot"></i>'+h(prefix+status+waiting)+'</span>'+btn('pause',job.paused?'play':'pause',job.paused?T('繼續'):T('暫停'))+btn('stop','square',T('停止')).replace('<button','<button id="stop"')+'</div>'
}
function render(){
 p=state.projects.find(x=>x.rooms.some(y=>y.id===room))||state.projects[0]
 r=p.rooms.find(y=>y.id===room)||p.rooms[0]
 setRoster(r.members||members.map(id=>({id,name:defaultNames[id],provider:id,avatar:id})))
 if(room!==r.id){
  if(room){stopVoice(true);drafts[room]=el('input').value;$('dialog').close()}
  localStorage.room=room=r.id
  el('input').value=drafts[room]||'';el('input').style.height='auto'
  $('#find input').value='';el('find').hidden=true;drawFiles()
 }
 job=state.active?.room===room?state.active:null
 el('nav').innerHTML=L`<div class="tree">${btn('newRoom','plus',T('新增對話'),'item')}${btn('lookup','search',T('搜尋對話'),'item')}<h4>專案${btn('newProject','plus')}</h4>
 ${state.projects.map((proj,i)=>'<div class="projectRow">'+btn('project:'+i,'folder',proj.name,'item folder')+btn('manageProject:'+proj.rooms[0].id,'','•••','projectMore').replace('title="•••"',T('title="管理專案 · ')+h(proj.name)+T('" aria-label="管理專案 · ')+h(proj.name)+'"')+'</div>'+(proj===p?proj.rooms.map(x=>btn('room:'+x.id,'',x.name,'item thread '+(r===x?'current':''))).join(''):'')).join('')}
 ${state.archivedProjects?.length?btn('archivedProjects','box',T('已移除的專案 · ')+state.archivedProjects.length,'item removedProjects'):''}
 <hr><h4>工作區</h4>${btn('files','folder',T('專案檔案'),'item')}${btn('work','monitor',T('工作模式')+workMark(),'item')}${btn('dev','terminal',T('開發任務')+devMark(),'item')}${btn('tasks','kanban',T('任務看板')+(r.rounds?.some(x=>x.status==='等待恢復')?T(' · 中斷'):''),'item')}${btn('library','database',T('記憶中心')+(state.pending?.length?' · '+state.pending.length+T(' 待確認'):''),'item')}${btn('ideas','box',T('想法收藏')+(state.ideas?.length?' · '+state.ideas.length:''),'item')}${btn('memory','users',T('角色記憶'),'item')}${btn('config','terminal',T('協作成員'),'item')}${btn('apis','zap',T('CLI 與 API')+(state.use==='cli'?T(' · 只用 CLI'):state.use==='api'?T(' · 只用 API'):''),'item')}${btn('export','file-text',T('匯出對話'),'item')}</div>
 <div id="profile" class="line">${avatar('user')}<div>你<br><small><i class="dot"></i>在線</small></div>${btn('help','settings')}</div>`
 el('channel').innerHTML=btn('home','folder',p.name,'crumb')+' / <span>'+h(r.name)+'</span>'+btn('search','search')+btn('team','users',T('團隊'))
 el('modelQuick').innerHTML=btn('model:'+(r.on?'boss':r.players[0]),'chevron-down',r.on?(state.manager.model||names[state.manager.boss])+' · '+(state.manager.profile?.effort||T('預設')):T('模型與投入程度'),'',!!state.active||!!state.review).replace('<button','<button type="button"')
 $('section').classList.toggle('empty',!r.history.length)
 const blocked=r.rounds?.at(-1)?.status==='等待恢復'
 const waiting=job?.waiting||[]
 const done=r.jobs.filter(j=>j.status==='已完成').length
 const activeRoles=new Set((job?.tasks||[]).map(t=>t.role))
 el('team').innerHTML=L`<div class="bar">主管 ${btn('toggle','',r.on?'ON':'OFF','switch '+(r.on?'on':''),!!job)}${btn('team','x','','closeTeam').replace('title="team"',T('title="收起團隊" aria-label="收起團隊"'))}</div>
 <div class="member">${avatar('boss')}<div><select id="boss" aria-label="主管使用的模型" ${job?'disabled':''}>${options(bossIds(),state.manager.boss)}</select><small>${activeRoles.has('boss')?T('協調中'):T('全域主管 · 跨專案記憶')}</small></div></div>
 ${btn('model','settings',modelSummary(state.manager.profile||state.manager),'small',!!job)}
 <hr><h4>協作成員 · ${r.players.length} ${btn('config','settings')}</h4>
 ${r.players.map(x=>`<div class="member ${x}">${avatar(x)}<div><b class="name" title="${h(names[x])}">${h(names[x])}</b><small>${members.includes(x)?'':h(providerName(roster[x].provider))+' · '}<i class="dot"></i>${activeRoles.has(x)?T('回覆中'):waiting.includes(x)?T('等待回覆'):!allowed(roster[x].provider)&&job?.mode!=='demo'?T('來源已關閉'):!state.installed[roster[x].provider]&&job?.mode!=='demo'?T('未偵測到'):tr(r.jobs.findLast(j=>j.role===x)?.status)||T('待命')}</small></div>${btn('model:'+x,'settings','','',!!job).replace('title="model:'+x+'"','title="'+h(modelSummary(r.models?.[x]))+'"')}</div>`).join('')}
 <hr><h4>發言進度 <span>${r.jobs.length?T('已用 ')+r.jobs.length+'/'+roundLimit+' · ':''}已回覆 ${done} 次</span></h4>
 <div class="jobs">
 ${r.jobs.length?r.jobs.map(j=>`<p class="${j.status==='工作中'?'working':j.status==='失敗'?'failed':j.status==='已取消'?'cancelled':''}">${icon(j.status==='已完成'?'check':'activity')}<span>${h(stepTitle(j))}${j.retryOf?T(' · 重試'):''}</span><small>${j.status==='工作中'?T('回覆中'):tr(j.status)}</small>${j.status==='工作中'&&job?.roundId?'<button type="button" class="miniCancel" data-cancel-task="'+h(j.id)+'" data-round-id="'+h(job.roundId)+T('" title="取消這項工作" aria-label="取消 ')+h(names[j.role])+T(' 的工作">')+icon('x')+'</button>':''}</p>`).join(''):T('<p>等待新任務</p>')}
 ${waiting.map(id=>L`<p class="pending">${icon('messages-square')}${h(names[id])}<small>等待回覆</small></p>`).join('')}</div>
 <div class="actions">${btn('pause',job?.paused?'play':'pause',job?.paused?T('繼續'):T('暫停'),'',!job)}${btn('stop','square',T('停止'),'',!job)}</div>`
 paintMembers(el('team'))
 el('boss').onchange=e=>config({boss:e.target.value,model:''})
 const other=state.active&&!job
 el('hint').innerHTML=other?T('其他頻道正在討論 ')+btn('room:'+state.active.room,'',T('查看')):job?progressHint():''
 el('notice').textContent=job?(job.mode==='demo'?T('離線示範 · 不使用額度'):T('插話會結束本輪，再開始新一輪')):isParallel(room)?T('平行協作（同批最多 2 位）· 每輪最多 6 次呼叫'):T('真實 CLI · 依序協作 · 每輪最多 6 次呼叫')
 if(blocked&&!other)el('hint').innerHTML=T('上輪工作中斷 ')+btn('tasks','',T('處理中斷'))
 else if(!state.active&&!other&&r.rounds?.at(-1)?.status==='待驗收')el('hint').innerHTML=T('回覆已收齊 ')+btn('tasks','',T('查看與驗收'))
 else if(!state.active&&!other&&r.rounds?.at(-1)?.status==='未完整'){
  const last=r.rounds.at(-1),remaining=Math.max(0,roundLimit-last.steps.length)
  el('hint').innerHTML=T('本輪未完整 · 剩餘 ')+remaining+T(' 次呼叫 ')+btn('tasks','',T('查看與重試'))
 }
 el('demo').disabled=!connected||!!state.active||blocked;drawDispatchMode();updateSend()
 if(state.review){
  const v=state.review
  const source=state.projects.flatMap(x=>x.rooms).find(x=>x.id===v.room)
  const display=source?.members.find(m=>m.id===v.agent)?.name||defaultNames[v.agent]||T('成員')
  const progress=h(display)+' · '+(v.step===1?T('修改'):T('審查'))+' '+v.step+'/'+v.limit
  el('hint').innerHTML=progress+btn('abortReview:'+v.id,'square',T('中止'))
  if(el('reviewProgress'))el('reviewProgress').innerHTML=el('hint').innerHTML
  el('demo').disabled=el('send').disabled=true
 }
 feed()
}
const transcript=el('feed'),readingPositions=new Map()
let view=null
function showLatest(){
 const pos=readingPositions.get(room)
 const hidden=!pos||!!view?.query||!view?.count
 el('readingBar').hidden=hidden
 if(hidden)return
 const count=view.count-pos.seen
 const label=count>0?count+T(' 則新訊息'):T('回到最新')
 const span=$('#latest span')
 if(span.textContent!==label)span.textContent=label
 el('latest').setAttribute('aria-label',count>0?label+T('，回到最新'):label)
}
let feedShape=null
function rememberReading(){
 if(!view||view.query||!view.count||view.id!==room||!transcript.clientHeight)return
 const {clientWidth:w,clientHeight:tall,scrollHeight:full}=transcript,last=feedShape
 // A resize or growing content also fires scroll events. Only a move up is the reader's choice.
 if(!readingPositions.has(room)&&last?.id===room&&(last.w!==w||last.tall!==tall||(last.full!==full&&transcript.scrollTop>=last.top)))transcript.scrollTop=full
 const top=transcript.scrollTop
 feedShape={id:room,w,tall,full,top}
 if(transcript.scrollHeight-top-transcript.clientHeight<36){
  readingPositions.delete(room)
 }else{
  // Store the first visible message and its offset, so line wrapping can change.
  const items=transcript.children
  let lo=0,hi=items.length-1
  const y=top+transcript.offsetTop
  while(lo<hi){
   const mid=(lo+hi)>>1
   if(items[mid].offsetTop+items[mid].offsetHeight<=y)lo=mid+1
   else hi=mid
  }
  const seen=readingPositions.get(room)?.seen??view.count
  readingPositions.set(room,{index:lo,offset:y-items[lo].offsetTop,seen})
 }
 showLatest()
}
function restoreReading(){
 const pos=readingPositions.get(room)
 const item=pos&&transcript.children[pos.index]
 if(!item)transcript.scrollTop=transcript.scrollHeight
 else transcript.scrollTop=item.offsetTop-transcript.offsetTop+Math.min(pos.offset,item.offsetHeight-1)
}
function drawPreview(){
 const current=state?.active
 let box=el('livePreview')
 const tasks=connected&&current?.room===room&&!view?.query?(current.tasks||[]).filter(t=>names[t.role]):[]
 const waiting=connected&&current?.room===room&&!view?.query?(current.waiting||[]).filter(id=>names[id]):[]
 if(!tasks.length&&!waiting.length){
  box?.remove()
  return
 }
 if(!box){
  box=document.createElement('div')
  box.id='livePreview'
  box.className='livePreviewList'
  transcript.append(box)
 }
 box.classList.toggle('besideRow',current?.resolvedCollab==='compare'&&tasks.every(t=>t.role!=='boss'))
 const existing=new Map([...box.querySelectorAll('.liveTask[data-step-id]')].map(n=>[n.dataset.stepId,n]))
 const keep=new Set(tasks.map(t=>t.id))
 for(const [id,node] of existing)if(!keep.has(id))node.remove()
 let waitNode=el('liveWaiting')
 for(const task of tasks){
  const step=r.jobs.find(j=>j.id===task.id)
  const label=step?stepTitle(step):names[task.role]
  let card=existing.get(task.id)
  if(!card){
   card=document.createElement('div')
   card.className='liveTask '+task.role
   card.dataset.stepId=task.id
   card.innerHTML=avatar(task.role)+'<div><div class="liveTaskHead"><b class="name">'+h(label)+'</b>'+(step?.retryOf?T('<span class="badge retryTag">重試</span>'):'')+'<span class="badge liveState"></span><button type="button" class="cancelTaskBtn" data-cancel-task="'+h(task.id)+'" data-round-id="'+h(current.roundId)+T('" title="取消這項工作" aria-label="取消 ')+h(names[task.role])+T(' 的工作">')+icon('x')+T('<span>取消</span></button></div><p class="livePreviewText"></p></div>')
   paintMembers(card)
  }else{
   card.querySelector('.name').textContent=label
   const cancelBtn=card.querySelector('.cancelTaskBtn')
   cancelBtn.dataset.roundId=current.roundId
  }
  const stateLabel=current.paused?T('已暫停'):task.preview?T('回覆中'):T('等待回覆')
  card.querySelector('.liveState').textContent=stateLabel
  card.querySelector('.cancelTaskBtn').disabled=cancellingTasks.has(task.id)
  const textNode=card.querySelector('.livePreviewText')
  textNode.textContent=task.preview||(current.paused?T('已暫停派工，等待繼續…'):T('正在等待模型回覆…'))
  textNode.classList.toggle('streaming',!!task.preview&&!current.paused)
  if(waitNode)box.insertBefore(card,waitNode)
  else box.append(card)
 }
 if(waiting.length){
  if(!waitNode){
   waitNode=document.createElement('div')
   waitNode.id='liveWaiting'
   waitNode.className='liveWaiting'
   box.append(waitNode)
  }
  waitNode.innerHTML=icon('messages-square')+T('<span>待派工：')+waiting.map(id=>h(names[id])).join(T('、'))+'</span>'
 }else{
  waitNode?.remove()
 }
 if(!readingPositions.has(room))transcript.scrollTop=transcript.scrollHeight
}
// Independent answers of one round share a row. Late answers join the row already on the page.
function layBeside(){
 for(const node of transcript.querySelectorAll(':scope > article.beside')){
  let row=[...transcript.querySelectorAll(':scope > .besideRow')].findLast(x=>x.dataset.row===node.dataset.round)
  if(!row){
   row=document.createElement('div')
   row.className='besideRow'
   row.dataset.row=node.dataset.round
   node.before(row)
  }
  node.style.order=r.players.indexOf(node.dataset.who)
  row.append(node)
 }
}
// First-run check. Shown on an empty conversation only while something needs attention.
const setup={
 codex:'https://learn.chatgpt.com/docs/codex/cli',
 claude:'https://code.claude.com/docs/en/setup',
 agy:'https://antigravity.google/docs/cli/install/'
}
const healthText={ready:T('可以使用'),login:T('需要登入'),missing:T('尚未安裝'),unknown:T('無法確認登入狀態')}
let healthNow=null,healthBusy=false
function healthList(){
 return '<div class="healthList">'+members.map(id=>{
  const s=healthNow[id],open=state.setups?.[id],step=s==='missing'?'install':'login'
  return '<div class="healthRow '+s+'">'+avatar(id)+'<div><b>'+defaultNames[id]+'</b><small>'+healthText[s]+'</small>'+(open?'<small role="status">'+(open==='install'?T('安裝視窗已開啟，完成後會自動重新檢查。'):T('登入視窗已開啟，完成後會自動重新檢查。'))+'</small>':'')+(s==='ready'?'':'<div class="healthDo"><button type="button" data-setup="'+id+'" data-step="'+step+'" '+(open?'disabled':'')+' aria-label="'+(step==='install'?T('安裝'):T('登入'))+' '+defaultNames[id]+'">'+(step==='install'?T('安裝'):T('登入'))+'</button><a href="'+setup[id]+T('" target="_blank" rel="noreferrer">官方說明</a>')+'</div>')+'</div></div>'
 }).join('')+'</div>'
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-setup]')
 if(!b)return
 b.disabled=true
 if(await cmd('setupCli',{provider:b.dataset.setup,step:b.dataset.step})===undefined)b.disabled=false
})
// The list is drawn on an empty conversation and in the CLI and API window.
let setupsSeen='{}'
function setupsChanged(){
 const now=JSON.stringify(state.setups||{}),before=setupsSeen
 if(now===before)return
 setupsSeen=now
 if(healthNow)drawHealth()
 // A window closed: the server has already checked again.
 if(Object.keys(JSON.parse(before)).some(id=>!state.setups?.[id]))checkHealth()
}
function drawHealth(){
 const list=el('cliList')
 if(list&&healthNow)list.innerHTML=healthList()+(members.every(id=>healthNow[id]==='ready')?'':T('<small>按「安裝」會開啟視窗，用 Windows 內建的 winget 下載官方套件。按「登入」會開啟該 CLI 自己的登入流程。404Human 不會讀取或保存你的帳號與密碼。</small>'))
 const box=el('health')
 if(!box)return
 const ready=healthNow?(state.use==='api'?0:members.filter(id=>healthNow[id]==='ready').length)+(state.use==='cli'?0:apiReady().length):3
 box.hidden=!healthNow||ready>=3
 if(box.hidden)return
 box.innerHTML='<b>'+(ready>=2?T('已有 ')+ready+T(' 個模型可用，可以直接開始。'):ready?T('目前只有 1 個模型可用，對照至少需要 2 個。'):T('先準備好至少 2 個模型。'))+'</b>'+healthList()+T('<small>按「安裝」會開啟視窗，用 Windows 內建的 winget 下載官方套件。按「登入」會開啟該 CLI 自己的登入流程。404Human 不會讀取或保存你的帳號與密碼。</small><button type="button" id="healthAgain">重新檢查</button>')+btn('newApi','plus',T('改用 API'))
 el('healthAgain').onclick=()=>checkHealth(true)
}
async function checkHealth(refresh=false){
 if(healthBusy)return
 healthBusy=true
 if(refresh&&el('healthAgain')){el('healthAgain').disabled=true;el('healthAgain').textContent=T('檢查中…')}
 try{const data=await cmd('health',{refresh});if(data){healthNow=JSON.parse(data);drawHealth()}}
 finally{healthBusy=false}
}
function feed(){
 drawReply()
 const query=$('#find input').value.trim().toLowerCase(),count=r.history.length
 const key=JSON.stringify([room,count,query,...(count?[]:[r.on,r.players,state.manager.boss])])
 if(stamp===key)return drawPreview()
 el('livePreview')?.remove()
 stamp=key
 const append=view?.id===room&&view.query===query&&view.count>0&&view.count<count
 const first=append?view.count:0
 view={id:room,count,query}
 const steps=new Map()
 for(let i=(r.rounds?.length||0)-1;i>=0;i--){
  const round=r.rounds[i]
  for(const step of round.steps)steps.set(step.id,step)
  if(round.position<first)break
 }
 const label=m=>phase(steps.get(m.step))
 const solo=new Map()
 if(!query)for(const round of r.rounds||[])if(round.resolvedCollab==='compare'&&round.position>=first-12)for(const s of round.steps)if(s.kind===s.role)solo.set(s.id,round.id)
 const beside=m=>solo.has(m.step)?' beside" data-round="'+solo.get(m.step)+'" data-who="'+m.who:''
 const parts=[]
 for(let position=first;position<count;position++){
  const m=r.history[position]
  if(query&&!(names[m.who]+shownText(m)).toLowerCase().includes(query))continue
  parts.push(L`<article data-position="${position}" class="${m.who}${beside(m)}${label(m)===T('本輪結論')?' conclusion':label(m)===T('補充')?' supplement':''}">${avatar(m.who)}<div><b class="name">${names[m.who]}${label(m)?' · '+label(m):''}</b>${m.who==='boss'?'<span class="badge">'+names[m.via]+'</span>':''}${m.mode==='demo'?T('<span class="badge">示範</span>'):''}<time>${new Date(m.time).toLocaleTimeString(locale,{hour12:false,hour:'2-digit',minute:'2-digit'})}</time><span class="messageActions"><button type="button" class="replyAction" data-reply="${position}">回覆</button><button type="button" class="replyAction" data-branch="${position}" title="從這則訊息建立分支">分支</button>${m.who==="user"&&m.mode==="live"?'<button type="button" class="replyAction" data-edit="'+position+T('" title="編輯並重新生成">編輯</button>'):""}${['user','system'].includes(m.who)?'':'<button type="button" class="replyAction" data-keep="'+position+T('" title="收藏這則訊息，或先選取其中一段再按">收藏</button>')}</span>${replyLink(m.replyTo)}${(m.attachments||[]).map(f=>'<small class="sentFile">'+icon(f.type==='text'?'file-text':'box')+h(f.name)+'</small>').join('')}${renderMessage(shownText(m),mentionRE)}${branchLink(position)}${m.refs?.length?btn('refs:'+position,'database',T('已載入 ')+m.refs.length+T(' 筆記憶'),'citations'):''}</div></article>`)
 }
 if(append){
  if(parts.length){
   if(query&&!transcript.querySelector('article'))transcript.textContent=''
   transcript.insertAdjacentHTML('beforeend',parts.join(''))
  }
 }
 else transcript.innerHTML=count||query?parts.join('')||L`<div class="emptyState" role="status">${icon('search')}<h2>找不到符合的訊息</h2><p>試試其他關鍵字，或清除搜尋回到對話。</p><button type="button" id="clearSearch">清除搜尋</button></div>`:L`<div class="hero"><img src="/logo.svg" alt=""><h1>一個問題，幾種想法</h1><button class="roster" data-a="team" title="查看團隊設定"><span class="faces" aria-hidden="true">${r.players.map(avatar).join('')}</span>${r.on?names[state.manager.boss]+T(' 主管'):T('自由討論')} · ${r.players.length} 位成員${icon('chevron-down')}</button><div id="health" hidden></div>
 </div>`
 layBeside()
 window.markPoints?.()
 if(el('health')){if(healthNow)drawHealth();else checkHealth()}
 showLatest()
 paintMembers(transcript)
 if(query){if(!append)transcript.scrollTop=0}
 else if(count&&(!append||!readingPositions.has(room)))restoreReading()
 drawPreview()
}
const config=changes=>cmd('config',{on:r.on,boss:state.manager.boss,model:state.manager.model||'',players:r.players,...changes})
function submit(){
 const input=el('input'),text=input.value.trim(),id=room,attachments=[...(uploads.get(room)||[])]
 if(voice)return toast(T('請先停止語音輸入，確認文字後再送出。'))
 if(reading.has(id))return toast(T('附件處理中'))
 if(!text&&attachments.length)return toast(T('請輸入希望 AI 如何處理附件。'))
 if(!text||el('send').disabled||sending.has(id))return
 const replyTo=replyDrafts.get(id),collab=getCollab(id),parallel=sendParallel(id),web=useWeb(id),lens=useLens(id)&&!isProbe()
 const send=async()=>{
  if(!connected||room!==id||sending.has(id)||voice||reading.has(id))return
  sending.add(id);updateSend()
  try{
   const payload={text,mode:'live',attachments,replyTo,collab,...(web?{web:true}:{}),...(lens?{lens:true}:{}),...(parallel!==undefined?{parallel}:{})}
   if(await cmd('send',payload)){
    sessionStorage.live='yes'
    if(apis.length)sessionStorage.api='yes'
    if(web)sessionStorage.web='yes'
    if(replyDrafts.get(id)===replyTo)replyDrafts.delete(id)
    drawReply()
    uploads.set(id,(uploads.get(id)||[]).filter(f=>!attachments.includes(f)))
    fileErrors.delete(id)
      if(room===id&&input.value.trim()===text){input.value='';voiceUI()}
    if(drafts[id]?.trim()===text)drafts[id]=''
    drawFiles()
   }
  }finally{sending.delete(id);updateSend()}
 }
 const warning=attachments.length?T('<p>這一輪會將 ')+attachments.length+T(' 個附件提供給參與的 CLI。圖片只傳給 Codex 和 Claude Code，Antigravity 可看到群組文字。附件檔名及討論會留在本機，請確認沒有敏感內容。</p>'):''
 const apis=[...(r.on||collab==='compare'?[state.manager.boss]:[]),...usablePlayers().map(id=>roster[id].provider)].filter(isApi)
 const apiNote=apis.length?T('<p>本對話有 API 成員，費用由該 API 服務依用量計算。')+(web?T('API 成員不會搜尋網頁。'):'')+(attachments.length?T('只有標明可看圖片的 API 成員會收到圖片。'):'')+'</p>':''
 const modeNote=T('協作模式：')+collabLabels[collab]+T('。')+(collab==='compare'?T('成員會同時各自作答，再由主管使用的模型整理，每輪最多 6 次呼叫。'):parallel===true?T('本次採用平行協作（同批最多 2 位成員，每輪最多 6 次呼叫）。'):T('每輪最多 6 次呼叫。'))+(web?T('成員會使用網頁搜尋，搜尋詞會送到各 CLI 的搜尋服務。請勿在本對話放入機密。'):'')
 if(attachments.length||!sessionStorage.live||apis.length&&!sessionStorage.api||job||web&&!sessionStorage.web)modal(job?T('停止本輪並插話？'):T('開始真實協作？'),warning+T('<p>公開內容會送至參與的 CLI 所屬服務，使用現有登入及帳戶額度。主管會參考歷史與備註。')+modeNote+'</p>'+apiNote,job?T('停止並發送'):T('確認發送'),send)
 else send()
}
const actions={
 manageProject(id){
  const target=state.projects.find(x=>x.rooms[0].id===id)
  if(!target)return
  modal(target.name,'<div class="projectMenu">'+btn('renameProject:'+id,'file-text',T('重新命名'))+btn('archiveProject:'+id,'x',T('移除專案'),'danger')+'</div>')
 },
 renameProject:id=>editProject(id,false),
 restoreProject:id=>editProject(id,true),
 archiveProject(id){
  const target=state.projects.find(x=>x.rooms[0].id===id)
  if(!target)return
  modal(T('移除「')+target.name+T('」？'),T('<p>這個專案的 ')+target.rooms.length+T(' 個對話將從側欄和對話搜尋中移除。可從「已移除的專案」還原。原始檔案與全域記憶會保留。</p>')+(state.projects.length===1?T('<p>這是最後一個專案，移除後會開啟新的空白專案。</p>'):''),T('確認移除'),async()=>{
   if(await cmd('archiveProject',{id,previous:target.name}))toast(T('已移除，可從側欄還原'))
  })
 },
 archivedProjects(){
  modal(T('已移除的專案'),state.archivedProjects.map(x=>'<div class="line archivedRow"><span>'+h(x.name)+'<br><small>'+x.count+T(' 個對話</small></span>')+btn('restoreProject:'+x.id,'refresh-cw',T('還原'),'outline')+'</div>').join(''))
 },
 model:openModel,
 nav(){document.body.classList.remove('showTeam');document.body.classList.toggle(innerWidth>760?'compact':'showNav')},
 team(){document.body.classList.remove('showNav');document.body.classList.toggle('showTeam')},
 home(){modal(T('切換專案'),state.projects.map((x,i)=>btn('project:'+i,'box',x.name)).join('<br>')+'<hr>'+btn('newProject','plus',T('新增專案')))},
 project:i=>move(state.projects[i].rooms[0].id),room:move,
 newProject:()=>create(true),newRoom:()=>create(false),
 config:teamSettings,
 memory(){modal(T('角色記憶'),'<select id="role">'+options(['boss',...memberIds],'boss')+T('</select><textarea id="memo" maxlength="800" rows="6" placeholder="例如：先列出風險，再安排分工。"></textarea><small id="scope"></small>'),T('儲存'),()=>cmd('memory',{role:el('role').value,text:el('memo').value}))
 const load=()=>{
  const role=el('role').value,boss=role==='boss'
  el('memo').maxLength=boss?Math.max(4000,state.manager.note.length):800
  el('memo').value=boss?state.manager.note:r.memory[role]||''
  el('scope').textContent=boss?T('全域主管 · 所有專案共用，切換模型仍保留。主管另會搜尋跨專案公開紀錄。此處只編輯固定偏好，清空不會刪除聊天紀錄。'):T('成員備註只用於本頻道的這位成員。請勿填入密碼。')
 };el('role').onchange=load;load()},
 tasks(){showRounds()},
 export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([r.history.map(m=>new Date(m.time).toLocaleString()+' '+names[m.who]+(m.mode==='demo'?T('（示範）'):'')+'\n'+shownText(m)).join('\n\n')],{type:'text/plain'}));a.download=r.name+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)},
 search(){el('find').hidden=!el('find').hidden;$('#find input').value='';(el('find').hidden?el('input'):$('#find input')).focus();feed()},
 demo:()=>{const p=sendParallel(room);return cmd('send',{mode:'demo',collab:getCollab(room),...(p!==undefined?{parallel:p}:{})})},toggle:()=>config({on:!r.on}),pause:()=>cmd('pause'),stop:()=>cmd('stop'),
 at(){modal(T('指名發言'),[...(r.on?['boss']:[]),...usablePlayers()].map(x=>btn('mention:'+x,'at-sign',names[x])).join('<br>'))},
 mention:x=>insert('@'+names[x]+' '),idea:()=>insert(T('如何縮短 Blender 渲染時間，同時保留畫質？')),
 help(){modal(T('404Human  ·  1.15.0 測試版'),T('<p><b>對照</b>：每位成員同時各自作答，彼此看不到，最後整理共同看法、分歧、只有一人想到的重點，以及可能都漏掉的地方。</p><p><b>結論裡的「⋯」</b>：查看成員的原話、追問這一點，或收藏。追問時成員會各自表態，並說明什麼會讓他們改變看法。</p><p><b>不同視角</b>：讓成員分別以反對者、新手、務實的人作答，每輪輪換。</p><p><b>工作模式</b>：選一個資料夾，讓一位成員實際讀檔、改檔和執行指令。有風險的步驟會先問你，改動可以復原。</p><p><b>其他模式</b>：快速回答由一位成員處理；研究和創意會由主管分工；自由討論可互相回應。對照與研究可開啟聯網查證。每輪最多 6 次呼叫。</p><p>用 @ 指定成員。只指定一位時，由他直接回答。</p><p>按 Enter 發送，Shift + Enter 換行。停止會終止當前的 CLI，已送出的請求仍可能計入額度。</p><p>模型可能出錯，重要資訊請自行查證。對話存在這台電腦，提問內容會送到參與的 CLI 所屬服務。</p><p>本機服務 ')+h(location.origin)+T('<br>要備份或還原，先停止本機服務，再開啟「404Human 資料管理」。</p>')+'<label class="apiCheck"><input id="closeStops" type="checkbox" '+(state.onClose==='stay'?'':'checked')+'> '+T('關閉所有視窗後，一起停止本機服務')+'</label>'+T('<small>進行中的討論會先完成。取消勾選，服務就會留在背景。</small>')+(state.hiddenCount?T('<p>有 ')+state.hiddenCount+T(' 份被隱藏的回覆保留在這台電腦，供查明原因，可能包含草稿或私人備註。位置：程式資料夾的 data\\hidden</p>')+btn('clearHidden','x',T('刪除被隱藏的回覆'),'outline')+' ':'')+btn('shutdown','square',T('停止本機服務'),'outline'));el('closeStops').onchange=async e=>{const box=e.target;if(await cmd('setClose',{value:box.checked?'stop':'stay'})===undefined)box.checked=!box.checked}},
 clearHidden:async()=>{if(await cmd('clearHidden')){$('dialog').close();toast(T('已刪除。'))}},
 shutdown:()=>modal(T('停止本機服務？'),T('<p>所有視窗都會中斷連線，紀錄仍會保存。</p>'),T('確認停止'),async()=>{if(await cmd('shutdown'))connectionStatus(T('服務已停止。請先重新啟動 404Human，再按重新連線。'),true)}),
 close(){}
}
function editProject(id,restore){
 const target=restore?state.archivedProjects.find(x=>x.id===id):state.projects.find(x=>x.rooms[0].id===id)
 if(!target)return
 modal(restore?T('還原專案'):T('重新命名專案'),T('<label for="projectName">專案名稱</label><input id="projectName" required maxlength="30">')+(restore?T('<small>若已有同名專案，可改用新名稱還原。</small>'):''),restore?T('確認還原'):T('儲存'),async()=>{
  const name=el('projectName').value.trim()
  if(await cmd(restore?'restoreProject':'renameProject',{id,name,previous:target.name}))toast(restore?T('專案已還原'):T('已更新專案名稱'))
 })
 const field=el('projectName')
 field.value=target.name;field.select()
 field.oninput=()=>field.setCustomValidity(!field.value.trim()?T('請輸入名稱'):state.projects.some(x=>x!==target&&x.name===field.value.trim())?T('已有同名專案'):'')
 field.oninput()
}
function create(project){modal(project?T('新增專案'):T('新增對話'),T('<input id="newName" required maxlength="30" placeholder="名稱">'),T('建立'),async()=>{const id=await cmd(project?'project':'room',{name:el('newName').value});if(id)move(id)})}
function insert(t){const f=el('input');f.setRangeText(t,f.selectionStart,f.selectionEnd,'end');updateSend();f.focus()}
document.onclick=e=>{
 const button=e.target.closest('[data-a]')
 if(!button){if(e.target.closest('section')){document.body.classList.remove('showNav');if(innerWidth<=1080)document.body.classList.remove('showTeam')}return}
 const [act,value]=button.dataset.a.split(':')
 $('dialog').close();actions[act]?.(value)
}
el('write').onsubmit=e=>{e.preventDefault();submit()}
el('input').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();submit()}}
function updateSend(){
 const blocked=r?.rounds?.at(-1)?.status==='等待恢復'
 const other=state?.active&&state.active.room!==room
 const pending=!!voice||reading.has(room)||sending.has(room)
 el('send').title=!connected?T('等待本機連線'):voice?T('請先停止聽寫'):reading.has(room)?T('附件處理中'):sending.has(room)?T('正在送出'):T('傳送')
 el('attach').disabled=reading.has(room)||sending.has(room)
 el('mic').disabled=sending.has(room)
 drawDispatchMode()
 el('send').disabled=pending||!connected||!!other||blocked||!!state?.review||!el('input').value.trim()
}
el('collabBar').onclick=e=>{
 const button=e.target.closest('button[data-collab]')
 if(button&&!button.disabled&&room)chooseMode(button.dataset.collab)
}
function chooseMode(next){
 collabDrafts.set(room,next)
 saved[room]=saved.last=next
 localStorage.collab=JSON.stringify(saved)
 if(!parallelManual.has(room)){
  if((next==='research'||next==='creative')&&(r?.players?.length||0)>=2)parallelDrafts.set(room,true)
  else if(next==='free'||next==='quick'||next==='auto')parallelDrafts.set(room,false)
 }
 drawDispatchMode()
}
el('lensToggle').onclick=()=>{
 lensDrafts.set(room,!useLens())
 drawDispatchMode()
}
el('webToggle').onclick=()=>{
 webDrafts.set(room,!useWeb())
 drawDispatchMode()
}
el('dispatchMode').onclick=e=>{
 const button=e.target.closest('button[data-parallel]')
 if(!button||button.disabled||!room)return
 parallelManual.set(room,true)
 parallelDrafts.set(room,button.dataset.parallel==='true')
 drawDispatchMode()
}
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-cancel-task]')
 if(!button||button.disabled)return
 const stepId=button.dataset.cancelTask,roundId=button.dataset.roundId
 if(!stepId||!roundId||cancellingTasks.has(stepId))return
 cancellingTasks.add(stepId)
 button.disabled=true
 try{
  await cmd('cancelTask',{roundId,stepId})
 }finally{
  cancellingTasks.delete(stepId)
  if(button.isConnected)button.disabled=false
 }
})
el('input').oninput=()=>{if(!voice&&!el('speechStatus').hidden)voiceUI();else updateSend()}
el('attach').innerHTML=icon('plus')
el('demo').insertAdjacentHTML('afterbegin',icon('play'))
$('#find input').oninput=feed
$('#find input').onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();actions.search()}}
transcript.addEventListener('click',e=>{
 if(e.target.closest('#clearSearch')){const field=$('#find input');field.value='';field.focus();feed()}
})
el('at').innerHTML=icon('at-sign');el('send').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>';el('navToggle').innerHTML=icon('panel-left')
let opened=false,stream,retryTimer,connectTimer,attempts=0
function connectionStatus(message,stopped=false){
 el('livePreview')?.remove()
 connected=false
 clearTimeout(retryTimer);clearTimeout(connectTimer)
 stream?.close();stream=null
 el('link').textContent=stopped?T('已停止'):T('連線中斷')
 el('link').className='lost'
 el('connection').hidden=false
 el('connectionText').textContent=message
 el('retry').disabled=false
 el('retry').textContent=T('重新連線')
 el('demo').disabled=true
 el('send').disabled=true
 drawDispatchMode()
 if(!state){
  el('loadingTitle').textContent=stopped?T('本機服務已停止'):T('尚未連上 404Human')
  el('loadingText').textContent=T('請確認本機服務已啟動。')
 }
 if(!stopped){
  const delay=Math.min(30000,2000*2**Math.min(attempts++,4))
  retryTimer=setTimeout(connect,delay)
 }
}
// Lets the service know that this window is going away. A reload connects again in time.
addEventListener('pagehide',()=>{fetch('/command',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:'{"action":"leaving"}'}).catch(()=>{})})
function connect(){
 clearTimeout(retryTimer);clearTimeout(connectTimer)
 stream?.close()
 el('link').textContent=attempts?T('重新連線中'):T('連線中')
 el('link').className=''
 el('retry').disabled=true
 el('retry').textContent=T('連線中…')
 if(!el('connection').hidden)el('connectionText').textContent=state?T('正在重新連線，草稿仍在此視窗。'):T('正在重新連接本機服務…')
 const failed=()=>connectionStatus(state?T('連線中斷，正在自動重試。草稿仍在此視窗，請勿重新整理。'):T('連線失敗，正在自動重試。'))
 try{stream=new EventSource('/events')}catch{return failed()}
 const source=stream
 connectTimer=setTimeout(()=>{if(stream===source&&!connected)failed()},12000)
 source.onerror=()=>{if(stream===source)failed()}
 source.addEventListener('preview',e=>{
  if(stream!==source||!connected||!state?.active)return
  const update=JSON.parse(e.data)
  if(update.room!==state.active.room||typeof update.text!=='string')return
  const task=state.active.tasks?.find(t=>t.id===update.id&&t.role===update.role)
  if(!task)return
  task.preview=update.text
  if(state.active.tasks[0]?.id===task.id)state.active.preview=update.text
  drawPreview()
 })
 source.addEventListener('work',e=>{if(stream===source&&connected)workLive(JSON.parse(e.data))})
 source.onmessage=e=>{
  if(stream!==source)return
  let next
  try{
   next=JSON.parse(e.data)
   if(!next?.projects?.[0]?.rooms?.length||!next.manager)throw Error()
  }catch{return connectionStatus(T('無法讀取最新資料，正在自動重試。'))}
  clearTimeout(connectTimer)
  const restored=!connected&&!!state
  if(restored){view=null;stamp=''}
  if(next.lang!==lang&&(switching||!unsavedWork()))return switchPage()
  connected=true;attempts=0;state=next
  setupsChanged()
  devChanged()
  workChanged()
  openPendingBranch()
  document.body.classList.remove('initializing')
  el('input').disabled=false;el('navToggle').disabled=false
  el('connection').hidden=true
  if(!connected||el('link').className!=='ok')el('link').textContent=T('本機已連線')
  el('link').className='ok'
  if(!opened){opened=true;if(!el('input').value&&drafts[room])el('input').value=drafts[room];delete sessionStorage.drafts}
  render()
  if(restored){
   el('link').textContent=T('已重新連線')
   setTimeout(()=>{if(stream===source&&connected)el('link').textContent=T('本機已連線')},3000)
  }
 }
}
el('retry').onclick=connect
// The page is drawn once in one language, so a change reloads it. Unsent text is carried over.
var switching=false
const unsavedWork=()=>[...uploads.values()].some(x=>x.length)||localEditors.size>0
function switchPage(){
 if(room)drafts[room]=el('input').value
 try{sessionStorage.drafts=JSON.stringify(drafts)}catch{}
 stream?.close();stream=null
 location.reload()
}
el('lang').value=lang
el('lang').onchange=()=>{
 const next=el('lang').value
 el('lang').value=lang
 const change=async()=>{switching=true;if(await cmd('setLang',{lang:next})===undefined)switching=false}
 if(unsavedWork())modal(T('切換語言？'),T('<p>頁面會重新載入。已加入的附件，以及專案檔案的草稿與授權會清除。輸入框的文字會保留。</p>'),T('切換'),change)
 else change()
}
// The first update needs every script on the page, and those after this one may still be loading.
document.addEventListener('DOMContentLoaded',()=>connect())

const kinds=['核心','偏好','專案','經驗','事件','工作']
const kindOptions=kinds.map(k=>'<option value="'+k+'">'+tr(k)+'</option>').join('')
function readerInfo(id){
 if(members.includes(id))return {name:defaultNames[id],details:T('預設成員 · 所有專案')}
 const matches=[]
 for(const project of state.projects)for(const channel of project.rooms){
  const member=channel.members?.find(m=>m.id===id)
  if(member)matches.push({member,path:project.name+' / '+channel.name,local:channel.id===room})
 }
 const primary=matches.find(x=>x.local)||matches[0]
 if(!primary)return {name:T('未顯示的成員 · ')+String(id).slice(-6),details:T('可能來自已封存專案，保留勾選可維持授權')}
 const {name,provider}=primary.member
 const paths=matches.map(x=>x.path+(x.member.name!==name?T('（')+x.member.name+T('）'):''))
 return {name,details:providerName(provider)+' · '+paths.join(T('、')),scope:primary.path}
}
function readerSummary(readers){
 if(!readers.length)return T('僅主管')
 return T('主管與 ')+readers.map(id=>{
  const info=readerInfo(id)
  return h(info.name+(info.scope?T('（')+info.scope+T('）'):''))
 }).join(T('、'))
}
function noteList(){
 const q=el('noteQuery').value.toLowerCase(),kind=el('noteType').value
 const visible=state.notes.filter(n=>!!n.archived===el('archived').checked&&(!kind||n.category===kind)&&(n.source+n.body).toLowerCase().includes(q))
 el('noteList').innerHTML=visible.map(n=>`<div class="entry">
 <div class="line"><b class="green">${tr(n.category)}</b>${n.locked?T('已鎖定'):''}<small>${h(n.source)}</small></div>
 <p class="copy">${h(n.body)}</p>
 <small>${readerSummary(n.readers)} · ${new Date(n.updated).toLocaleDateString(locale)}</small>
 <div>${n.origin?btn('origin:'+n.id,'',T('查看來源')):''}${n.archived?'':btn('editNote:'+n.id,'',T('編輯'),'',n.locked)+btn('lock:'+n.id,'',n.locked?T('解鎖'):T('鎖定'))}${btn('archive:'+n.id,'',n.archived?T('還原'):T('封存'),'',n.locked)}${btn('versions:'+n.id,'',T('版本 ')+n.version)}${n.archived?btn('purge:'+n.id,'',T('永久刪除'),'danger'):''}</div></div>`).join('')||T('<p>這裡還沒有符合條件的記憶。</p>')
}
async function saveNote(op,n,params={}){
 const next=await cmd('note',{op,id:n?.id,version:n?.version,...params})
 if(next){state.notes=JSON.parse(next);actions.library()}
}
const findNote=id=>state.notes.find(n=>n.id===id)
Object.assign(actions,{
 library(){
  modal(T('記憶中心'),T('<div class="line"><input id="noteQuery" placeholder="搜尋記憶或來源"><select id="noteType"><option value="">所有分類</option>')+kindOptions+T('</select></div><div class="line"><label><input type="checkbox" id="archived">已封存</label>')+btn('editNote','plus',T('新增記憶'),'primary')+T('</div><small>全域主管可跨專案使用。核心及鎖定記憶優先載入。</small><div id="proposals"></div><div id="noteList"></div>'))
  showPending();el('noteQuery').oninput=el('noteType').onchange=el('archived').onchange=noteList
  noteList()
 },
 editNote(id){
  const n=findNote(id),scope=room,revision=r.memberRevision??0
  const readers=n?.readers||[]
  const rows=[...new Set([...readers,...memberIds])].map(key=>{
   const {name,details}=readerInfo(key)
   const external=!memberIds.includes(key)
   return '<label class="readerChoice"><input type="checkbox" name="reader" value="'+h(key)+'" '+(readers.includes(key)?'checked':'')+'><span><b>'+h(name)+'</b>'+(external?T('<em>其他對話</em>'):'')+'<small>'+h(details)+'</small></span></label>'
  }).join('')
  modal(n?T('編輯記憶'):T('新增記憶'),T('<select id="kind" aria-label="記憶分類">')+kindOptions+T('</select><textarea id="noteBody" rows="4" required maxlength="600" aria-label="記憶內容" placeholder="例如：專案報告請先列出測試結果。"></textarea><b>允許哪些成員一同讀取？</b><small>主管可讀取。勾選後，同一身分在其他分支也可使用。取消勾選並儲存即可撤回。</small><div id="readerChoices">')+rows+'</div><small id="readerStatus" role="status"></small><small class="teamError" role="alert"></small>',T('儲存記憶'),()=>{})
  el('kind').value=n?.category||'偏好'
  el('noteBody').value=n?.body||''
  const form=el('confirm'),submit=form.querySelector('.primary')
  const checked=()=>[...form.querySelectorAll('[name=reader]:checked')].map(x=>x.value)
  const update=()=>{
   const ids=checked(),removed=readers.filter(key=>!ids.includes(key))
   el('readerStatus').textContent=(ids.length?T('主管與 ')+ids.length+T(' 位成員可讀取'):T('僅主管可讀取'))+(removed.length?T(' · 將撤回 ')+removed.map(key=>readerInfo(key).name).join(T('、'))+T(' 的權限'):'')
  }
  form.onchange=update
  update()
  form.onsubmit=async e=>{
   e.preventDefault()
   if(submit.disabled||room!==scope)return
   const body={action:'note',op:'save',room:scope,id:n?.id,version:n?.version,memberRevision:revision,category:el('kind').value,body:el('noteBody').value,readers:checked()}
   const fields=[...form.querySelectorAll('input,select,textarea,button')]
   fields.forEach(x=>x.disabled=true)
   try{
    const response=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    const result=await response.text()
    if(!response.ok)throw Error(result)
    if(room===scope&&form.isConnected&&$('dialog').open){
     state.notes=JSON.parse(result)
     $('dialog').close()
     actions.library()
    }
   }catch(err){
    form.querySelector('[role=alert]').textContent=err instanceof TypeError?T('無法確認結果，請重新開啟記憶中心檢查。'):tr(err.message)
   }finally{fields.forEach(x=>x.disabled=false)}
  }
 },
 lock:id=>saveNote('lock',findNote(id)),
 archive:id=>saveNote('archive',findNote(id))
})

function showPending(){
 const items=state.pending||[]
 el('proposals').innerHTML=items.length?T('<h4>待確認 · ')+items.length+'</h4>'+items.map(n=>`<div class="entry proposal">
 <b>${tr(n.category)} · ${tr(n.reason)}</b>
 <p class="copy">${h(n.body)}</p>
 <small>${h(n.source)} · ${new Date(n.stamp).toLocaleString(locale)}</small>
 <div>${btn('origin:'+n.id,'',T('查看來源'))}${btn('accept:'+n.id,'check',T('接受為新記憶'))}${btn('dismiss:'+n.id,'',T('略過'))}${btn('resolve:'+n.id,'',T('比較並取代'))}</div></div>`).join('')+T('<small>確認後只提供給主管，既有記憶不會被覆寫。選擇取代會同時封存指定的舊記憶。</small>'):''
}
async function review(id,op,target){
 const result=await cmd('review',{id,op,target})
 if(result){Object.assign(state,JSON.parse(result));actions.library()}
}
Object.assign(actions,{
 accept:id=>review(id,'accept'),
 dismiss:id=>review(id,'dismiss'),
 origin(id){
  const ref=findNote(id)?.origin||state.pending.find(x=>x.id===id)
  const originRoom=state.projects.flatMap(x=>x.rooms).find(x=>x.id===ref?.room)
  const message=originRoom?.history[ref?.position]
  if(!message||message.time!==ref.stamp||message.who!=='user')return toast(T('找不到原始訊息'))
  modal(T('記憶來源'),'<small>'+h(new Date(message.time).toLocaleString(locale))+T(' · 使用者</small><p class="copy">')+h(message.text)+'</p>'+btn('library','database',T('回到記憶中心')))
 }
})


function resultCards(items){
 return items.map(hit=>{
  const channel=state.projects.flatMap(project=>project.rooms).find(item=>item.id===hit.room)
  const author=channel?.members?.find(m=>m.id===hit.who)?.name||defaultNames[hit.who]||T('其他成員')
  const label=hit.id?tr(hit.category)+' · v'+hit.version:T('公開紀錄 · ')+author
  return `<div class="entry"><b class="green">${h(label)}</b>
   <div class="small">${h(hit.source)} · ${new Date(hit.time).toLocaleString(locale)}</div>
   <p class="copy">${h(hit.excerpt)}</p></div>`
 }).join('')
}
Object.assign(actions,{
 refs(pos){
  const items=r.history[pos].refs.map(ref=>{
   const n=ref.id&&findNote(ref.id)
   const m=ref.room&&state.projects.flatMap(x=>x.rooms).find(x=>x.id===ref.room)?.history[ref.pos]
   const excerpt=ref.id?(n&&!n.archived&&n.version===ref.version?n.body:T('原始版本已變更或封存。')):
    m?.time===ref.time?m.text.slice(ref.start,ref.start+400):T('原始訊息已變更。')
   return {...ref,excerpt}
  })
  modal(T('本次載入的記憶'),T('<small>這些資料曾送給此角色參考，不代表模型採用了每一筆。近期對話與私人備註另計。</small>')+resultCards(items))
 },
 lookup(){
  modal(T('跨專案搜尋'),T('<form id="lookup"><input type="search" id="terms" maxlength="200" placeholder="搜尋記憶與公開對話" required><button class="primary">搜尋</button></form><small>包含未封存的記憶與真實聊天，不含離線示範。最多顯示 40 筆。</small><div id="hits"></div>'))
  el('terms').focus()
  el('lookup').onsubmit=async e=>{
   e.preventDefault()
   const target=el('hits'),query=el('terms').value.trim()
   const raw=await cmd('lookup',{query})
   if(raw&&target.isConnected&&el('terms').value.trim()===query){
    target.innerHTML=resultCards(JSON.parse(raw))||T('<p>找不到符合的紀錄。</p>')
   }
  }
 }
})


function changedText(before,after){
 const a=Array.from(before),b=Array.from(after)
 let start=0,end=0
 while(start<a.length&&a[start]===b[start])start++
 while(end<Math.min(a.length,b.length)-start&&a[a.length-end-1]===b[b.length-end-1])end++
 const part=(v,tag)=>h(v.slice(0,start).join(''))+'<'+tag+'>'+h(v.slice(start,v.length-end).join(''))+'</'+tag+'>'+h(v.slice(v.length-end).join(''))
 return before===after?'<p class="copy">'+h(before)+'</p>':T('<p class="copy">原文　')+part(a,'del')+T('</p><p class="copy">目前　')+part(b,'ins')+'</p>'
}
function description(n){
 return h(tr(n.category))+' · '+(readerSummary(n.readers))+(n.archived?T(' · 已封存'):'')+(n.locked?T(' · 鎖定'):'')
}
Object.assign(actions,{
 async versions(id){
  const raw=await cmd('versions',{id})
  if(!raw)return
  const [current,...past]=JSON.parse(raw)
  modal(T('版本紀錄'),L`<b>目前 v${current.version} · ${description(current)}</b><p class="copy">${h(current.body)}</p>
   <small>還原會建立新版本，只保留目前和舊版都授權的成員。升級前未保存的版本無法追溯。</small>
   ${past.map(n=>`<div class="entry"><h4>v${n.version} · ${new Date(n.updated).toLocaleString(locale)}</h4>
    <small>${description(n)}</small>${changedText(n.body,current.body)}
    ${btn('restore:'+id+','+current.version+','+n.version,'',T('還原此內容'),'outline',current.locked||current.archived)}</div>`).join('')||T('<p>尚無舊版。</p>')}
   ${btn('library','database',T('回到記憶中心'))}`)
 },
 restore(value){
  const [id,version,from]=value.split(',')
  modal(T('還原至 v')+from+T('？'),T('<p>目前內容將保留為舊版。此操作不會恢復已撤銷的共享權限。</p>'),T('確認還原'),()=>saveNote('restore',{id,version:Number(version)},{from:Number(from)}))
 },
 purge(id){
  const n=findNote(id)
  if(!n?.archived)return toast(T('請重新開啟記憶中心'))
  modal(T('永久刪除記憶？'),'<p class="copy">'+h(n.body)+T('</p><p>此筆記憶、所有版本與關聯的提取紀錄將從記憶庫移除，無法復原。原始聊天及備份仍會保留，聊天仍可被搜尋。</p><input id="eraseText" required autocomplete="off" placeholder="輸入「永久刪除」" pattern="永久刪除">'),T('永久刪除'),()=>saveNote('delete',n,{confirm:'永久刪除'}))
 },
 resolve(id){
  const x=state.pending.find(n=>n.id===id)
  if(!x)return toast(T('請重新開啟記憶中心'))
  const choices=state.notes.filter(n=>!n.archived&&!n.locked).sort((a,b)=>Number(b.category===x.category)-Number(a.category===x.category))
  if(!choices.length)return modal(T('沒有可取代的記憶'),T('<p>已鎖定或已封存的項目不能被取代。</p>')+btn('library','database',T('回到記憶中心')))
  modal(T('比較並取代'),T('<small>新記憶 · ')+h(tr(x.category))+'</small><p class="copy">'+h(x.body)+T('</p><select id="previous" required><option value="">選擇要封存的舊記憶</option>')+choices.map(n=>'<option value="'+n.id+'">'+h(tr(n.category)+' · '+n.body.slice(0,40))+'</option>').join('')+T('</select><div id="comparison"></div><small>僅封存選中的記憶，新記憶預設只提供給主管。若要保留兩筆，請回到待確認區選「接受為新記憶」。</small>'),T('封存舊記憶並接受新記憶'),()=>{
   const n=choices.find(x=>x.id===el('previous').value)
   if(n)review(id,'replace',{id:n.id,version:n.version})
  })
  el('previous').onchange=e=>{
   const n=choices.find(x=>x.id===e.target.value)
   el('comparison').innerHTML=n?T('<small>舊記憶 · ')+h(n.source)+' · '+description(n)+'</small><p class="copy">'+h(n.body)+'</p>':''
  }
 }
})


function roundSettings(channel,manager){
 const parts=[
  channel.on,
  channel.players,
  manager.boss,
  manager.model||'',
  ...(manager.profile||Object.keys(channel.models||{}).length
   ?[manager.profile||null,['codex','claude','agy'].map(x=>channel.models?.[x]||null)]
   :[])
 ]
 const custom=channel.members?.filter(member=>channel.players.includes(member.id)&&member.id.startsWith('member_'))
 if(custom?.length)parts.push(custom.map(({id,provider,name,duty})=>[id,provider,name,duty,channel.models?.[id]||null]))
 return JSON.stringify(parts)
}
function showRounds(){
 const rows=[...(r.rounds||[])].reverse()
 if(!rows.length)return modal(T('任務看板'),r.jobs.map(j=>'<p>'+h(j.task)+' · '+h(tr(j.status))+'</p>').join('')||T('<p>此頻道尚無工作。</p>'))
 const latest=r.rounds.at(-1),currentSig=roundSettings(r,state.manager)
 modal(T('任務看板'),T('<small>收到回覆不代表工作已驗證。只有你確認成果後才會寫入成功經驗。</small>')+rows.map(x=>{
  const interrupted=x.status==='等待恢復',unknowns=x.steps.filter(j=>j.status==='已中斷')
  const retryInterrupted=!!x.steps.at(-1)?.retryOf
  const used=x.steps.length,remaining=Math.max(0,roundLimit-used)
  const isLatestIncomplete=x===latest&&x.status==='未完整'
  const hasAttachments=!!r.history[x.position]?.attachments?.length
  const sameSettings=x.settings===currentSig
  const retriedIds=new Set(x.steps.map(s=>s.retryOf).filter(Boolean))
  const unretried=x.steps.filter(j=>['失敗','已取消'].includes(j.status)&&!retriedIds.has(j.id))
  const stepList=x.steps.map(j=>{
   let retryUI=''
   if(isLatestIncomplete&&['失敗','已取消'].includes(j.status)){
    if(retriedIds.has(j.id))retryUI=T('<small class="retryNote">此項目已重試，請查看下方重試結果。</small>')
    else if(remaining>0&&!hasAttachments&&sameSettings)retryUI=btn('retryStep:'+x.id+','+j.id,'refresh-cw',T('重試此任務（剩餘 ')+remaining+T(' 次）'),'retryStepBtn',!!state.active||!!state.review)
   }
   return `<details><summary>${h(stepTitle(j))}${j.retryOf?T(' · 重試'):''} · ${j.status==='已完成'?T('已回覆'):tr(j.status)}${j.model?' · '+h(j.model)+(j.effort?' · '+h(j.effort):'')+(j.adjusted?T(' · 主管調整'):''):''}</summary>
  <small>${h(j.task)} · ${j.id.slice(0,8)}${j.retryOf?T(' · 重試自 ')+j.retryOf.slice(0,8):''}</small><p class="copy">${h(r.history[j.reply]?.text||T('沒有可確認的回覆'))}</p>${retryUI}</details>`
  }).join('')
  const retryBlock=isLatestIncomplete&&unretried.length?(remaining===0?T('<small class="retryBlock">本輪已達 6 次呼叫上限，無法再重試。</small>'):hasAttachments?T('<small class="retryBlock">原附件已釋放，請重新附加後另開新輪。</small>'):!sameSettings?T('<small class="retryBlock">目前團隊或模型設定與本輪不同，請先還原設定或另開新輪。</small>'):''):''
  const config=JSON.parse(x.settings)
  const custom=Array.isArray(config[4])?config[4]:config[6]||[]
  const supervisor=Array.isArray(config[4])?{model:config[3]}:config[4]||{model:config[3]}
  const previous=config[5]?.map((pref,i)=>pref?names[members[i]]+' '+modelSummary(pref):'').filter(Boolean)||[]
  for(const [,provider,name,,pref] of custom)previous.push(name+' · '+providerName(provider)+' · '+modelSummary(pref))
  const recoverUI=interrupted&&hasAttachments?T('<p>本輪附件已釋放，請結束後重新附加。</p>')+btn('endRound:'+x.id,'square',T('結束此輪')):interrupted?L`<p>原設定 · ${config[0]?T('主管開啟'):T('主管關閉')} · ${names[config[2]]} ${h(modelSummary(supervisor))} · ${config[1].map(k=>names[k]).join(T('、'))}<br>${h(previous.join(' / '))}</p>
   <small>${unknowns.length?h(unknowns.map(j=>names[j.role]||j.role).join(T('、')))+T(' 的結果未知，不會重送。')+(retryInterrupted?T('此為單項重試中斷，略過後將回到未完整狀態，不會自動派工。'):T('略過後本輪無法記為成功。')):T('已完成步驟不會重送。')}後續真實呼叫可能消耗額度。</small>
   <div>${btn((unknowns.length?'skip:':'resume:')+x.id,'play',unknowns.length?(retryInterrupted?T('略過未知重試'):T('略過未知步驟並繼續')):T('繼續未執行的步驟'),'',!!state.active)}${btn('endRound:'+x.id,'square',T('結束此輪'),'',!!state.active)}</div>`:''
  const tag=collabTag(x)
  return L`<div class="entry round"><h4>${tr(x.status)} · ${x.mode==='demo'?T('示範'):T('真實')}${tag?' · '+h(tag):''}${x.concurrency>1?T(' · 平行'):''} · ${new Date(x.started).toLocaleString(locale)}</h4>
   <div class="roundMeta">呼叫次數：已用 ${used} / ${roundLimit} 次（剩餘 ${remaining} 次）</div>
   ${x.collabReason?T('<small class="collabReason">自動選擇依據：')+h(tr(x.collabReason))+'</small>':''}
   <p class="copy">${h(r.history[x.position]?.text||'')}</p>${stepList}${retryBlock}${recoverUI}
   ${x.verdict?T('<p class="copy">驗收依據 · ')+h(x.verdict.evidence)+'</p>':''}
   ${x.status==='待驗收'?btn('verify:'+x.id,'check',T('驗收成果'),'',!!state.active):''}</div>`
 }).join(''))
}
Object.assign(actions,{
 resume:id=>cmd('recover',{id,decision:'continue'}),
 skip:id=>cmd('recover',{id,decision:'skip'}),
 endRound:id=>cmd('recover',{id,decision:'end'}),
 retryStep(value){
  const [roundId,stepId]=value.split(','),scope=room
  const round=r.rounds?.at(-1)
  if(!round||round.id!==roundId||round.status!=='未完整')return toast(T('僅能重試最近未完整的一輪。'))
  const step=round.steps.find(s=>s.id===stepId)
  if(!step||!['失敗','已取消'].includes(step.status))return toast(T('只能重試失敗或已取消的任務。'))
  if(round.steps.some(s=>s.retryOf===stepId))return toast(T('此任務已經重試，請查看最新結果。'))
  const remaining=Math.max(0,roundLimit-round.steps.length)
  if(remaining<=0)return toast(T('本輪已達呼叫上限。'))
  modal(T('確認重試任務'),
   L`<p><b>${h(stepTitle(step))}</b> · 原狀態：${h(tr(step.status))} · ${h(step.id.slice(0,8))}</p>
   <p class="copy">${h(step.task)}</p>
   <div class="roundMeta">本輪已用 ${round.steps.length} / ${roundLimit} 次呼叫，目前剩餘 ${remaining} 次（本次重試將使用 1 次，重試後剩餘 ${remaining-1} 次）。</div>
   <small>僅單獨重跑這項任務，不會重跑主管總結、不會因點名追加派工，也不會自動將整輪標記為完整。</small>
   <small>原失敗或取消紀錄會保留；若重試期間中斷，需由你手動略過或結束。</small>
   ${round.mode==='live'?T('<small>會使用現有 CLI 登入額度。</small>'):''}
   <label class="retryConfirm"><input id="retryConfirmCheck" type="checkbox" required>我已確認單獨重試此任務，並了解上述限制</label>
   <small role="alert" class="teamError"></small>
   ${btn('tasks','',T('返回看板'),'outline').replace('<button','<button type="button"')}`,
   T('確認重試'),()=>{})
  const form=el('confirm'),submit=form.querySelector('.primary'),error=form.querySelector('[role=alert]'),check=el('retryConfirmCheck')
  form.onsubmit=async e=>{
   e.preventDefault()
   if(submit.disabled||room!==scope)return
   if(!check.checked){error.textContent=T('請先勾選確認重試。');return}
   error.textContent=''
   const controls=[...form.querySelectorAll('button:enabled,input:enabled')]
   controls.forEach(n=>n.disabled=true)
   try{
    const res=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'retryTask',room:scope,roundId,stepId,confirm:true})})
    const text=await res.text()
    if(!res.ok)throw Error(text)
    if(room===scope&&form.isConnected&&$('dialog').open)$('dialog').close()
   }catch(err){
    error.textContent=err instanceof TypeError?T('連線中斷，請重新開啟任務看板確認狀態。'):tr(err.message)
   }finally{controls.forEach(n=>n.disabled=false)}
  }
 },
 verify(id){
  modal(T('驗收成果'),T('<select id="verdict"><option value="fail">未通過</option><option value="pass">已通過</option></select><label>驗收依據</label><textarea id="evidence" rows="3" required minlength="4" maxlength="400" placeholder="請填寫實際檢查結果，至少四個字元。"></textarea><div id="passed" hidden><label>主管經驗</label><textarea id="lesson" rows="3" minlength="4" maxlength="600" placeholder="哪些做法已驗證有效？"></textarea><label><input id="checked" type="checkbox">我已親自確認成果</label></div><small>僅通過時新增一筆主管專用的經驗。驗收依據會保留在任務看板。</small>'),T('提交驗收'),()=>cmd('verify',{id,result:el('verdict').value,evidence:el('evidence').value,lesson:el('lesson').value,checked:el('checked').checked}))
  el('verdict').onchange=()=>{
   const pass=el('verdict').value==='pass'
   el('passed').hidden=!pass
   el('lesson').required=el('checked').required=pass
   el('lesson').disabled=!pass
  }
 }
})

const localEditors=new Map()
const fileScope=()=>p.rooms[0].id
function fileDiff(a,b){
 const old=a.split('\n'),next=b.split('\n')
 let start=0,end=0
 while(start<old.length&&old[start]===next[start])start++
 while(end<Math.min(old.length,next.length)-start&&old[old.length-end-1]===next[next.length-end-1])end++
 const lines=(arr,tag,sign)=>arr.slice(start,arr.length-end).map((line,i)=>sign+' '+(start+i)+' │ '+line).join('\n')
 const minus=lines(old,'del','−'),plus=lines(next,'ins','+')
 return T('<small>自第 ')+(start+1)+T(' 行開始 · ')+old.length+T(' 行 → ')+next.length+T(' 行</small><pre class="delta">')+(minus?'<del>'+h(minus)+'</del>':'')+(plus?'<ins>'+h(plus)+'</ins>':'')+(!minus&&!plus?T('只有編碼或換行差異'):'')+'</pre>'
}
async function fileRequest(op,args={}){
 const project=fileScope(),editor=localEditors.get(project)
 const raw=await cmd('file',{op,token:editor?.token,...args})
 if(!raw||fileScope()!==project)return
 return JSON.parse(raw)
}
function fileEditor(){
 const scope=fileScope(),s=localEditors.get(scope)
 if(!s){
  modal(T('專案檔案'),T('<p>選擇一個本機 UTF-8 文字或程式檔，最多 256 KiB。授權限本專案、此視窗與這個檔案，30 分鐘後失效。</p><p>只有按下「同意送審」才會將選取文字交給 AI。每次寫入前，系統都會將原檔備份到本機資料庫。請勿選擇含密碼或金鑰的檔案。</p>')+btn('pickFile','folder',T('選擇檔案'),'primary'))
  return
 }
 const blocks=[]
 for(const m of r.history.slice(-60).reverse()){
  if(m.mode!=='live'||!memberIds.concat('boss').includes(m.who))continue
  for(const match of m.text.matchAll(/\x60{3}[^\n]*\n([\s\S]*?)\x60{3}/g))blocks.push({name:names[m.who]+' · '+new Date(m.time).toLocaleTimeString()+' · '+match[1].slice(0,32),text:match[1]})
 }
 modal(T('專案檔案'),'<div class="path">'+h(s.path)+'</div><div class="line">'+btn('pickFile','folder',T('換檔'))+btn('forgetFile','x',T('解除授權'))+'</div>'+
 T('<small>編輯完整檔案。從回覆匯入會取代草稿，請先確認程式碼完整。</small>')+
 (blocks.length?T('<select id="block"><option value="">從本頻道匯入程式碼區塊</option>')+blocks.map((x,i)=>'<option value="'+i+'">'+h(x.name)+'</option>').join('')+'</select>':'')+
 T('<textarea spellcheck="false" id="draft" aria-label="檔案草稿"></textarea><div class="line">')+btn('resetDraft','',T('重設草稿'))+btn('teamEdit','users',T('協作修改選取範圍'),'outline',!!state.active||!!state.review)+btn('previewFile','file-text',T('預覽變更'),'primary')+'</div>'+
 T('<h4>本機備份 · ')+s.versions.length+'</h4>'+s.versions.map(v=>'<div class="line"><small>'+new Date(v.saved).toLocaleString()+' · '+v.bytes+' B</small>'+btn('backupFile:'+v.id,'',T('預覽還原'),'outline')+'</div>').join(''))
 el('draft').value=s.draft??s.text
 el('draft').oninput=e=>s.draft=e.target.value
 if(el('block'))el('block').onchange=e=>{if(e.target.value!=='')el('draft').value=s.draft=blocks[Number(e.target.value)].text}
}
async function previewLocal(backup){
 const s=localEditors.get(fileScope())
 const diff=await fileRequest('preview',backup?{backup}:{text:s.draft??s.text})
 if(!diff)return
 modal(backup?T('預覽還原'):T('預覽變更'),'<div class="path">'+h(s.path)+'</div>'+fileDiff(diff.before,diff.after)+T('<small>寫入 ')+diff.bytes+T(' B。原始內容會先備份。其他程式若已修改檔案，這次寫入會取消。</small><div class="line">')+btn('files','',T('返回編輯'))+btn('applyFile:'+diff.ticket,'check',backup?T('確認還原'):T('確認寫入'),'primary')+'</div>')
}
Object.assign(actions,{
 files:fileEditor,
 async pickFile(){
  const next=await fileRequest('pick')
  if(!next||next.cancelled)return
  const scope=fileScope()
  if(localEditors.has(scope))void fileRequest('close')
  localEditors.set(scope,next);fileEditor()
 },
 async forgetFile(){const key=fileScope();await fileRequest('close');localEditors.delete(key);toast(T('已清除本視窗的檔案授權與草稿。'))},
 resetDraft(){const s=localEditors.get(fileScope());s.draft=s.text;fileEditor()},
 previewFile:()=>previewLocal(),backupFile:id=>previewLocal(id),
 async applyFile(ticket){
  const next=await fileRequest('apply',{ticket,confirm:true})
  if(next){localEditors.set(fileScope(),next);modal(T('已寫入並核對內容'),'<p class="copy">'+h(next.path)+T('</p><p>已新增一份本機備份。</p>')+btn('files','folder',T('回到檔案')))}
 }
})


Object.assign(actions,{
 teamEdit(){
  const scope=fileScope(),s=localEditors.get(scope),f=el('draft')
  const start=f.selectionStart,end=f.selectionEnd,selection=f.value.slice(start,end)
  const enabled=usablePlayers(),recipients={...roster},memberRevision=r.memberRevision??0,sourceRoom=room
  const provider=id=>recipients[id].provider
  const profiles=structuredClone(r.models||{})
  const label=id=>recipients[id].name+' · '+providerName(provider(id))+' · '+modelSummary(profiles[id])
  const back=msg=>modal(T('協作修改'),'<p>'+h(msg)+'</p>'+btn('files','',T('回到檔案')))
  if(new Set(enabled.map(provider)).size<2)return back(T('請先在「協作成員」啟用至少兩個不同來源的成員。'))
  if(f.value!==s.text.replaceAll('\r\n','\n'))return back(T('請先完成或重設手動草稿，再選取原檔範圍。'))
  if(!selection.trim()||selection.length>4000)return back(T('請在編輯區反白選取要修改的 1 到 4000 個字元。'))
  const choices=enabled.map(id=>'<option value="'+id+'">'+h(label(id))+'</option>').join('')
  modal(T('協作修改與交叉審查'),T('<small>請選擇不同 CLI 的成員。將傳送以下選取文字及需求，審查者也會收到修改提案。</small><pre class="delta">')+h(selection)+'</pre>'+
   T('<textarea id="changeRequest" rows="3" required maxlength="600" placeholder="說明希望如何修改這段文字"></textarea>')+
   T('<label>修改者<select id="author">')+choices+T('</select></label><label>審查者<select id="reviewer">')+choices+'</select></label>'+
   T('<label>複審者<select id="second"><option value="">不啟用</option>')+choices+'</select></label>'+
   T('<small id="callCap">最多 2 次 CLI 呼叫</small><small>使用已登入的帳戶額度。CLI 及其服務可能保留紀錄，Antigravity 會以程序參數傳入提示。請勿傳送機密。所有審查通過後仍需你驗收才會寫入。</small>')+
   T('<label><input type="checkbox" required>我確認選取範圍及接收者</label>'),T('同意送審'),async()=>{
    const team=['author','reviewer','second'].map(k=>el(k).value).filter(Boolean)
    if(room!==sourceRoom)return back(T('對話已切換，請重新選擇成員。'))
    if(new Set(team.map(provider)).size!==team.length)return back(T('修改者與審查者必須使用不同的 CLI。'))
    const request=el('changeRequest').value
    const result=fileRequest('collaborate',{start,end,selection,team,memberRevision,expectedModels:team.map(id=>profiles[id]||null),limit:team.length,request,consent:true})
    modal(T('正在交叉審查'),T('<div id="reviewProgress">準備中…</div><small>關閉面板後仍可從聊天室中止。</small>'))
    const diff=await result
    if(!diff){if(el('reviewProgress'))$('dialog').close();return}
    if(fileScope()!==scope||localEditors.get(scope)!==s)return
    const card=diff.reviews.map(x=>'<p class="copy"><b>'+names[x.agent]+' · '+(x.pass?T('通過'):T('需修改'))+'</b><br>'+h(x.reason)+'</p>').join('')
    if(!diff.passed)return modal(T('未通過審查'),card+T('<small>未寫入檔案。修改提案</small><pre class="delta">')+h(diff.replacement)+'</pre>'+btn('files','',T('回到檔案')))
    modal(T('驗收協作修改'),'<div class="path">'+h(s.path)+T('</div><small>修改者 · ')+names[team[0]]+T(' ｜ 版本 ')+diff.digest.slice(0,12)+'</small>'+card+fileDiff(diff.before,diff.after)+
     T('<label><input type="checkbox" required>我已核對差異並同意寫入此版本</label>'),T('驗收並寫入'),async()=>{
      if(fileScope()!==scope||localEditors.get(scope)!==s)return
      const next=await fileRequest('apply',{ticket:diff.ticket,confirm:true,accepted:true,digest:diff.digest})
      if(next){localEditors.set(scope,next);modal(T('已驗收並核對寫入'),T('<p>已建立原始備份。</p>')+btn('files','folder',T('回到檔案')))}
     })
   })
  el('reviewer').value=enabled.find(id=>provider(id)!==provider(enabled[0]))
  const checkTeam=()=>{
   el('confirm').querySelector('input[type=checkbox]').checked=false
   const ids=['author','reviewer','second'].map(id=>el(id).value).filter(Boolean)
   const valid=new Set(ids.map(provider)).size===ids.length
   el('callCap').textContent=valid?T('最多 ')+ids.length+T(' 次 CLI 呼叫'):T('這些成員使用相同 CLI，請調整人選。')
   el('confirm').querySelector('.primary').disabled=!valid
  }
  for(const id of ['author','reviewer','second'])el(id).onchange=checkTeam
  checkTeam()
 },
 abortReview:id=>cmd('cancelReview',{id})
})

function modelSummary(pref){
 return [pref?.model||T('CLI 預設'),pref?.effort,pref?.cap?T('上限 ')+pref.cap:''].filter(Boolean).join(' · ')
}
function openModel(role='boss'){
 const scope=room,manager=state.manager.boss,roles=['boss',...r.players]
 const original={},drafts={}
 for(const id of roles){
  const x=id==='boss'?state.manager.profile||state.manager:r.models?.[id]
  original[id]={model:x?.model||'',effort:x?.effort||'',cap:x?.cap||''}
  drafts[id]={...original[id]}
 }
 const levels={none:T('關閉'),minimal:T('最低'),low:T('低'),medium:T('中'),high:T('高'),xhigh:T('特高'),max:T('最高'),ultra:T('超高 · 自動委派'),persistent:T('長時間執行')}
 const option=(value,label)=>'<option value="'+h(value)+'">'+h(label)+'</option>'
 const choices=list=>list.map(k=>option(k,levels[k]+' ('+k+')')).join('')
 const changed=()=>roles.filter(id=>Object.keys(original[id]).some(k=>original[id][k]!==drafts[id][k]))
 const providers={...roster}
 const provider=id=>id==='boss'?manager:providers[id].provider
 const title=id=>id==='boss'?T('主管 · ')+names[manager]:names[id]
 modal(T('模型與投入程度'),L`<div id="chooser">
 <div class="line"><select id="who" aria-label="設定角色">${roles.map(id=>option(id,title(id))).join('')}</select><button type="button" id="refresh" title="重新讀取清單">${icon('refresh-cw')}</button></div>
 <small id="roleScope"></small>
 <label for="modelName">模型</label><select id="modelName"></select>
 <input id="manual" hidden placeholder="官方模型 ID" maxlength="90" aria-label="自訂模型 ID">
 <label for="effort">預設投入程度</label><select id="effort"></select>
 <div id="capRow"><label for="cap">主管調整上限</label><select id="cap"></select></div>
 <p id="explain"></p><small id="catalogHint"></small>
 <div id="modelChanges" role="status"></div><small id="modelError" role="alert" hidden></small>
 </div>`,T('儲存'),()=>{})
 const root=el('chooser'),form=el('confirm'),save=form.querySelector('.primary')
 const who=el('who'),refresh=el('refresh'),select=el('modelName'),manual=el('manual'),eff=el('effort'),cap=el('cap')
 const hint=el('catalogHint'),err=el('modelError'),explain=el('explain'),changes=el('modelChanges')
 let rows=[],seq=0,busy=false,saving=false
 const ready=()=>el('chooser')===root&&$('dialog').open
 const invalid=id=>drafts[id].manual&&!/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,89}$/.test(drafts[id].model)
 function status(){
  const dirty=changed()
  for(const item of who.options)item.textContent=title(item.value)+(dirty.includes(item.value)?' •':'')
  changes.textContent=dirty.length?T('待儲存 · ')+dirty.map(title).join(T('、')):T('可切換角色，最後一起儲存。')
  changes.classList.toggle('dirty',!!dirty.length)
  save.disabled=busy||saving||!dirty.length||roles.some(id=>invalid(id)||dirty.includes(id)&&drafts[id].unavailable)
  save.textContent=saving?T('儲存中…'):dirty.length?T('儲存 ')+dirty.length+T(' 個角色的設定'):T('儲存')
  const bad=roles.find(invalid)
  err.hidden=!bad
  err.textContent=bad?title(bad)+T(' 的模型 ID 請以英文字母或數字開頭，並確認格式。'):''
 }
 function describe(){
  const x=drafts[role]
  explain.textContent=!x.effort?isApi(provider(role))?T('投入程度由 API 模型的預設決定。'):T('由 CLI 決定投入程度。'):role==='boss'?T('主管固定使用「')+levels[x.effort]+T('」。'):x.cap?T('主管可調整至「')+levels[x.cap]+T('」，直接 @ 時使用「')+levels[x.effort]+T('」。'):T('固定使用「')+levels[x.effort]+T('」。選擇上限可授權主管調整。')
  status()
 }
 function limits(){
  const x=drafts[role],levels=rows.find(m=>m.model===select.value)?.levels||[]
  const available=role!=='boss'&&x.effort?levels.slice(levels.indexOf(x.effort)):[]
  cap.innerHTML=option('',T('固定預設，不調整'))+choices(available)
  cap.disabled=!available.length
  if(!available.includes(x.cap))x.cap=''
  cap.value=x.cap
  describe()
 }
 function fields(reset){
  const x=drafts[role],row=rows.find(m=>m.model===select.value),list=row?.levels||[]
  manual.hidden=select.value!=='*'
  if(reset){
   x.manual=!manual.hidden
   x.model=x.manual?manual.value.trim():select.value
   x.effort=row?.variants?row.initial:''
   x.cap=''
   x.unavailable=false
  }
  eff.innerHTML=(row?.variants?'':option('',T('CLI 預設')))+choices(list)
  eff.disabled=!list.length
  x.unavailable=!!(x.effort&&!list.includes(x.effort)||x.cap&&!list.includes(x.cap))
  if(x.unavailable){
   eff.disabled=cap.disabled=true
   cap.innerHTML=option('',T('暫時無法確認'))
   explain.textContent=T('無法確認原有等級，請重新讀取清單或改選模型。')
   status();return
  }
  if(!x.effort&&row?.variants)x.effort=row.initial
  eff.value=x.effort
  limits()
 }
 async function load(force){
  const token=++seq,x=drafts[role]
  busy=true;refresh.disabled=select.disabled=eff.disabled=cap.disabled=true
  el('roleScope').textContent=role==='boss'?T('全域主管 · 所有專案共用'):providerName(provider(role))+T(' · 僅此對話')
  el('capRow').hidden=role==='boss'
  manual.hidden=true;eff.innerHTML=cap.innerHTML='';explain.textContent=''
  select.innerHTML=option('',T('正在讀取 ')+names[provider(role)]+'…')
  hint.textContent=T('只查詢清單，不送出對話。')
  status()
  const data=await cmd('catalog',{provider:provider(role),refresh:force})
  if(token!==seq||!ready())return
  rows=JSON.parse(data||'[]')
  hint.textContent=data?isApi(provider(role))?T('清單來自 API 服務，實際權限與費用依供應商而定。'):T('清單來自本機 CLI，實際權限與額度依供應商而定。'):T('讀取失敗，可重新整理或使用預設與自訂 ID。')
  select.innerHTML=option('',isApi(provider(role))?T('使用連線預設 · ')+(state.apis.find(c=>c.id===provider(role))?.model||''):T('使用 CLI 預設'))+rows.map(m=>option(m.model,m.name)).join('')+option('*',T('自訂模型 ID…'))
  select.value=x.manual||x.model&&!rows.some(m=>m.model===x.model)?'*':x.model
  manual.value=select.value==='*'?x.model:''
  busy=refresh.disabled=select.disabled=false
  fields(false)
 }
 who.value=role
 who.onchange=()=>{role=who.value;load(false)}
 refresh.onclick=()=>load(true)
 select.onchange=()=>fields(true)
 manual.oninput=()=>{drafts[role].model=manual.value.trim();status()}
 eff.onchange=()=>{drafts[role].effort=eff.value;limits()}
 cap.onchange=()=>{drafts[role].cap=cap.value;describe()}
 form.onsubmit=async e=>{
  e.preventDefault()
  if(save.disabled)return
  if(!connected){err.hidden=false;err.textContent=T('請等服務重新連線，再儲存設定。');return}
  const edits=changed().map(id=>({role:id,provider:provider(id),original:original[id],...drafts[id]}))
  saving=true;status()
  const controls=[...root.querySelectorAll('input,button,select')].filter(x=>!x.disabled)
  for(const control of controls)control.disabled=true
  try{
   const response=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'setModels',room:scope,edits})})
   if(!response.ok)throw Error(await response.text())
   if(ready())$('dialog').close()
   toast(T('已儲存 ')+edits.map(x=>title(x.role)).join(T('、'))+T(' 的設定'))
  }catch(error){
   if(!ready())return toast(tr(error.message))
   for(const control of controls)control.disabled=false
   saving=false;status();err.hidden=false;err.textContent=tr(error.message)
  }
 }
 load(false)
}

const uploads=new Map(),reading=new Map(),fileErrors=new Map(),sending=new Set()
const textExt='txt md csv tsv log json jsonl xml html css js mjs cjs ts jsx tsx py rb rs go java c h cpp hpp cs sh ps1 sql yaml yml toml ini tex srt vtt vue php'.split(' ')
const picker=el('uploads')
picker.accept=['image/png','image/jpeg','image/webp',...textExt.map(ext=>'.'+ext)].join(',')
el('attach').onclick=()=>picker.click()
picker.onchange=()=>{addFiles([...picker.files]);picker.value=''}
function drawFiles(){
 const list=uploads.get(room)||[]
 const tray=el('tray')
 tray.hidden=!list.length
 tray.innerHTML=list.map((f,i)=>L`<div class="chip"><button type="button" data-preview="${i}" title="${h(f.name)}">${f.type==='text'?icon('file-text'):'<img alt="" src="data:image/jpeg;base64,'+f.data+'">'}<span>${h(f.name)}</span></button><button type="button" data-remove="${i}" aria-label="移除附件">${icon('x')}</button></div>`).join('')
 const status=el('fileStatus'),batch=reading.get(room),error=fileErrors.get(room)
 status.hidden=!batch&&!error
 status.classList.toggle('warning',!!error)
 status.innerHTML=batch?T('<span>處理附件 ')+batch.position+' / '+batch.total+' · '+h(batch.name)+T('</span><button type="button" id="fileCancel">取消</button>'):error?'<span>'+h(error)+T('</span><button type="button" aria-label="關閉附件提示" id="fileDismiss">')+icon('x')+'</button>':''
 updateSend()
}
el('tray').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const list=uploads.get(room)
 if(b.dataset.remove!==undefined){list.splice(+b.dataset.remove,1);drawFiles();return}
 const f=list[b.dataset.preview]
 modal(f.name,f.type==='text'?'<pre class="copy">'+h(f.data)+'</pre>':T('<img class="preview" alt="圖片預覽" src="data:image/jpeg;base64,')+f.data+'">')
}
async function readUpload(file){
 const name=file.name
 if(!file.size||name.length>180)throw Error(T('請選擇非空白檔案，檔名限 180 字元。'))
 if(['image/png','image/jpeg','image/webp'].includes(file.type)){
  if(file.size>12000000)throw Error(T('單張原圖上限 12 MB'))
  const img=await createImageBitmap(file).catch(()=>{throw Error(T('無法解碼圖片，請確認檔案完整。'))})
  try{
   const canvas=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(img.width,img.height))
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
   const g=canvas.getContext('2d')
   g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(img,0,0,canvas.width,canvas.height)
   let data=canvas.toDataURL('image/jpeg',.9).split(',')[1]
   if(data.length>2000000)data=canvas.toDataURL('image/jpeg',.72).split(',')[1]
   if(data.length>2000000)throw Error(T('圖片壓縮後仍過大，請縮小圖片。'))
   return {name,type:'image/jpeg',data}
  }finally{img.close()}
 }
 if(!textExt.includes(name.split('.').at(-1).toLowerCase()))throw Error(T('支援 PNG、JPEG、WebP、UTF-8 文字、CSV、Markdown 和程式碼。'))
 if(file.size>24000)throw Error(T('文字附件合計上限 6000 字元'))
 let data
 const buffer=await file.arrayBuffer().catch(()=>{throw Error(T('讀取失敗，請重新選取檔案。'))})
 try{data=new TextDecoder('utf-8',{fatal:true}).decode(buffer)}catch{throw Error(T('請使用 UTF-8 純文字'))}
 if(!data||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(data))throw Error(T('無法讀取此文字檔'))
 return {name,type:'text',data}
}
el('fileStatus').onclick=e=>{
 const button=e.target.closest('button')
 if(!button)return
 if(button.id==='fileCancel')reading.delete(room)
 fileErrors.delete(room);drawFiles();el('input').focus()
}
async function addFiles(files){
 const id=room
 if(!files.length)return
 if(!id||reading.has(id)||sending.has(id))return toast(T('請稍候再加入附件'))
 if((uploads.get(id)?.length||0)+files.length>4){
  fileErrors.set(id,T('每輪最多 4 個附件，請先移除部分檔案。'));drawFiles();return
 }
 fileErrors.delete(id)
 const batch={position:0,total:files.length,name:''}
 reading.set(id,batch)
 const current=()=>reading.get(id)===batch
 try{
  const next=[]
  for(const f of files){
   batch.name=f.name;batch.position++
   if(room===id)drawFiles()
   next.push(await readUpload(f))
   if(!current())return
  }
  const list=[...(uploads.get(id)||[]),...next]
  const size=text=>list.reduce((n,f)=>n+((f.type==='text')===text?f.data.length:0),0)
  if(size(true)>6000||size(false)>5333332)throw Error(T('文字合計上限 6000 字元，壓縮後圖片合計上限 4 MB。'))
  uploads.set(id,list)
 }catch(e){
  if(current())fileErrors.set(id,(files.length>1?T('這批附件未加入。'):'')+batch.name+' · '+e.message)
 }finally{
  if(current()){reading.delete(id);if(room===id)drawFiles()}
 }
}
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()})
document.addEventListener('drop',e=>{
 if(!e.dataTransfer.files.length)return
 e.preventDefault()
 if(!$('dialog').open)addFiles([...e.dataTransfer.files])
})
el('input').addEventListener('paste',e=>{
 const files=[...e.clipboardData.files]
 if(files.length){e.preventDefault();addFiles(files)}
})

let voice=null,voiceTimer,finishing=false
function voiceUI(label='',warning=false){
 const status=el('speechStatus'),mic=el('mic')
 status.hidden=!label
 status.classList.toggle('warning',warning)
 status.innerHTML=label?'<span>'+h(label)+'</span>'+(voice?'<button type="button" '+(finishing?'disabled':'')+T('>停止聽寫</button>'):T('<button type="button" aria-label="關閉語音提示">')+icon('x')+'</button>'):''
 mic.classList.toggle('listening',!!voice)
 mic.setAttribute('aria-pressed',String(!!voice))
 mic.title=voice?T('停止聽寫'):T('語音輸入')
 mic.setAttribute('aria-label',mic.title)
 updateSend()
}
el('speechStatus').onclick=e=>{
 if(!e.target.closest('button'))return
 if(voice)stopVoice()
 else voiceUI()
}
function endVoice(rec,label='',warning=false,abort=false){
 if(voice!==rec)return
 clearTimeout(voiceTimer)
 voice=null;finishing=false
 if(abort)try{rec.abort()}catch{}
 voiceUI(label,warning)
}
function stopVoice(abort=false){
 const rec=voice
 if(!rec){voiceUI();return}
 if(abort)return endVoice(rec,'',false,true)
 if(finishing)return
 finishing=true
 clearTimeout(voiceTimer)
 voiceUI(T('正在完成聽寫…'))
 voiceTimer=setTimeout(()=>endVoice(rec,T('聽寫逾時，請檢查已保留的草稿。'),true,true),4500)
 try{rec.stop()}catch{endVoice(rec,T('聽寫中斷，請檢查草稿。'),true,true)}
}
function dictate(){
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 const input=el('input')
 input.focus()
 if(!Speech)return voiceUI(T('瀏覽器無法聽寫，請在輸入框按 Win + H。'),true)
 let rec,received=false,truncated=false
 try{rec=new Speech()}catch{return voiceUI(T('無法啟動聽寫，請按 Win + H。'),true)}
 const id=room
 voice=rec
 rec.lang=localStorage.dictationLang||(lang==='en'?'en-US':locale)
 rec.continuous=true;rec.interimResults=true
 voiceUI(T('正在連接麥克風…'))
 voiceTimer=setTimeout(()=>endVoice(rec,T('連接逾時，請檢查麥克風權限後再試。'),true,true),15000)
 rec.onstart=()=>{
  if(voice!==rec||finishing)return
  clearTimeout(voiceTimer);voiceUI(T('正在聽寫 · 文字會加入草稿'))
 }
 rec.onresult=e=>{
  if(voice!==rec||room!==id)return
  let interim=''
  for(let i=e.resultIndex;i<e.results.length;i++){
   const line=e.results[i][0].transcript
   if(!e.results[i].isFinal){interim+=line;continue}
   const end=input.selectionEnd,start=input.selectionStart
   const left=input.maxLength-input.value.length+end-start
   const fragment=line.slice(0,left).replace(/[\uD800-\uDBFF]$/,'')
   if(fragment){
    received=true
    input.setRangeText(fragment,start,end,'end')
    input.dispatchEvent(new Event('input'))
   }
   if(line.length>left){truncated=true;stopVoice();return}
  }
  if(!finishing)voiceUI(interim?T('辨識中 · ')+interim:T('正在聽寫 · 文字會加入草稿'))
 }
 rec.onerror=e=>{
  if(voice!==rec)return
  const msg={'not-allowed':T('請允許麥克風權限'),'audio-capture':T('找不到麥克風'),'no-speech':T('未偵測到語音'),network:T('語音服務連線失敗')}[e.error]||T('聽寫無法使用')
  endVoice(rec,msg+T('，也可按 Win + H。'),true)
 }
 rec.onend=()=>{
  if(voice!==rec)return
  endVoice(rec,truncated?T('已達輸入上限，部分文字未加入。'):received?T('已加入草稿，請確認後再送出。'):T('未收到完整語音，請重試。'),truncated||!received)
  if(!$('dialog').open)input.focus()
 }
 try{rec.start()}catch{endVoice(rec,T('無法啟動聽寫，請按 Win + H。'),true,true)}
}

el('mic').onclick=e=>{
 if(voice)return stopVoice()
 if(e.shiftKey||!sessionStorage.dictation){
  modal(T('語音輸入'),T('<p>瀏覽器可能將音訊傳給語音辨識服務。404Human 不儲存錄音，文字會先放入草稿，確認後再送出。</p><label for="dictLang">聽寫語言</label><select id="dictLang"><option value="zh-TW">中文（台灣）</option><option value="zh-CN">中文（普通話）</option><option value="zh-HK">中文（香港）</option><option value="en-US">English</option></select><small>Shift + 點麥克風可重新選擇。也可在輸入框按 Win + H 使用 Windows 聽寫。</small>'),T('開始聽寫'),()=>{
   sessionStorage.dictation='1';localStorage.dictationLang=el('dictLang').value;dictate()
  })
  el('dictLang').value=localStorage.dictationLang||(lang==='en'?'en-US':locale)
 }else dictate()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice(true)})


transcript.addEventListener('scroll',rememberReading,{passive:true})
el('latest').onclick=()=>{
 readingPositions.delete(room)
 showLatest()
 transcript.scrollTop=transcript.scrollHeight
}
new ResizeObserver(()=>{
 if(!view||view.query||!view.count)return
 restoreReading()
}).observe(transcript)


el('feed').addEventListener('click',async event=>{
 const button=event.target.closest('[data-copy-code]')
 if(!button)return
 const code=button.closest('.snippet').querySelector('code')
 try{
  await navigator.clipboard.writeText(code.textContent)
  button.textContent=T('已複製')
 }catch{
  const range=document.createRange()
  range.selectNodeContents(code)
  const selection=window.getSelection()
  selection.removeAllRanges()
  selection.addRange(range)
  button.textContent=T('已選取，請手動複製')
 }
 setTimeout(()=>button.textContent=T('複製程式碼'),2200)
})

function replyLink(ref){
 if(!ref)return ''
 const m=r.history[ref.position]
 if(!m||m.time!==ref.time)return ''
 const snippet=m.text.slice(0,160).replace(/\s+/g,' ')
 return '<button type="button" class="replyLink" data-origin="'+Number(ref.position)+T('" title="跳到原訊息">')+h(names[m.who])+' · '+h(snippet)+'</button>'
}
function drawReply(){
 const box=el('replyDraft'),link=replyLink(replyDrafts.get(room))
 box.hidden=!link
 box.innerHTML=link?link+T('<button type="button" aria-label="取消引用" id="cancelReply">')+icon('x')+'</button>':''
 if(connected)drawDispatchMode()
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-reply],[data-origin],#cancelReply')
 if(!button)return
 if(button.hasAttribute('data-origin')){
  const position=Number(button.dataset.origin)
  $('#find input').value=''
  el('find').hidden=true
  feed()
  const source=transcript.querySelector('article[data-position="'+position+'"]')
  if(source){
   source.scrollIntoView({block:'center'})
   source.animate([{backgroundColor:'#65ceb333'},{backgroundColor:'transparent'}],1400)
   rememberReading()
  }
  return
 }
 if(button.id==='cancelReply')replyDrafts.delete(room)
 else{
  const position=Number(button.dataset.reply)
  replyDrafts.set(room,{room,position,time:r.history[position].time})
 }
 drawReply()
 el('input').focus()
})

var pendingBranch
function openPendingBranch(){
 if(!pendingBranch)return
 const {parent,id}=pendingBranch
 if(room!==parent){pendingBranch=null;return}
 if(state.projects.some(project=>project.rooms.some(item=>item.id===id))){
  pendingBranch=null
  move(id)
 }
}
function branchLink(position){
 if(r.branch?.position!==position)return ''
 const parent=p.rooms.find(item=>item.id===r.branch.room)
 if(!parent)return ''
 return '<button type="button" class="branchLink" data-parent="'+h(parent.id)+T('">↖ 回到原對話 · ')+h(parent.name)+'</button>'
}
transcript.addEventListener('click',event=>{
 const button=event.target.closest('[data-branch],[data-parent]')
 if(!button)return
 if(button.dataset.parent){
  const position=r.branch.position
  move(button.dataset.parent)
  transcript.querySelector('[data-position="'+position+'"]')?.scrollIntoView({block:'center'})
  rememberReading()
  return
 }
 const position=Number(button.dataset.branch)
 const point={room,position,time:r.history[position].time}
 let suffix=1,name
 do{name=r.name.slice(0,18)+T(' · 分支 ')+suffix++}while(p.rooms.some(item=>item.name===name))
 modal(T('從這裡建立分支'),T('<p>保留到這則為止的 ')+(position+1)+T(' 則公開訊息和團隊設定。原對話會保留。</p><p>附件、工作和成員備註不會複製。主管備註和已儲存的長期記憶仍依原有權限使用。</p><label>新對話名稱<input id="branchName" required maxlength="30" value="')+h(name)+'"></label>',T('建立分支'),async()=>{
  if(room!==point.room)return
  const id=await cmd('branch',{point,name:el('branchName').value})
  if(id){
   pendingBranch={parent:point.room,id}
   openPendingBranch()
  }
 })
 el('branchName').select()
})

transcript.addEventListener('click',event=>{
 const button=event.target.closest('[data-edit]')
 if(!button)return
 if(state.active||state.review||sending.has(room))return toast(T('請等待目前的協作結束後再重新生成。'))
 const position=Number(button.dataset.edit),original=r.history[position]
 const revise={room,position,time:original.time}
 const files=original.attachments||(original.needsFiles?[{name:T('原附件未保留')}]:[])
 modal(T('編輯並重新生成'),
  T('<label>訊息<textarea id="revision" maxlength="2400" rows="4" required></textarea></label>')+
  '<label>'+(files.length?T('重新選取附件 · ')+h(files.map(f=>f.name).join(T('、'))):T('加入附件（選填）'))+
  '<input id="revisionFiles" type="file" multiple '+(files.length?'required':'')+'></label>'+
  T('<p>將從這則訊息建立新分支，保留原對話。直接送出可重試原文。主管備註及長期記憶仍依權限使用。</p>')+
  T('<p>公開內容和所選附件會送至參與的 CLI 服務，使用現有帳戶額度。每輪最多 6 次呼叫。</p>')+
  '<div id="revisionError" role="alert"></div>',T('重新生成'),()=>{})
 const form=el('confirm'),field=el('revision'),upload=el('revisionFiles'),error=el('revisionError')
 const confirm=form.querySelector('.primary')
 field.value=original.text
 upload.accept=picker.accept
 field.focus()
 form.onsubmit=async e=>{
  e.preventDefault()
  if(confirm.disabled||room!==revise.room)return
  error.textContent=''
  confirm.disabled=field.disabled=upload.disabled=true
  try{
   const text=field.value.trim()
   if(!text)throw Error(T('請輸入訊息。'))
   if(upload.files.length>4)throw Error(T('每輪最多 4 個附件。'))
   const attachments=[]
   for(const file of upload.files)attachments.push(await readUpload(file))
   if(!form.isConnected||!$('dialog').open||room!==revise.room)return
   const res=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'send',room,mode:'live',revise,text,attachments})})
   const id=await res.text()
   if(!res.ok)throw Error(id)
   if(!form.isConnected||!$('dialog').open)return
   $('dialog').close()
   pendingBranch={parent:revise.room,id}
   openPendingBranch()
  }catch(e){
   error.textContent=e instanceof TypeError?T('無法確認結果，請先檢查對話清單再重試。'):tr(e.message)
  }finally{confirm.disabled=field.disabled=upload.disabled=false}
 }
})

function teamSettings(){
 const scope=room,limit=r.on?4:6,settings={on:r.on,boss:state.manager.boss,model:state.manager.model||''}
 const previous=JSON.stringify([settings.on,r.players,settings.boss,settings.model])
 let revision=r.memberRevision??0,list=[...r.members],selected=[...r.players]
 modal(T('協作成員'),'',T('儲存'),()=>{})
 const form=el('confirm'),title=el('popup').querySelector('h2')
 const current=()=>room===scope&&form.isConnected&&$('dialog').open
 const locked=()=>!!job||!!state.review||r.rounds?.at(-1)?.status==='等待恢復'
 async function post(action,body){
  const response=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,room:scope,...body})})
  const text=await response.text()
  if(!response.ok)throw Error(text)
  return text
 }
 function bind(save){
  form.onsubmit=async event=>{
   event.preventDefault()
   if(!current()||form.dataset.busy)return
   const error=form.querySelector('[role=alert]')
   error.textContent=''
   form.dataset.busy='yes'
   const nodes=[...form.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled')]
   nodes.forEach(n=>n.disabled=true)
   try{await save()}catch(e){
    error.textContent=e instanceof TypeError?T('連線中斷，請重新開啟團隊確認結果。'):tr(e.message)
   }finally{
    delete form.dataset.busy
    nodes.forEach(n=>n.disabled=false)
   }
  }
 }
 function rows(message=''){
  title.textContent=T('協作成員')
  const items=list.map(m=>{
   const status=!allowed(m.provider)?T('來源已關閉'):isApi(m.provider)?state.installed[m.provider]?T('可以使用'):T('需要金鑰'):state.installed[m.provider]?T('已找到 CLI'):T('未找到 CLI')
   const edit=members.includes(m.id)?'':'<button type="button" class="editMember" data-edit-member="'+m.id+T('" aria-label="編輯')+h(m.name)+T('">編輯</button>')
   return '<div class="teamRow"><label class="teamChoice"><input name="player" type="checkbox" value="'+m.id+'" '+(selected.includes(m.id)?'checked':'')+'>'+face(m)+'<span><b>'+h(m.name)+'</b><small>'+h(providerName(m.provider))+' · '+status+'</small>'+(m.duty?'<small>'+h(m.duty)+'</small>':'')+'</span></label>'+edit+'</div>'
  }).join('')
  form.innerHTML=T('<button type="button" id="addMember">＋ 新增成員</button><div id="teamChoices">')+items+'</div><small id="teamCount" role="status"></small><small>'+h(message||T('偵測到 CLI 不代表已登入。每輪最多呼叫 6 次。'))+T('</small><small role="alert" class="teamError"></small><button class="primary">儲存團隊</button>')
  const update=()=>{
   selected=[...form.querySelectorAll('[name=player]:checked')].map(x=>x.value)
   el('teamCount').textContent=T('已選 ')+selected.length+' / '+limit+T(' 位')+(settings.on?T(' · 主管保留規劃和總結兩次呼叫'):'')
   form.querySelector('.primary').disabled=!selected.length||selected.length>limit||locked()
  }
  el('addMember').onclick=()=>editor()
  form.querySelectorAll('[data-edit-member]').forEach(b=>b.onclick=()=>editor(list.find(m=>m.id===b.dataset.editMember)))
  for(const b of form.querySelectorAll('#addMember,.editMember'))b.disabled=locked()
  form.querySelectorAll('.teamRow .avatar').forEach((node,i)=>node.style.setProperty('--c',list[i].color))
  form.onchange=update
  update()
  bind(async()=>{
   await post('config',{...settings,players:selected,memberRevision:revision,previous})
   if(current())$('dialog').close()
  })
 }
 function face(m){
  return '<div class="avatar"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+paths[m.avatar]+'"/></svg></div>'
 }
 function editor(m){
  title.textContent=m?T('編輯成員'):T('新增成員')
  form.onchange=null
  form.innerHTML=L`<div id="memberForm">
   <div class="line"><div id="memberFace"></div><label>成員名稱<input id="memberName" required maxlength="24" placeholder="例如：介面設計師"></label></div>
   <label>使用的 CLI 或 API<select id="memberCLI" ${m?'disabled':''}>${options(providerIds(m?.provider),m?.provider||'codex')}</select></label>
   <small>${m?T('如需更換 CLI，請另建成員，避免轉移記憶與權限。'):T('可與其他成員共用 CLI，模型與備註分開設定。')}</small>
   <div class="memberLook"><label>頭像<select id="memberIcon"><option value="codex">螢幕</option><option value="claude">像素蟹</option><option value="agy">火箭</option><option value="api">插頭</option></select></label><label>代表色<input id="memberColor" type="color"></label></div>
   <label>職責<textarea id="memberDuty" rows="3" maxlength="800" placeholder="說明這位成員應負責的工作"></textarea></label>
   <small>職責會提供給這位成員使用的 CLI。請勿填入機密。</small>
  </div><small role="alert" class="teamError"></small><div class="memberButtons"><button type="button" id="backTeam">取消</button><button class="primary">${m?T('儲存成員'):T('建立成員')}</button></div>`
  const name=el('memberName'),cli=el('memberCLI'),icon=el('memberIcon'),color=el('memberColor'),duty=el('memberDuty')
  name.value=m?.name||''
  icon.value=m?.avatar||'agy'
  color.value=m?.color||'#b9a3ff'
  duty.value=m?.duty||''
  const preview=()=>{
   el('memberFace').innerHTML=face({avatar:icon.value})
   el('memberFace').firstChild.style.setProperty('--c',color.value)
  }
  icon.onchange=color.oninput=preview
  preview()
  el('backTeam').onclick=()=>rows()
  name.focus()
  bind(async()=>{
   const profile={name:name.value,provider:cli.value,avatar:icon.value,color:color.value,duty:duty.value}
   const saved=JSON.parse(await post('saveMember',{id:m?.id,revision,profile}))
   if(!current())return
   revision=saved.revision
   if(m)list=list.map(x=>x.id===m.id?saved.member:x)
   else list.push(saved.member)
   if(!m&&selected.length<limit)selected.push(saved.member.id)
   rows(m?T('成員資料已更新。'):T('成員已建立。勾選後按「儲存團隊」即可參與對話。'))
   form.querySelector('[data-edit-member="'+saved.member.id+'"]').scrollIntoView({block:'nearest'})
  })
 }
 rows()
}

// Development tasks: choose a project, follow the work, read the difference, then apply it or not.
Object.assign(actions,{dev:()=>devList(),devNew:()=>devForm(),devOpen:id=>devView(id),devStop:async id=>{await cmd('devStop',{id});devView(id)}})
const devBusy=['準備中','修改中','測試中','審查中']
const devTasks=()=>(state.dev||[]).filter(t=>p.rooms.some(x=>x.id===t.room)).toReversed()
function devMark(){
 const list=(state.dev||[]).filter(t=>p.rooms.some(x=>x.id===t.room))
 return list.some(t=>devBusy.includes(t.status))?T(' · 進行中'):list.some(t=>t.status==='待驗收')?T(' · 待驗收'):''
}
async function devCmd(action,params){const raw=await cmd(action,params);return raw===undefined?undefined:JSON.parse(raw)}
function devList(){
 const list=devTasks()
 modal(T('開發任務'),T('<p>選一個 Git 專案並說明需求。一位成員在專案的副本中修改，程式實際執行測試，再由另一家的模型審查。你確認後才會改動專案。</p>')+
  '<div id="devTasks">'+(list.map(t=>'<button type="button" class="devRow" data-a="devOpen:'+t.id+'"><b>'+h(t.goal.slice(0,90))+'</b><small>'+h(t.name)+' · '+h(t.worker.name)+' → '+h(t.reviewer.name)+'</small><span class="devState '+devTone(t)+'">'+devState(t)+'</span></button>').join('')||T('<p>還沒有開發任務。</p>'))+'</div>'+
  btn('devNew','plus',T('新增開發任務'),'outline'))
}
const devState=t=>t.status==='待驗收'&&!t.passed?T('待你判斷'):tr(t.status)
const devTone=t=>devBusy.includes(t.status)?'busy':t.status==='失敗'||t.status==='待驗收'&&!t.passed?'warn':['待驗收','已套用'].includes(t.status)?'good':''
function devForm(){
 const ready=r.members.filter(m=>allowed(m.provider)&&state.installed[m.provider]),workers=ready.filter(m=>!isApi(m.provider))
 const first=workers.find(m=>m.provider==='codex')||workers[0]
 if(!first||!ready.some(m=>m.provider!==first.provider))return modal(T('新增開發任務'),T('<p>至少需要一位 CLI 成員負責修改，以及一位不同來源的成員負責審查。請先在「協作成員」或「CLI 與 API」準備。</p>'))
 const pickList=(list,current)=>list.map(m=>'<option value="'+h(m.id)+'" '+(m===current?'selected':'')+'>'+h(m.name)+(m.name===providerName(m.provider)?'':' · '+h(providerName(m.provider)))+'</option>').join('')
 modal(T('新增開發任務'),L`<div id="devForm">
  <div class="devProject"><button type="button" id="devPick" class="outline">選擇專案資料夾</button><small id="devFound" role="status">需要是 Git 專案，並且至少提交過一次。</small></div>
  <label>要做什麼<textarea id="devGoal" rows="4" required maxlength="2000" placeholder="例如：匯出時檔名加上日期，並補上測試。一次只交代一件事，效果較好。"></textarea></label>
  <label>測試指令<input id="devTest" maxlength="300" spellcheck="false" placeholder="例如 npm test，沒有可留空"></label>
  <small id="devTestNote">測試在隔離環境執行，不能連網，也讀不到專案以外的檔案。</small>
  <div class="devPair"><label>修改者<select id="devWorker">${pickList(workers,first)}</select></label><label>審查者<select id="devReviewer"></select></label></div>
  <small id="devWorkerNote" role="status"></small>
  <div class="devPair"><label>最多嘗試<select id="devLimit"><option value="1">1 次</option><option value="2" selected>2 次</option><option value="3">3 次</option></select></label><label>每次修改限時<select id="devMinutes"><option value="5">5 分鐘</option><option value="10" selected>10 分鐘</option><option value="20">20 分鐘</option></select></label></div>
  <small>一次開發任務使用的額度通常比一次聊天多。修改者可以讀取副本中的所有檔案，審查者會收到差異和測試結果，內容會送到各自的服務。</small>
  <label class="apiCheck"><input id="devConsent" type="checkbox" required> 我確認專案中沒有不能送出的機密</label>
  </div><small role="alert" class="teamError"></small>`,T('開始'),()=>{})
 const form=el('confirm'),error=form.querySelector('[role=alert]'),worker=el('devWorker'),reviewer=el('devReviewer'),start=form.querySelector('.primary')
 let token=''
 start.disabled=true
 const fill=()=>{
  const w=r.members.find(m=>m.id===worker.value),kept=reviewer.value,list=ready.filter(m=>m.provider!==w.provider)
  reviewer.innerHTML=pickList(list,list.find(m=>m.id===kept)||list[0])
  el('devWorkerNote').textContent=w.provider==='claude'?T('Claude Code 在 Windows 上無法隔離指令，所以只讓它改檔，測試仍由 404Human 執行。'):''
 }
 worker.onchange=fill;fill()
 el('devPick').onclick=async()=>{
  const button=el('devPick'),found=el('devFound')
  button.disabled=true;found.textContent=T('請在開啟的視窗選擇資料夾…');error.textContent=''
  const info=await devCmd('devPick')
  if(!form.isConnected)return
  button.disabled=false
  if(!info||info.cancelled){found.textContent=token?found.dataset.kept:T('尚未選擇專案。');return}
  token=info.token;start.disabled=false
  found.textContent=found.dataset.kept=info.path+' · '+(info.branch||T('未在分支上'))+' · '+info.files+T(' 個檔案')+(info.unsaved?T('。注意：有 ')+info.unsaved+T(' 項改動尚未提交，副本不會包含它們。'):'')
  if(!el('devTest').value)el('devTest').value=info.test
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(!token||start.disabled)return
  start.disabled=true
  const made=await devCmd('devStart',{token,goal:el('devGoal').value,test:el('devTest').value.trim(),worker:worker.value,reviewer:reviewer.value,limit:+el('devLimit').value,minutes:+el('devMinutes').value,consent:el('devConsent').checked})
  if(!form.isConnected)return
  if(!made){start.disabled=false;return}
  $('dialog').close();devSoon(made.id)
 }
}
// The task arrives with the next update from the server.
function devSoon(id,tries=20){
 if(state.dev?.some(t=>t.id===id))return devView(id)
 if(tries)setTimeout(()=>devSoon(id,tries-1),100)
}
let devSeen='',devResult=null
const devLine=(tone,title,body='')=>'<li class="'+tone+'"><b>'+title+'</b>'+(body?'<div>'+body+'</div>':'')+'</li>'
const devOut=text=>text?'<details><summary>'+T('測試輸出')+'</summary><pre class="devOut">'+h(text)+'</pre></details>':''
function devSteps(t){
 const out=devResult?.id===t.id?devResult.tests:[],lines=[]
 if(t.before)lines.push(devLine(t.before.code?'warn':'good',t.before.code?T('修改前的測試就沒有通過'):T('修改前的測試通過'),devOut(out[0])))
 t.tries.forEach((x,i)=>{
  const last=i===t.tries.length-1,busy=last&&devBusy.includes(t.status)
  if(x.tree)lines.push(devLine('',T('第 ')+(i+1)+T(' 次修改 · ')+h(t.worker.name)+' · '+x.files+T(' 個檔案'),x.note?h(x.note):''))
  if(x.test)lines.push(devLine(x.test.code?'bad':'good',x.test.late?T('測試逾時，已中止'):x.test.code?T('測試沒有通過'):T('測試通過'),devOut(out[i+1])))
  else if(x.tree&&!busy)lines.push(devLine('warn',t.test?T('沒有執行測試，這台電腦無法使用隔離環境'):T('沒有設定測試指令')))
  if(x.review)lines.push(devLine(x.review.pass?'good':x.review.error?'warn':'bad',(x.review.pass?T('審查通過 · '):x.review.error?T('審查沒有完成 · '):T('審查者認為需要修正 · '))+h(t.reviewer.name),h(x.review.error?tr(x.review.error):x.review.reason)))
 })
 if(devBusy.includes(t.status))lines.push(devLine('busy',tr(t.status)+'… <span id="devClock"></span>',t.status==='修改中'&&t.live?T('已改動 ')+t.live+T(' 個檔案'):''))
 if(t.error)lines.push(devLine('bad',T('沒有完成'),h(tr(t.error))))
 return lines.join('')
}
const devTestFile=/(^|\/)(tests?|__tests__|spec)\/|[._](test|spec)\.|(^|\/)test_/i
function devDiff({files,diff,cut}){
 if(!files.length)return T('<p>副本和專案相同，沒有差異。</p>')
 const parts=diff.split(/^(?=diff --git )/m).filter(Boolean)
 return '<div id="devDiff">'+files.map((f,i)=>{
  const body=(parts[i]||'').split('\n'),from=body.findIndex(x=>x.startsWith('@@'))
  const lines=(from<0?[]:body.slice(from)).map(x=>x[0]==='+'?'<ins>'+h(x)+'</ins>':x[0]==='-'?'<del>'+h(x)+'</del>':'<span>'+h(x)+'</span>').join('')
  return '<details '+(files.length<4?'open':'')+'><summary>'+(f.status==='A'?T('新增'):f.status==='D'?T('刪除'):T('修改'))+' <code>'+h(f.path)+'</code>'+(devTestFile.test(f.path)?' <small class="devFlag">'+T('測試檔')+'</small>':'')+'</summary><pre class="delta">'+(lines||T('沒有可顯示的文字差異'))+'</pre></details>'
 }).join('')+'</div>'+(cut?T('<small>差異太長，只顯示前面的部分。</small>'):'')
}
function devView(id){
 const t=state.dev?.find(x=>x.id===id)
 if(!t)return devList()
 if(devResult?.id!==id)devResult=null
 modal(T('開發任務'),'<div id="devView" data-id="'+h(id)+'"></div>');devDraw()
}
async function devDraw(){
 const box=el('devView'),t=box&&state.dev?.find(x=>x.id===box.dataset.id)
 if(!t)return box&&devList()
 devSeen=JSON.stringify(t)
 const busy=devBusy.includes(t.status),note=el('devNote')?.value||''
 box.innerHTML='<p class="devGoal">'+h(t.goal)+'</p><small class="path">'+h(t.repo)+(t.branch?' · '+h(t.branch):'')+'</small><div class="line"><span class="devState '+devTone(t)+'" role="status">'+devState(t)+'</span>'+(busy?btn('devStop:'+t.id,'square',T('停止'),'outline'):'')+'</div><ol id="devSteps">'+devSteps(t)+'</ol><div id="devMore"></div>'
 devTick()
 if(busy||!t.ready)return devButtons(t,null,note)
 if(devResult?.id!==t.id||devResult.key!==devKey(t)){
  el('devMore').innerHTML=T('<small>正在讀取差異…</small>')
  const key=devKey(t),data=await devCmd('devDiff',{id:t.id})
  if(el('devView')!==box)return
  if(!data){el('devMore').innerHTML=T('<small>無法讀取差異。</small>');return devButtons(t,null,note)}
  devResult={...data,id:t.id,key};el('devSteps').innerHTML=devSteps(t)
 }
 devButtons(t,devResult,note)
}
const devKey=t=>t.status+t.tries.length+(t.tries.at(-1)?.tree||'')
function devButtons(t,result,note){
 const box=el('devMore'),done=t.status==='已套用',can=result?.files.length&&!done
 box.innerHTML=(result?T('<h3>差異</h3>')+devDiff(result):'')+
  (done?T('<p>已寫入專案，但沒有提交到 Git。請自行檢查後再提交。</p>'):'')+
  (can?'<div class="devApply">'+(t.passed&&t.status==='待驗收'?'':T('<label class="apiCheck"><input id="devAnyway" type="checkbox"> 測試或審查沒有全部通過，我已自行檢查差異</label>'))+'<button type="button" id="devApply" class="primary">'+T('套用到專案')+'</button><small>'+T('會改動專案中的檔案，不會提交或推送。套用後可以復原。')+'</small></div>':'')+
  (t.ready&&!done&&!devBusy.includes(t.status)?L`<label>補充說明<textarea id="devNote" rows="2" maxlength="1000" placeholder="還要改什麼？可以留空，直接依測試與審查結果繼續"></textarea></label><button type="button" id="devAgain" class="outline">再改一次</button>`:'')+
  (done?'<button type="button" id="devUndo" class="outline">'+T('復原這次套用')+'</button>':'')+
  (devBusy.includes(t.status)?'':'<button type="button" id="devRemove" class="danger">'+T('刪除任務和副本')+'</button>')+btn('dev','',T('所有開發任務'),'devBack')
 if(el('devNote'))el('devNote').value=note
 const on=(id,work)=>{const b=el(id);if(b)b.onclick=async()=>{b.disabled=true;if(await work()===undefined&&b.isConnected)b.disabled=false}}
 if(el('devAnyway')){el('devApply').disabled=true;el('devAnyway').onchange=()=>el('devApply').disabled=!el('devAnyway').checked}
 on('devApply',async()=>{const x=await devCmd('devApply',{id:t.id,tree:result.tree,confirm:true,anyway:!!el('devAnyway')?.checked});if(x)toast(T('已套用 ')+x.count+T(' 個檔案。'));return x})
 on('devAgain',()=>devCmd('devAgain',{id:t.id,note:el('devNote').value}))
 on('devUndo',async()=>{const x=await devCmd('devUndo',{id:t.id});if(x)toast(T('已復原。'));return x})
 on('devRemove',()=>{modal(T('刪除任務和副本？'),(done?T('<p>已套用到專案的改動會保留，但之後無法再復原。</p>'):T('<p>副本中的修改會一起刪除，無法復原。你的專案不受影響。</p>')),T('確認刪除'),async()=>{await cmd('devRemove',{id:t.id});setTimeout(devList,150)});return true})
}
function devTick(){
 const clock=el('devClock'),t=clock&&state.dev?.find(x=>x.id===el('devView')?.dataset.id)
 if(!t?.since)return
 const s=Math.max(0,Math.round((Date.now()-t.since)/1000));clock.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
setInterval(devTick,1000)
function devChanged(){
 if(!$('dialog').open)return
 const box=el('devView')
 if(!box)return
 const t=state.dev?.find(x=>x.id===box.dataset.id)
 if(t&&JSON.stringify(t)!==devSeen)devDraw()
}

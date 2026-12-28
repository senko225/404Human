// Work mode: hand a folder and a request to one member, watch each step, and answer when it asks.
Object.assign(actions,{work:()=>workList(),workNew:()=>workForm(),workOpen:id=>workView(id)})
const workBusy=['準備中','進行中','等你確認']
const workOf=id=>(state.work||[]).find(t=>t.id===id)
const workHere=()=>(state.work||[]).filter(t=>p.rooms.some(x=>x.id===t.room))
const workTone=t=>t.status==='等你確認'||t.status==='失敗'?'warn':workBusy.includes(t.status)?'busy':t.status==='已完成'?'good':''
function workMark(){
 const list=workHere()
 return list.some(t=>t.status==='等你確認')?T(' · 等你確認'):list.some(t=>workBusy.includes(t.status))?T(' · 進行中'):''
}
async function workCmd(action,params){const raw=await cmd(action,params);return raw===undefined?undefined:JSON.parse(raw)}
const workMembers=()=>r.members.filter(m=>['claude','codex'].includes(m.provider)&&allowed(m.provider)&&state.installed[m.provider])
const workLevels=()=>[['read',T('只讀'),T('只能讀取資料夾裡的檔案，不會改動任何東西。')],['ask',T('每次詢問'),T('可以改檔和執行指令，但每次都會先問你。')],['auto',T('資料夾內自動'),T('直接修改資料夾裡的檔案，碰到其他有風險的事才問你。')]]
const levelName=v=>workLevels().find(x=>x[0]===v)?.[1]||''
function workList(){
 modal(T('工作模式'),T('<p>選一個資料夾，交代一件事，讓一位成員實際動手：讀檔、改檔、執行指令、查資料。有風險的步驟會先問你，改動可以復原。</p>')+
  '<div id="workTasks">'+(workHere().toReversed().map(t=>'<button type="button" class="devRow" data-a="workOpen:'+t.id+'"><b>'+h(t.rounds[0].goal.slice(0,90))+'</b><small>'+h(t.name)+' · '+h(t.rounds.at(-1).member.name)+'</small><span class="devState '+workTone(t)+'">'+tr(t.status)+'</span></button>').join('')||T('<p>還沒有工作。</p>'))+'</div>'+
  btn('workNew','plus',T('新增工作'),'outline'))
}
// The choices shared by a new task and a follow-up.
function workOptions(last){
 const list=workMembers(),kept=list.find(m=>m.id===last?.member.id)||list.find(m=>m.provider==='claude')||list[0],level=last?.level||'ask'
 return L`<div class="devPair"><label>執行的成員<select id="workMember">${list.map(m=>'<option value="'+h(m.id)+'" '+(m===kept?'selected':'')+'>'+h(m.name)+(m.name===providerName(m.provider)?'':' · '+h(providerName(m.provider)))+'</option>').join('')}</select></label><label>時間上限<select id="workMinutes">${[10,30,60].map(n=>'<option value="'+n+'" '+(n===(last?.minutes||30)?'selected':'')+'>'+n+T(' 分鐘')+'</option>').join('')}</select></label></div>
  <fieldset id="workLevel"><legend>權限</legend>${workLevels().map(([v,name,about])=>'<label><input type="radio" name="workLevel" value="'+v+'" '+(v===level?'checked':'')+'><span><b>'+name+'</b><small>'+about+'</small></span></label>').join('')}</fieldset>
  <label class="apiCheck"><input id="workWeb" type="checkbox" ${last?.web?'checked':''}> 可以上網查資料</label><small id="workNote" role="status"></small>`
}
const workChosen=()=>({member:el('workMember').value,level:document.querySelector('[name=workLevel]:checked').value,web:el('workWeb').checked,minutes:+el('workMinutes').value})
function workExplain(){
 const {member,level,web}=workChosen(),codex=r.members.find(m=>m.id===member)?.provider==='codex'
 el('workNote').textContent=[
  level==='read'?'':codex?T('Codex 的指令在隔離環境中執行，不能連網，也讀不到資料夾以外的檔案。'):T('Claude Code 在 Windows 上無法隔離指令，所以每個指令都會問你。'),
  codex?T('讀 PDF 需要電腦上有 pdftotext，PDF 建議交給 Claude Code。'):'',
  web?codex?T('搜尋詞會送到成員所屬的服務。'):T('搜尋詞會送到成員所屬的服務。常見的技術文件網站會直接開啟，其他網站會先問你。'):''].filter(Boolean).join(lang==='en'?' ':'')
}
const size=n=>n<1e6?Math.max(1,Math.round(n/1e3))+' KB':(n/1e6).toFixed(n<1e7?1:0)+' MB'
function workForm(){
 if(!workMembers().length)return modal(T('新增工作'),T('<p>工作模式目前支援 Claude Code 和 Codex。請先在「CLI 與 API」安裝並登入其中一個，並確認這個對話有它的成員。</p>'))
 modal(T('新增工作'),'<div id="devForm" class="workForm">'+L`<div class="devProject"><button type="button" id="workPick" class="outline">選擇資料夾</button><small id="workFound" role="status">建議選一個只放這次工作內容的資料夾。</small></div>
  <label>要做什麼<textarea id="workGoal" rows="5" required maxlength="8000" placeholder="例如：讀完資料夾裡的 PDF，整理成一份重點摘要，存成「摘要.md」。"></textarea></label>`+workOptions()+
  T('<small>工作比聊天使用更多額度。成員可以讀取這個資料夾裡的所有檔案，讀到的內容會送到它所屬的服務。</small><label class="apiCheck"><input id="workConsent" type="checkbox" required> 我確認資料夾裡沒有不能送出的機密</label>')+'</div><small role="alert" class="teamError"></small>',T('開始'),()=>{})
 const form=el('confirm'),start=form.querySelector('.primary')
 let info=null
 const check=()=>{
  const big=info&&!info.whole&&workChosen().level!=='read'
  form.querySelector('[role=alert]').textContent=big?T('這個資料夾太大，無法在執行前備份，只能用「只讀」。'):''
  start.disabled=!info||big
  workExplain()
 }
 form.onchange=check;check()
 el('workPick').onclick=async()=>{
  const button=el('workPick'),found=el('workFound')
  button.disabled=true;found.textContent=T('請在開啟的視窗選擇資料夾…')
  const got=await workCmd('workPick')
  if(!form.isConnected)return
  button.disabled=false
  if(got&&!got.cancelled)info=got
  found.innerHTML=info?h(info.path)+' · '+(info.whole?info.files+T(' 個檔案')+' · '+size(info.bytes):T('檔案很多'))+(info.secrets.length?'<br><b class="workWarn">'+T('注意：裡面有可能存放密碼或金鑰的檔案：')+h(info.secrets.join(lang==='en'?', ':'、'))+'</b>':''):T('尚未選擇資料夾。')
  check()
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(!info||start.disabled)return
  start.disabled=true
  const made=await workCmd('workStart',{token:info.token,goal:el('workGoal').value,consent:el('workConsent').checked,...workChosen()})
  if(!form.isConnected)return
  if(!made){start.disabled=false;return}
  $('dialog').close();workSoon(made.id)
 }
}
function workSoon(id,tries=20){
 if(workOf(id))return workView(id)
 if(tries)setTimeout(()=>workSoon(id,tries-1),100)
}
let workData=null,workSeen='',workAsks=''
const workIcons={read:'file-text',search:'search',edit:'copy',command:'terminal',web:'globe',other:'activity'}
const workVerb=s=>({read:T('讀取'),search:T('搜尋檔案'),edit:T('改檔'),command:T('執行'),web:T('查網路'),other:T('其他')})[s.kind]
function workStep(s){
 if(s.kind==='text')return '<li class="say">'+renderMessage(s.text)+'</li>'
 const first=s.text.split('\n')[0],more=s.text.includes('\n')||s.text.length>160||s.out
 const head=icon(workIcons[s.kind]||'activity')+'<span>'+workVerb(s)+' <code>'+h(first.slice(0,160))+(s.text.length>160||s.text.includes('\n')?'…':'')+'</code>'+(s.user==='no'?' <em>'+T('你拒絕了')+'</em>':s.user==='yes'?' <em class="dim">'+T('你允許了')+'</em>':'')+(s.state==='fail'&&s.user!=='no'?' <em>'+T('沒有成功')+'</em>':'')+'</span>'
 return '<li class="'+s.state+'">'+(more?'<details><summary>'+head+'</summary><pre class="devOut">'+(s.text===first&&s.text.length<=160?'':h(s.text)+(s.out?'\n\n':''))+h(s.out||'')+'</pre></details>':'<div>'+head+'</div>')+'</li>'
}
const deltaLines=x=>x.split('\n').map(l=>l[0]==='+'?'<ins>'+h(l)+'</ins>':l[0]==='-'?'<del>'+h(l)+'</del>':'<span>'+h(l)+'</span>').join('')
const workChanges=list=>'<div class="workChanges">'+list.map(f=>'<details><summary>'+(f.status==='A'?T('已新增'):f.status==='D'?T('已刪除'):T('已修改'))+' <code>'+h(f.path)+'</code></summary>'+(f.guarded?'<p class="workWarn">'+T('這個檔案會影響其他工具的行為，請看清楚內容。')+'</p>':'')+'<pre class="delta">'+(f.diff?deltaLines(f.diff):T('沒有可顯示的文字差異'))+'</pre></details>').join('')+'</div>'
function workAsk(q){
 const one=q.paths?.length===1
 const title=q.kind==='edit'?(q.fresh?T('想新增這個檔案'):one?T('想修改這個檔案'):T('想修改這些檔案')):q.kind==='command'?T('想執行這個指令'):T('想開啟這個網址')
 const warn=q.kind==='edit'?(q.outside?T('在你選的資料夾外面，之後無法自動復原。'):q.guarded?T('這個檔案會影響其他工具的行為，請看清楚內容。'):''):q.kind==='command'?(q.isolated?'':T('這個指令沒有隔離，可以碰到電腦上的其他檔案和網路。看不懂就先拒絕。')):T('網址會送到這個網站。確認裡面沒有你的資料。')
 const calm=q.kind==='command'&&q.isolated?T('會在隔離環境中執行，不能連網，也碰不到資料夾以外的檔案。'):''
 const always=q.kind==='edit'?T('這一輪都允許改檔'):q.kind==='command'?T('這一輪允許相同指令'):T('這一輪允許這個網站')
 return '<section class="workAsk" data-ask="'+h(q.id)+'"><h3>'+title+'</h3>'+(q.kind==='edit'?'<p>'+q.paths.map(x=>'<code>'+h(x)+'</code>').join('<br>')+'</p>'+(q.diff?'<pre class="delta">'+deltaLines(q.diff)+'</pre>':''):'<pre class="devOut">'+h(q.command??q.url)+'</pre>')+
  (q.reason?'<p>'+T('成員的說明：')+h(q.reason)+'</p>':'')+(warn?'<p class="workWarn">'+warn+'</p>':'')+(calm?'<small>'+calm+'</small>':'')+
  '<div class="workAnswers"><button type="button" class="outline" data-answer="no">'+T('拒絕')+'</button>'+(q.always?'<button type="button" class="outline" data-answer="always">'+always+'</button>':'')+'<button type="button" class="primary" data-answer="yes">'+T('允許一次')+'</button></div></section>'
}
function workView(id){
 if(!workOf(id))return workList()
 if(workData?.id!==id)workData=null
 workSeen=workAsks=''
 modal(T('工作模式'),'<div id="workView" data-id="'+h(id)+'"></div>');workDraw(true)
}
const workKey=t=>JSON.stringify({...t,asks:0,status:workBusy.includes(t.status)?'busy':t.status})
async function workDraw(jump){
 const box=el('workView'),t=box&&workOf(box.dataset.id)
 if(!t)return box&&workList()
 const key=workKey(t)
 if(key!==workSeen){
  workSeen=key
  const got=await workCmd('workRead',{id:t.id})
  if(el('workView')!==box||workSeen!==key)return
  if(got){workData=got;workPage(box,t,jump)}
 }
 workState();workQuestions()
}
function workPage(box,t,jump){
 const busy=workBusy.includes(t.status),note=el('workMore')?.value||'',end=t.rounds.length-1,back=t.rounds.findLastIndex(x=>x.changed&&!x.undone)
 box.innerHTML='<small class="path">'+h(t.folder)+'</small><div class="line" id="workState"></div>'+t.rounds.map((x,n)=>{
  const d=workData.rounds[n]||{steps:[],answer:''},now=busy&&n===end
  return '<article class="workRound"><p class="devGoal">'+h(x.goal)+'</p><small>'+h(x.member.name)+' · '+levelName(x.level)+(x.web?T(' · 可上網'):'')+(x.seconds?' · '+(x.seconds<60?x.seconds+T(' 秒'):Math.round(x.seconds/60)+T(' 分鐘')):'')+'</small>'+
   (now?'<ol class="workSteps" id="workNow"></ol><div id="workLive"></div><div id="workAsks"></div>':
    (d.steps.length?'<details><summary>'+T('過程')+' · '+L`${d.steps.filter(s=>s.kind!=='text').length} 個步驟`+'</summary><ol class="workSteps">'+d.steps.map(workStep).join('')+'</ol></details>':'')+
    (x.error?'<p class="workWarn">'+h(tr(x.error))+'</p>':'')+(d.answer?'<div class="workAnswer">'+renderMessage(d.answer)+'</div>':'')+
    (x.lost?'<p class="workWarn">'+T('無法比對這次的改動，請自行檢查資料夾。')+'</p>':'')+
    (x.changed?'<h3>'+(x.undone?T('已復原的改動'):T('改動的檔案'))+' · '+x.changed+'</h3>'+(d.changes?workChanges(d.changes):T('<small>改動紀錄不在這台電腦上。</small>'))+(!busy&&n===back&&d.changes?'<button type="button" class="outline" id="workUndo">'+T('復原這次的改動')+'</button>':''):
     x.level!=='read'&&!x.lost?T('<small>沒有改動資料夾裡的檔案。</small>'):''))+'</article>'
 }).join('')+(busy?'':workMembers().length?'<form id="workNext" class="workForm">'+L`<label>接著做<textarea id="workMore" rows="3" required maxlength="8000" placeholder="補充要求或下一步。可以換另一位成員接手。"></textarea></label>`+'<details><summary>'+T('成員與權限')+'</summary>'+workOptions(t.rounds[end])+'</details><button class="primary">'+T('繼續')+'</button></form>':T('<p>這個對話沒有可用的 Claude Code 或 Codex 成員。</p>'))+
  (busy?'':'<button type="button" id="workRemove" class="danger">'+T('刪除紀錄')+'</button>')+btn('work','',T('所有工作'),'devBack')
 if(busy)workSteps(jump)
 else{
  workAsks=''
  if(el('workMore')){
   el('workMore').value=note;el('workNext').onchange=workExplain;workExplain()
   el('workNext').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.primary');b.disabled=true;if(await workCmd('workAgain',{id:t.id,goal:el('workMore').value,...workChosen()})){if(el('workMore'))el('workMore').value=''}else b.disabled=false}
  }
  if(el('workUndo'))el('workUndo').onclick=()=>modal(T('復原這次的改動？'),T('<p>修改和刪除的檔案會回到執行前的內容，新增的檔案會移出資料夾，保留在這項工作的紀錄中。資料夾以外的改動和指令的其他影響無法復原。</p>'),T('確認復原'),async()=>{const x=await workCmd('workUndo',{id:t.id,round:back});if(x)toast(T('已復原 ')+x.count+T(' 個檔案。'));workView(t.id)})
  el('workRemove').onclick=()=>modal(T('刪除紀錄？'),T('<p>會刪除這項工作的過程、回答和備份，之後無法再復原它的改動。資料夾裡的檔案不受影響。</p>'),T('確認刪除'),async()=>{await cmd('workRemove',{id:t.id});setTimeout(workList,150)})
 }
 const last=box.querySelector('.workRound:last-of-type')
 if(jump&&t.rounds.length>1)last?.scrollIntoView({block:'start'})
}
function workState(){
 const box=el('workState'),t=box&&workOf(el('workView').dataset.id)
 if(!t||box.dataset.now===t.status)return
 box.dataset.now=t.status
 box.innerHTML='<span class="devState '+workTone(t)+'" role="status">'+tr(t.status)+'</span>'+(workBusy.includes(t.status)?'<button type="button" class="outline" id="workStop">'+icon('square')+T('停止')+'</button>':'')
 if(el('workStop'))el('workStop').onclick=async e=>{const b=e.currentTarget;b.disabled=true;await cmd('workStop',{id:t.id});b.disabled=false}
}
// Keeps following the newest step unless the user has scrolled up.
function workFollow(draw,force){
 const d=$('dialog'),low=d.scrollHeight-d.scrollTop-d.clientHeight<90
 draw()
 if(low||force)d.scrollTop=d.scrollHeight
}
function workSteps(force){
 const box=el('workNow');if(!box)return
 workFollow(()=>{
  const open=new Set([...box.children].flatMap((x,i)=>x.querySelector('details[open]')?[i]:[]))
  box.innerHTML=workData.rounds.at(-1).steps.map(workStep).join('')||'<li class="run"><div>'+T('正在準備…')+'</div></li>'
  for(const i of open)box.children[i]?.querySelector('details')?.setAttribute('open','')
  el('workLive').innerHTML=workData.live?renderMessage(workData.live):''
 },force)
}
function workQuestions(){
 const box=el('workAsks'),t=box&&workOf(el('workView').dataset.id)
 if(!t)return
 const ids=(t.asks||[]).map(q=>q.id).join()
 if(ids===workAsks)return
 workAsks=ids
 workFollow(()=>box.innerHTML=(t.asks||[]).slice(0,1).map(workAsk).join('')+(t.asks?.length>1?'<small>'+T('後面還有 ')+(t.asks.length-1)+T(' 個步驟等你確認。')+'</small>':''),!!ids)
 // A question that replaces another must not take a click meant for the first.
 for(const b of box.querySelectorAll('[data-answer]')){
  b.disabled=true;setTimeout(()=>b.disabled=false,500)
  b.onclick=async()=>{
   const ask=b.closest('.workAsk'),all=ask.querySelectorAll('button')
   all.forEach(x=>x.disabled=true)
   if(await workCmd('workAnswer',{id:t.id,ask:ask.dataset.ask,ok:b.dataset.answer!=='no',always:b.dataset.answer==='always'})===undefined&&ask.isConnected)all.forEach(x=>x.disabled=false)
  }
 }
}
function workLive(x){
 const round=workData?.id===x.id&&workData.rounds.at(-1)
 if(!round||!el('workNow'))return
 if('live' in x)workData.live=x.live
 if(x.drop)round.steps=round.steps.filter(s=>s.id!==x.drop)
 if(x.step){const i=round.steps.findIndex(s=>s.id===x.step.id);if(i<0)round.steps.push(x.step);else round.steps[i]=x.step}
 workSteps()
}
const workTitle=document.title
function workChanged(){
 const wait=(state.work||[]).find(t=>t.status==='等你確認'),open=$('dialog').open&&el('workView')
 document.title=wait?T('等你確認')+' · '+workTitle:workTitle
 const bar=el('workBar'),show=wait&&!(open&&open.dataset.id===wait.id)
 bar.hidden=!show
 if(show){bar.innerHTML='<span>'+h(wait.name)+T('：成員需要你確認一個步驟')+'</span>'+btn('workOpen:'+wait.id,'',T('查看'))}
 if(open)workDraw()
}
document.querySelector('dialog').addEventListener('close',()=>setTimeout(()=>state&&workChanged()))

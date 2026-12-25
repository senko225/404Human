// API connections: list, add, edit, remove. The key field is write-only; the server never sends a key back.
const apiPresets=[
 ['OpenAI','openai','https://api.openai.com/v1'],
 ['Anthropic','anthropic','https://api.anthropic.com/v1'],
 ['Gemini','openai','https://generativelanguage.googleapis.com/v1beta/openai'],
 ['DeepSeek','openai','https://api.deepseek.com'],
 ['OpenRouter','openai','https://openrouter.ai/api/v1'],
 ['Ollama','openai','http://127.0.0.1:11434/v1']
]
const apiMark=()=>'<div class="avatar"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+paths.api+'"/></svg></div>'
Object.assign(actions,{apis:()=>apiList(),newApi:()=>apiEditor()})
function apiList(){
 const list=state.apis.filter(c=>!c.off),use=['cli','api'].includes(state.use)?state.use:'both',busy=!!state.active||!!state.review
 modal(T('CLI 與 API'),'<h3>'+T('這個程式可以呼叫')+'</h3><div id="useChoices" role="radiogroup" aria-label="'+T('使用來源')+'">'+[['both',T('CLI 和 API'),T('兩種成員可以在同一輪混用')],['cli',T('只用 CLI'),T('使用 CLI 已登入的帳號，不呼叫 API 連線')],['api',T('只用 API'),T('不使用 CLI 的訂閱額度')]].map(([id,name,note])=>'<label><input type="radio" name="use" value="'+id+'" '+(id===use?'checked ':'')+(busy?'disabled':'')+'><span><b>'+name+'</b><small>'+note+'</small></span></label>').join('')+'</div><small id="useNote" role="status">'+(busy?T('請等協作結束後再設定。'):T('適用於所有對話。關閉的來源不會被呼叫，成員和設定會保留。主管：')+h(providerName(state.manager.boss)))+'</small><h3>CLI</h3><div id="cliList"><small role="status">'+T('檢查中…')+'</small></div><h3>'+T('API 連線')+'</h3>'+T('<p>API 成員可以和 CLI 成員在同一輪一起回答。費用由 API 服務依用量計算，和訂閱方案分開。</p>')+
  (list.length?list.map((c,i)=>'<div class="line apiRow">'+apiMark()+'<div><b>'+h(c.name)+'</b><small>'+h(c.model)+' · '+(c.ready?T('可以使用'):T('需要金鑰'))+'</small><small>'+h(c.base)+'</small></div><button type="button" class="outline" data-api="'+i+'">'+T('編輯')+'</button></div>').join(''):T('<p>還沒有 API 連線。</p>'))+
  btn('newApi','plus',T('新增 API 連線'),'outline'))
 drawHealth();checkHealth()
 for(const n of el('popup').querySelectorAll('[name=use]'))n.onchange=async()=>{
  el('useNote').textContent=T('儲存中…')
  const done=await cmd('setUse',{use:n.value})
  if(!el('useChoices'))return
  if(done!==undefined)state.use=n.value
  // The new Lead arrives with the next update from the server.
  setTimeout(()=>{if(el('useChoices')){apiList();el('popup').querySelector('[name=use]:checked')?.focus()}},150)
 }
 for(const b of el('popup').querySelectorAll('[data-api]'))b.onclick=()=>apiEditor(list[b.dataset.api])
}
function apiEditor(old){
 const scope=room
 modal(old?T('編輯 API 連線'):T('新增 API 連線'),L`<div id="apiForm">
  ${old?'':'<label>'+T('服務')+'<select id="apiPreset">'+apiPresets.map((p,i)=>'<option value="'+i+'">'+p[0]+'</option>').join('')+'<option value="">'+T('其他')+'</option></select></label>'}
  <label>名稱<input id="apiName" required maxlength="24"></label>
  <label>API 網址<input id="apiBase" required maxlength="300" spellcheck="false"></label>
  <label>API 格式<select id="apiKind"><option value="openai">OpenAI 相容</option><option value="anthropic">Anthropic</option></select></label>
  <label>API 金鑰<input id="apiKey" type="password" maxlength="500" autocomplete="off" spellcheck="false"></label>
  <small id="apiKeyNote"></small>
  <label>模型 ID<input id="apiModel" required maxlength="90" list="apiModels" spellcheck="false" placeholder="可先讀取清單再選"></label><datalist id="apiModels"></datalist>
  <button type="button" id="apiFetch" class="outline">檢查連線並讀取模型</button><small id="apiFound" role="status"></small>
  <label class="apiCheck"><input id="apiImages" type="checkbox"> 這個模型可以看圖片</label>
  ${old?'':'<label class="apiCheck"><input id="apiJoin" type="checkbox" checked> '+T('同時加入目前對話')+'</label>'}
  <small>金鑰會用 Windows 帳戶加密，只存在這台電腦。提問內容、附件文字和相關記憶會送到上方網址。讀取模型不會送出對話。</small>
  </div><small role="alert" class="teamError"></small>`,T('儲存'),()=>{})
 const form=el('confirm'),error=form.querySelector('[role=alert]'),name=el('apiName'),base=el('apiBase'),kind=el('apiKind'),key=el('apiKey'),model=el('apiModel'),images=el('apiImages'),preset=el('apiPreset'),found=el('apiFound')
 const here=()=>form.isConnected&&$('dialog').open
 const local=()=>/^http:\/\/(127\.0\.0\.1|localhost|\[::1\])[:/]/i.test(base.value)
 const note=()=>{
  const kept=old?.keyed&&old.base===base.value.trim()
  key.required=!kept&&!local()
  key.placeholder=kept?T('已儲存，留空則不變更'):''
  el('apiKeyNote').textContent=local()?T('本機服務通常不需要金鑰。'):''
 }
 if(old){name.value=old.name;base.value=old.base;kind.value=old.kind;model.value=old.model;images.checked=!!old.images}
 else preset.onchange=()=>{
  const p=apiPresets[preset.value]
  name.value=p?.[0]||'';kind.value=p?.[1]||'openai';base.value=p?.[2]||''
  model.value='';el('apiModels').innerHTML='';found.textContent='';note()
 }
 preset?.onchange()
 base.oninput=note;note()
 const draft=()=>({...(old?{id:old.id}:{}),name:name.value,kind:kind.value,base:base.value,model:model.value,images:images.checked,key:key.value})
 async function post(action,body){
  const response=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,room:scope,...body})})
  const text=await response.text()
  if(!response.ok)throw Error(text)
  return text
 }
 async function guard(work){
  if(form.dataset.busy)return
  form.dataset.busy='yes';error.textContent=''
  const nodes=[...form.querySelectorAll('button:enabled,input:enabled,select:enabled')]
  nodes.forEach(n=>n.disabled=true)
  try{await work()}catch(e){error.textContent=e instanceof TypeError?T('連線失敗，請確認本機服務。'):tr(e.message)}
  finally{delete form.dataset.busy;nodes.forEach(n=>n.disabled=false)}
 }
 el('apiFetch').onclick=()=>guard(async()=>{
  found.textContent=T('檢查中…')
  try{
   const rows=JSON.parse(await post('apiModels',draft()))
   if(!here())return
   el('apiModels').innerHTML=rows.map(m=>'<option value="'+h(m.model)+'">'+h(m.name)+'</option>').join('')
   found.textContent=T('已連線，找到 ')+rows.length+T(' 個模型。請在模型 ID 欄選擇或輸入。')
  }catch(e){found.textContent='';throw e}
 })
 form.onsubmit=e=>{
  e.preventDefault()
  guard(async()=>{
   const saved=JSON.parse(await post('saveApi',{...draft(),join:!!el('apiJoin')?.checked}))
   key.value=''
   if(here())$('dialog').close()
   toast(state.use==='cli'?T('已儲存。目前設為只用 CLI，要使用它請在「CLI 與 API」變更。'):saved.joined?T('已儲存，並加入目前對話。'):T('已儲存。可在「協作成員」選擇要參與的成員。'))
  })
 }
 if(old){
  const drop=document.createElement('button')
  drop.type='button';drop.id='apiRemove';drop.className='danger';drop.textContent=T('移除連線和金鑰')
  drop.onclick=()=>modal(T('移除 API 連線？'),'<p><b>'+h(old.name)+'</b></p>'+T('<p>會刪除這台電腦上的金鑰。使用它的成員會留在名單，但無法再回答。對話紀錄不受影響。</p>'),T('確認移除'),async()=>{if(await cmd('removeApi',{id:old.id}))toast(T('已移除。'))})
  form.append(drop)
 }
}

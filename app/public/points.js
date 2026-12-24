/* What a reader can do with one point: check who said it, ask about it, keep it. */
// Text overlap only. No model is asked, so a quote is always something a member really wrote.
const common=new Set('the and that this with for are was but not you your they have from will can its their what which when than then there into about would should could each more most only also just been'.split(' '))
// Chinese is compared by neighbouring characters, everything else by its longer words.
const pairsOf=text=>{if(!/\p{Script=Han}/u.test(text))return new Set((text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]).filter(w=>!common.has(w)).map(w=>w.replace(/(?:ing|ed|es|s|ly)$/,'')));const s=text.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),out=new Set();for(let i=0;i<s.length-1;i++)out.add(s.slice(i,i+2));return out}
function closestQuote(point,answer){
 const wanted=pairsOf(point)
 let best={score:0,text:''}
 for(const piece of answer.match(/(?:[^。！？!?；;\n.]|\.(?!\s))+[。！？!?；;.]?/g)||[]){
  if(/^\s*https?:/.test(piece))continue
  const have=pairsOf(piece)
  if(have.size<3)continue
  let shared=0
  for(const x of have)if(wanted.has(x))shared++
  const score=shared/Math.sqrt(wanted.size*have.size)
  if(score>best.score)best={score,text:piece.trim()}
 }
 return best
}
function quotesFor(point,answers){
 const named=answers.filter(a=>point.includes(a.name))
 const plain=s=>answers.reduce((s,a)=>s.replaceAll(a.name,''),s)
 // When a point sets members against each other, each is checked against the part about them.
 const about=a=>point.split(/[；;。]|\.\s/).filter(s=>s.includes(a.name)).join(' ')||point
 return (named.length?named:answers).map(a=>({...a,...closestQuote(plain(named.length>1?about(a):point),a.text)})).filter(a=>a.score>=.2)
}
if(typeof module!=='undefined')module.exports={closestQuote,quotesFor}
else{
 const guessed=/^(大家可能都漏了|可以接[著着]想|怎[麼么]分出高下|你可以怎[麼么][決决]定|What everyone may have missed|Worth thinking about|How to tell who is right|How you could decide)/i
 window.markPoints=()=>{
  for(const article of transcript.querySelectorAll('article.conclusion:not([data-points])')){
   if(!comparisonAt(Number(article.dataset.position)))continue
   article.dataset.points='yes'
   for(const [item,li] of article.querySelectorAll('.messageBody li').entries()){
    const text=li.textContent.trim()
    if(text.length<4)continue
    const button=document.createElement('button')
    button.type='button';button.className='pointMore';button.textContent='⋯'
    button.title=T('看原文、追問或收藏')
    button.setAttribute('aria-label',T('看原文、追問或收藏：')+text.slice(0,30))
    button.setAttribute('aria-expanded','false')
    button.onclick=()=>togglePoint(li,button,text,article,item)
    li.append(' ',button)
   }
  }
 }
 function togglePoint(li,button,text,article,item){
  const open=li.querySelector('.pointPanel')
  if(open){open.remove();button.setAttribute('aria-expanded','false');return}
  const position=Number(article.dataset.position),round=comparisonAt(position)
  if(!round)return
  const section=li.parentElement.previousElementSibling?.textContent.trim()||''
  const own=guessed.test(section)||/推[測测]|\b(?:my )?guess\b/i.test(text)
  const answers=round.steps.filter(s=>s.kind===s.role&&s.status==='已完成').map(s=>({id:s.role,name:names[s.role],position:s.reply,text:r.history[s.reply].text}))
  // Quotes the organiser picked were already checked against the answers. Members it left out are matched by text.
  const picked=own?[]:(round.steps.findLast(s=>s.kind==='end'&&s.reply===position)?.quotes||[]).filter(q=>q.item===item).flatMap(q=>answers.filter(a=>a.position===q.reply).map(a=>({...a,text:q.text})))
  const left=own?[]:quotesFor(text,answers).filter(a=>!picked.some(q=>q.id===a.id)&&(!picked.length||text.includes(a.name)))
  const quote=q=>'<button type="button" class="quote" data-origin="'+q.position+T('" title="跳到完整回答"><b>')+h(q.name)+'</b>'+h(q.text)+'</button>'
  const found=(picked.length?T('<small>整理時引用的原話，已核對確實出現在回答中</small>')+picked.map(quote).join(''):'')+(left.length?T('<small>最接近的原話，依文字比對，可能不完全對應</small>')+left.map(quote).join(''):'')
  const panel=document.createElement('div')
  panel.className='pointPanel'
  panel.innerHTML=(own?T('<small>這是整理時補充的內容，不是成員的原話。</small>'):found?found:T('<small>找不到接近的原話。可能是整理時換了說法，請對照完整回答：</small><div class="pointActions">')+answers.filter((a,_,all)=>!all.some(x=>text.includes(x.name))||text.includes(a.name)).map(a=>'<button type="button" data-origin="'+a.position+'">'+h(a.name)+'</button>').join('')+'</div>')+T('<div class="pointActions"><button type="button" class="ask">追問這點</button><button type="button" class="keep">收藏</button></div>')
  panel.querySelector('.ask').onclick=()=>askPoint(text,position)
  panel.querySelector('.keep').onclick=()=>keep(position,text)
  li.append(panel)
  button.setAttribute('aria-expanded','true')
 }
 function askPoint(text,position){
  if(getCollab()!=='compare')chooseMode('compare')
  replyDrafts.set(room,{room,position,time:r.history[position].time})
  // Names stay readable without an @, which would leave the others out.
  const line=T('追問：「')+text.replaceAll('@','')+T('」\n'),field=el('input')
  field.value=(line+field.value.replace(/^(?:追[問问]：[「“]|Follow-up: “).*[」”]\n?/,'')).slice(0,2400)
  drawReply();voiceUI()
  field.focus();field.setSelectionRange(field.value.length,field.value.length)
 }
 async function keep(position,text){
  if(await cmd('idea',{op:'add',position,time:r.history[position].time,text}))toast(T('已收藏，可在「想法收藏」整理'))
 }
 let picked=''
 document.addEventListener('pointerdown',e=>{
  const button=e.target.closest('[data-keep]')
  if(!button)return
  const s=getSelection(),body=button.closest('article').querySelector('.messageBody')
  picked=s.rangeCount&&body.contains(s.anchorNode)&&body.contains(s.focusNode)?s.toString().trim():''
 })
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-keep]')
  if(!button)return
  const position=Number(button.dataset.keep),text=picked||r.history[position].text
  picked=''
  if(text.length>1200)return toast(T('這則訊息較長，請先選取要收藏的段落。'))
  void keep(position,text)
 })
 const roomOf=idea=>state.projects.flatMap(x=>x.rooms).find(x=>x.id===idea.room&&x.history[idea.position]?.time===idea.time)
 const shown=()=>{
  const q=el('ideaQuery').value.trim().toLowerCase()
  return (state.ideas||[]).filter(x=>(x.text+x.note+x.source+x.by).toLowerCase().includes(q)).reverse()
 }
 function drawIdeas(){
  const list=shown()
  el('ideaExport').disabled=!list.length
  el('ideaList').innerHTML=list.map(x=>'<div class="entry idea" data-id="'+x.id+'"><div class="ideaText">'+renderMessage(x.text)+'</div><small>'+h(tr(x.by)+' · '+x.source)+' · '+new Date(x.kept).toLocaleDateString(locale)+T('</small><textarea rows="1" maxlength="600" aria-label="我的想法" placeholder="寫下你的想法">')+h(x.note)+'</textarea><div>'+(roomOf(x)?T('<button type="button" class="ideaOpen">查看原對話</button>'):'')+T('<button type="button" class="ideaRemove danger">移除</button></div></div>')).join('')||'<p>'+(state.ideas?.length?T('找不到符合的想法。'):T('還沒有收藏。在對照結論按「⋯」，或在任何回覆按「收藏」。'))+'</p>'
  for(const box of el('ideaList').querySelectorAll('.idea')){
   const idea=list.find(x=>x.id===box.dataset.id),note=box.querySelector('textarea'),remove=box.querySelector('.ideaRemove')
   note.onchange=async()=>{if(await cmd('idea',{op:'note',id:idea.id,note:note.value}))toast(T('想法已儲存'))}
   if(box.querySelector('.ideaOpen'))box.querySelector('.ideaOpen').onclick=()=>{
    $('dialog').close()
    if(room!==idea.room)move(idea.room)
    const link=document.createElement('button')
    link.dataset.origin=idea.position;link.hidden=true
    document.body.append(link);link.click();link.remove()
   }
   // A second press removes it, so one slip never loses a note.
   remove.onclick=async()=>{
    if(!remove.dataset.sure){remove.dataset.sure='yes';remove.textContent=T('確定移除？');return}
    if(await cmd('idea',{op:'remove',id:idea.id})){state.ideas=state.ideas.filter(x=>x.id!==idea.id);if(el('ideaList'))drawIdeas()}
   }
  }
 }
 actions.ideas=()=>{
  modal(T('想法收藏'),T('<div class="line"><input type="search" id="ideaQuery" placeholder="搜尋想法、備註或來源" aria-label="搜尋想法"><button type="button" id="ideaExport" class="outline">匯出筆記</button></div><div id="ideaList"></div>'))
  el('ideaQuery').oninput=drawIdeas
  el('ideaExport').onclick=()=>{
   const groups=Map.groupBy(shown().reverse(),x=>x.source)
   const body=T('# 想法筆記\n\n')+[...groups].map(([source,list])=>'## '+source+'\n\n'+list.map(x=>x.text+'\n\n'+(x.note?T('> 我的想法：')+x.note.replaceAll('\n','\n> ')+'\n\n':'')+'*'+tr(x.by)+T('，')+new Date(x.time).toLocaleDateString(locale)+'*').join('\n\n---\n\n')).join('\n\n')+'\n'
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([body],{type:'text/markdown'}));a.download=T('想法筆記.md');a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  drawIdeas()
 }
 if(state){stamp='';view=null;render()}
}

// Only the first public envelope is eligible. Trailing memory, plans and logs are private.
const reserved=/<\s*\/?\s*(?:public|memory|effort|thinking|analysis|tool_use|private)\b|"(?:category|body)"\s*:/i
// Models sometimes emit a few stray characters first. Drop them, but only if at most 20 characters on one line and free of markup.
const stray='[^<>{}\\[\\]`"\\r\\n]{0,20}\\s*'
// "in <public> tags" is a draft talking about the tag, not an opening.
const opening=new RegExp('^'+stray+'(?<![^\\s.。!！?？][ \\t]{1,20})<public>','i'),mayOpen=new RegExp('^'+stray+'$')
// A model may write a draft before its reply. The draft stays private; the reply counts only when a
// single envelope closes and its opening tag starts a line or follows a finished sentence, so a tag quoted inside a draft is no opening.
function afterDraft(text){
 const ends=text.match(/<\/public>/gi)
 if(ends?.length!==1)return ''
 const before=text.slice(0,text.search(/<\/public>/i)),at=before.toLowerCase().lastIndexOf('<public>')
 return at>0&&/[\n.。!！?？][ \t]*$/.test(before.slice(0,at))?text.slice(at):''
}
// Seen from Claude Code: "Model: <public>…</public>". One bare word and a colon, then exactly one envelope and nothing else.
// Judged only on the finished reply, so nothing of it is previewed.
function afterLabel(text){
 const at=text.match(/^[a-z]{1,12}[:：][ \t]*(?=<public>)/i)?.[0].length
 return at&&text.match(/<public>/gi).length===1&&/^[^]*<\/public>\s*$/i.test(text)&&text.match(/<\/public>/gi).length===1?text.slice(at):''
}
export function publicAnswer(raw){
 let text=typeof raw==='string'?raw.trimStart():''
 text=afterLabel(text)||text
 if(!/^<public>/i.test(text))text=afterDraft(text)||text
 const open=text.match(opening)?.[0]
 if(!open)throw Error('公開回覆格式不完整，已隱藏內容。（開頭不是公開標記）')
 const match=text.slice(open.length).match(/^([\s\S]*?)<\/public>/i)
 if(!match)throw Error('公開回覆格式不完整，已隱藏內容。（公開內容未結束）')
 if(reserved.test(match[1])||!match[1].trim())throw Error('公開回覆格式不完整，已隱藏內容。（內容空白或混入內部標記）')
 return match[1].trim()
}

// Emit replaceable snapshots, never log lines or unparsed fragments.
// Partial previews stop where a private tag or memory JSON starts or could be starting.
// Ordinary quotes, brackets and comparisons keep flowing.
const tags=['public','memory','effort','thinking','analysis','tool_use','private'],keys=['category','body']
export function safePart(text){
 for(const m of text.matchAll(/[<"]/g)){
  const rest=text.slice(m.index)
  if(m[0]==='<'){
   const [all,word]=rest.match(/^<\s*\/?\s*([a-z_]*)/i),name=word.toLowerCase()
   if(tags.includes(name)||all===rest&&tags.some(t=>t.startsWith(name)))return text.slice(0,m.index)
  }else{
   const [all,word,quote,colon]=rest.match(/^"([a-z]*)("?)\s*(:?)/i),name=word.toLowerCase()
   if(quote?keys.includes(name)&&(colon||all===rest):all===rest&&keys.some(k=>k.startsWith(name)))return text.slice(0,m.index).replace(/[\[{,\s]+$/,'')
  }
 }
 return text.replace(/[\[{][\[{\s]*$/,'')
}
export function publicText(emit,signal){
 let raw='',last='',closed=false
 function add(text){
  if(closed||typeof text!=='string'||!text)return
  raw+=text
  if(raw.length>10000){closed=true;return}
  const start=raw.trimStart()
  const open=start.match(opening)?.[0]
  if(!open){
   const at=start.indexOf('<'),tag=at<0?'':start.slice(at).toLowerCase()
   if(!mayOpen.test(at<0?start:start.slice(0,at))||!'<public>'.startsWith(tag))closed=true
   return
  }
  let next
  if(/<\/public>/i.test(start)){
   closed=true
   try{next=publicAnswer(start)}catch{return}
  }else{
   next=safePart(start.slice(open.length)).trim()
  }
  if(next&&next!==last&&!signal?.aborted){last=next;emit(next)}
 }
 // Each message starts afresh; notes before a search must not block the answer.
 return {add,reset(){raw='';closed=false},mute(){closed=true}}
}
// Antigravity repeats one step index while it writes a message.
export function publicStream(provider,emit,signal){
 let buffer='',closed=false,block=null,step
 const text=publicText(emit,signal),append=text.add
 function record(line){
  let ev
  try{ev=JSON.parse(line)}catch{return}
  if(provider==='codex'){
   if(ev?.type==='item.completed'&&ev.item?.type==='agent_message'&&
      (!ev.item.phase||ev.item.phase==='final_answer')){
    text.reset();append(ev.item.text)
   }
   return
  }
  if(provider==='agy'){
   const s=ev?.event==='step_update'&&ev.step_update
   if(s?.step_type!=='agent_response'||typeof s.text_delta!=='string')return
   if(step!==s.step_index){step=s.step_index;text.reset()}
   append(s.text_delta)
   return
  }
  if(provider!=='claude'||ev?.type!=='stream_event'||ev.parent_tool_use_id!=null)return
  const event=ev.event
  if(!Number.isInteger(event?.index))return
  if(event.type==='content_block_start'&&event.content_block?.type==='text'&&block===null){
   block=event.index
   append(event.content_block.text)
  }else if(block===event.index){
   if(event.type==='content_block_delta'&&event.delta?.type==='text_delta')append(event.delta.text)
   if(event.type==='content_block_stop')block=null
  }
 }
 return chunk=>{
  if(closed||signal?.aborted)return
  buffer+=chunk
  const lines=buffer.split('\n')
  buffer=lines.pop()
  for(const line of lines){
   if(closed||signal?.aborted)break
   record(line)
  }
  if(buffer.length>2000000)closed=true
 }
}

export function supportsPartials(help){
 return ['--include-partial-messages','--output-format','--verbose','stream-json'].every(flag=>help.split(/[^a-z0-9_-]+/i).includes(flag))
}
export function claudeFlags(flags,partial){
 const result=[...flags]
 if(partial){
  if(!result.includes('--verbose'))result.push('--verbose')
  result.push('--include-partial-messages')
 }
 return {flags:result,stream:partial||flags.includes('stream-json')}
}

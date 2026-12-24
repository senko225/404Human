// Codex sends text while writing only through its app server. That server reads the user's own config,
// so outside tools are switched off by name and counted before any question is sent.
// Until then any doubt returns to `codex exec`; nothing has been charged at that point.
export function mcpOff(listing){
 return JSON.parse(listing).filter(x=>x.enabled!==false).flatMap(({name})=>{
  if(!/^[\w-]+$/.test(name))throw Error('unexpected server name')
  return ['-c','mcp_servers.'+name+'.enabled=false']
 })
}
const quiet=new Set(['userMessage','reasoning','agentMessage'])
// send(object), text.add/reset for the preview, end({answer}|{error}|{retry:true})
export function codexChat({prompt,images=[],cwd,model,effort,web=false},send,text,end){
 let asked=false,thread='',answer='',over=false
 const finish=x=>{if(!over){over=true;end(x)}}
 const doubt=()=>finish(asked?{error:'CLI 版本或參數不相容'}:{retry:true})
 send({id:1,method:'initialize',params:{clientInfo:{name:'404human',version:'1'}}})
 function handle(line){
  if(over||!line.trim())return
  let m
  try{m=JSON.parse(line)}catch{return}
  // The server asking for something means a tool wants approval. Members never get one.
  if(m.method&&m.id!==undefined)return finish(asked?{error:'Codex 要求使用工具，已停止'}:{retry:true})
  if(m.id!==undefined&&m.error)return finish(asked?{error:String(m.error.message||'')}:{retry:true})
  const p=m.params
  if(m.id===1){send({method:'initialized'});send({id:2,method:'model/list',params:{}})}
  else if(m.id===2){
   // Same default as exec: the catalog's, not the one in the user's config.
   const base=model?null:m.result?.data?.find(x=>x.isDefault)
   if(!model&&!base)return doubt()
   if(base){model=base.model;effort||=base.defaultReasoningEffort}
   send({id:3,method:'thread/start',params:{cwd,sandbox:'read-only',approvalPolicy:'never',ephemeral:true,model}})
  }else if(m.id===3){
   thread=m.result?.thread?.id
   if(!thread||m.result.model!==model)return doubt()
   send({id:4,method:'mcpServerStatus/list',params:{threadId:thread}})
  }else if(m.id===4){
   const list=m.result?.data
   if(!Array.isArray(list)||m.result.nextCursor||list.some(s=>Object.keys(s.tools||{}).length))return doubt()
   asked=true
   send({id:5,method:'turn/start',params:{threadId:thread,...(effort?{effort}:{}),input:[{type:'text',text:prompt},...images.map(path=>({type:'localImage',path}))]}})
  }else if(p?.threadId!==thread||!asked)return
  else if(m.method==='item/started'||m.method==='item/completed'){
   const {type,phase,text:full}=p.item
   if(!quiet.has(type)&&!(web&&type==='webSearch'))return finish({error:'Codex 要求使用工具，已停止'})
   if(type!=='agentMessage')return
   if(phase==='commentary'){text.mute();return}
   if(m.method==='item/started')text.reset()
   else{answer=full;text.reset();text.add(full)}
  }else if(m.method==='item/agentMessage/delta')text.add(p.delta)
  else if(m.method==='turn/completed'){
   if(p.turn.status==='completed')finish({answer})
   else finish({error:JSON.stringify(p.turn.error||p.turn.status)})
  }
 }
 return Object.assign(handle,{asked:()=>asked})
}

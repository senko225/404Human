// One CLI working with real tools in a folder the user chose. Every question it has about permission comes back here.
// No option that skips permission checks is ever used, and the user's own hooks, rules and connected apps stay out.
import {spawn,spawnSync} from 'node:child_process'
import {isAbsolute,join,relative,resolve,dirname} from 'node:path'
import * as cli from './cli.mjs'
import {codexLock} from './lock.mjs'
import * as isolate from './isolate.mjs'
import {lineDiff,plain} from './folders.mjs'

export const levels=['read','ask','auto']
export const workers=['claude','codex']
const clip=(s,n)=>{s=String(s??'');return s.length>n?s.slice(0,n)+'…':s}
const tail=(s,n=1500)=>{s=String(s??'').replace(/\x1b\[[0-9;?]*[a-zA-Z]/g,'').replaceAll('\r','').trim();return s.length>n?'…'+s.slice(-n):s}
// '' is the folder itself, null is outside it.
export function within(folder,path){
 const r=relative(folder,resolve(folder,path))
 return r===''?'':r.startsWith('..')||isAbsolute(r)?null:r.replaceAll('\\','/')
}
// Files that change what tools do on their own. They are asked about even when edits are allowed.
export const guarded=p=>/(^|\/)(\.git|\.claude|\.codex|\.vscode|\.idea|\.husky|\.github)(\/|$)|(^|\/)(\.mcp\.json|\.gitmodules|\.gitconfig|\.npmrc|CLAUDE(\.local)?\.md|AGENTS\.md)$/i.test(p)
const hostOf=u=>{try{return new URL(u).hostname.toLowerCase()}catch{return ''}}
// Codex shows a command as one quoted word: '…', "…" and plain parts joined. This undoes exactly that quoting, or gives up.
function word(s){
 let out=''
 for(let i=0;i<s.length;){
  const q=s[i++]
  if(q==="'"){const end=s.indexOf("'",i);if(end<0)return null;out+=s.slice(i,end);i=end+1}
  else if(q==='"')for(;;){
   if(i>=s.length)return null
   if(s[i]==='"'){i++;break}
   // Inside double quotes exactly these four characters are escaped.
   if(s[i]==='\\'&&/["\\$`]/.test(s[i+1]||''))i++
   out+=s[i++]
  }
  else if(/[\s\\]/.test(q))return null
  else out+=q
 }
 return out
}
// Only the shell that Codex wraps around every command is taken off. Anything unusual is shown whole.
export const bare=c=>{const m=String(c).match(/^"?[^"]*\\(?:powershell|pwsh)\.exe"? -Command ([\s\S]+)$/i);return m&&word(m[1])||String(c)}
// Commands that only show files. Anything with a variable, a block, a redirection or another program is not on the list.
// Used only for commands in the isolation, which is what keeps the rest of the computer out of reach.
const shows=/^[ \t]*(Get-Content|Get-ChildItem|Get-Item|Get-Location|Test-Path|Resolve-Path|Select-String|Select-Object|Sort-Object|Measure-Object|Format-Table|Format-List|Out-String|gc|gci|ls|dir|cat|type|pwd)([ \t][^$`(){}<>&@%\r\n]*)?$/i
export const onlyShows=c=>c.split(/[;|]/).every(x=>shows.test(x))

// What needs no question, what is refused and what the user decides. grants lasts for one round.
export function decide(q,{level,web},grants){
 if(q.kind==='web')return !web?'deny':grants.hosts.has(q.host)?'allow':'ask'
 if(level==='read'||!['edit','command'].includes(q.kind))return 'deny'
 if(q.kind==='edit')return !q.outside&&!q.guarded&&(level==='auto'||grants.edit)?'allow':'ask'
 return q.isolated&&q.reads||grants.commands.has(q.command)?'allow':'ask'
}
export function grant(q,grants){
 if(q.kind==='edit'&&!q.outside&&!q.guarded)grants.edit=true
 else if(q.kind==='command')grants.commands.add(q.command)
 else if(q.kind==='web'&&q.host)grants.hosts.add(q.host)
}

const claudeTools={read:'Read,Glob,Grep',ask:'Read,Glob,Grep,Edit,Write,Bash,PowerShell',auto:'Read,Glob,Grep,Edit,Write,Bash,PowerShell'}
// Every change is asked for, also in automatic mode: decide() then lets the ordinary ones through.
export function claudeArgs({level,web,model,effort}){
 return ['-p',...cli.modelArgs('claude',model,effort),'--input-format','stream-json','--output-format','stream-json','--verbose','--include-partial-messages',
  '--restricted','--strict-mcp-config','--no-session-persistence','--disable-slash-commands','--no-chrome','--permission-prompts','host','--permission-prompt-tool','stdio',
  '--permission-mode','manual','--tools',claudeTools[level]+(web?',WebSearch,WebFetch':''),...(web?['--allowedTools','WebSearch']:[])]
}
export function codexArgs({level,web,listing='',reads=[],off=[]}){
 // "cached" reads pages from the provider's index, so a page cannot make it open an address that carries the user's data.
 return ['app-server',...isolate.box(reads,level!=='read'),...codexLock(listing,false,['shell_tool','unified_exec']).map(x=>web&&x.startsWith('web_search=')?'web_search="cached"':x),...off]
}
function claudeStep({name,input={}},folder){
 const file=input.file_path||input.path||input.notebook_path,rel=file?within(folder,file):null,shown=file?(rel===null?file:rel||'.'):''
 if(name==='Read')return {kind:'read',text:shown}
 if(name==='Glob'||name==='Grep')return {kind:'search',text:clip(input.pattern,200)}
 if(name==='Edit'||name==='Write'||name==='NotebookEdit')return {kind:'edit',text:shown}
 if(name==='Bash'||name==='PowerShell')return {kind:'command',text:clip(input.command,2000)}
 if(name==='WebSearch')return {kind:'web',text:clip(input.query,300)}
 if(name==='WebFetch')return {kind:'web',text:clip(input.url,300)}
 return {kind:'other',text:clip(name,60)}
}
const lines=(s,sign)=>s===''||s===undefined?[]:String(s).replace(/\n$/,'').split('\n').map(x=>sign+x)
function claudeAsk({tool_name:name,input={}},folder){
 if(['Edit','Write','NotebookEdit'].includes(name)){
  const file=input.file_path||input.notebook_path||'',rel=within(folder,file)
  const old=name==='Write'?plain(resolve(folder,file)):'',fresh=name==='Write'&&old===''
  return {kind:'edit',paths:[rel===null?file:rel],outside:rel===null,guarded:guarded(rel??file),fresh,
   diff:clip(name==='Edit'?[...lines(input.old_string,'-'),...lines(input.new_string,'+')].join('\n'):old?lineDiff(old,String(input.content??'').replaceAll('\r\n','\n')):lines(input.content??input.new_source,'+').join('\n'),20000)}
 }
 if(name==='Bash'||name==='PowerShell')return {kind:'command',command:String(input.command||''),reason:clip(input.description,300),isolated:false}
 if(name==='WebFetch')return {kind:'web',url:clip(input.url,1000),host:hostOf(input.url)}
 return {kind:'other',command:clip(name,60)}
}
const resultText=c=>typeof c==='string'?c:Array.isArray(c)?c.map(x=>x.type==='text'?x.text:'').join('\n'):''
// send(object) writes one line to the CLI. on(event) reports step, live, ask and end.
export function claudeTalk({prompt,folder},send,on){
 let live='',last=null
 const ran=new Map(),refused=new Set()
 send({type:'control_request',request_id:'init',request:{subtype:'initialize'}})
 send({type:'user',message:{role:'user',content:prompt}})
 return line=>{
  let m;try{m=JSON.parse(line)}catch{return}
  if(m.type==='stream_event'){
   const e=m.event
   if(e.type==='message_start'||e.type==='content_block_start'){live='';on({type:'live',text:''})}
   else if(e.type==='content_block_delta'&&e.delta?.type==='text_delta'){live+=e.delta.text;on({type:'live',text:live})}
  }else if(m.type==='assistant')for(const [i,c] of (m.message?.content||[]).entries()){
   if(c.type==='text'){live='';on({type:'live',text:''})}
   if(c.type==='text'&&c.text.trim())on(last={type:'step',id:m.uuid+i,kind:'text',text:clip(c.text.trim(),8000),state:'ok'})
   if(c.type==='tool_use'){const s=claudeStep(c,folder);ran.set(c.id,s);on({type:'step',id:c.id,...s,state:'run'})}
  }else if(m.type==='user')for(const c of Array.isArray(m.message?.content)?m.message.content:[]){
   if(c.type!=='tool_result')continue
   const s=ran.get(c.tool_use_id),no=refused.has(c.tool_use_id)
   on({type:'step',id:c.tool_use_id,state:c.is_error?'fail':'ok',...(s&&!no&&(s.kind==='command'||c.is_error)?{out:tail(resultText(c.content))}:{})})
  }else if(m.type==='control_request'){
   const reply=response=>send({type:'control_response',response:{subtype:'success',request_id:m.request_id,response}})
   if(m.request?.subtype!=='can_use_tool')return send({type:'control_response',response:{subtype:'error',request_id:m.request_id,error:'not supported'}})
   on({type:'ask',step:m.request.tool_use_id,...claudeAsk(m.request,folder),
    reply:ok=>{if(!ok)refused.add(m.request.tool_use_id);reply(ok?{behavior:'allow',updatedInput:m.request.input}:{behavior:'deny',message:'The user did not allow this step. Do not try another way to do the same thing.'})}})
  }else if(m.type==='result'){
   if(m.is_error||typeof m.result!=='string')return on({type:'end',error:line})
   // The closing message arrives as a step first; it is shown as the answer instead.
   if(last?.text===clip(m.result.trim(),8000))on({type:'drop',id:last.id})
   on({type:'end',answer:m.result.trim()})
  }
 }
}
const codexSkip=new Set(['userMessage','reasoning','plan','contextCompaction'])
export function codexTalk({prompt,folder,level,model,effort},send,on){
 const policy={read:'never',ask:'untrusted',auto:'on-request'}[level],items=new Map()
 let thread='',live='',answer='',asked=false
 const stop=why=>on({type:'end',error:why||'CLI 版本或參數不相容',known:!why})
 send({id:1,method:'initialize',params:{clientInfo:{name:'404human',version:'1'}}})
 const rel=p=>{const r=within(folder,p);return r===null?p:r}
 function step(item,done){
  const state=!done?'run':['failed','declined'].includes(item.status)||item.exitCode?'fail':'ok'
  if(item.type==='commandExecution'){
   const acts=item.commandActions||[],plain=acts.length&&acts.every(a=>a.type==='read')
   return on({type:'step',id:item.id,kind:plain?'read':'command',text:plain?acts.map(a=>rel(a.path||a.name)).join('、'):clip(bare(item.command),2000),state,...(done&&!plain||state==='fail'?{out:tail(item.aggregatedOutput)}:{})})
  }
  if(item.type==='fileChange')return on({type:'step',id:item.id,kind:'edit',text:(item.changes||[]).map(c=>rel(c.path)).join('、'),state})
  if(item.type==='webSearch')return on({type:'step',id:item.id,kind:'web',text:clip(item.query||item.action?.url||item.action?.query||'',300),state})
  if(item.type==='imageView')return on({type:'step',id:item.id,kind:'read',text:rel(item.path||''),state})
  on({type:'step',id:item.id,kind:'other',text:clip(item.type,60),state})
 }
 function question(m){
  const p=m.params,reply=ok=>send({id:m.id,result:{decision:ok?'accept':'decline'}})
  if(m.method==='item/commandExecution/requestApproval'){
   const acts=p.commandActions||[]
   return on({type:'ask',step:p.itemId,kind:'command',command:bare(p.command??''),reason:clip(p.reason,500),isolated:true,
    reads:!p.reason&&!p.networkApprovalContext&&!p.additionalPermissions&&(acts.length>0&&acts.every(a=>['read','listFiles','search'].includes(a.type))||onlyShows(bare(p.command??''))),reply})
  }
  if(m.method==='item/fileChange/requestApproval'){
   const changes=items.get(p.itemId)?.changes||[],paths=changes.map(c=>rel(c.path)),kinds={add:'+',delete:'-'}
   // Nothing to show means nothing to agree to.
   if(!changes.length||p.grantRoot)return reply(false)
   return on({type:'ask',step:p.itemId,kind:'edit',paths,outside:changes.some(c=>within(folder,c.path)===null||c.kind?.move_path&&within(folder,c.kind.move_path)===null),guarded:paths.some(guarded),fresh:changes.length===1&&changes[0].kind?.type==='add',reason:clip(p.reason,500),
    diff:clip(changes.map(c=>(changes.length>1?'@@ '+rel(c.path)+'\n':'')+(kinds[c.kind?.type]?lines(c.diff,kinds[c.kind.type]).join('\n'):c.diff)).join('\n'),20000),reply})
  }
  if(m.method==='item/permissions/requestApproval')return send({id:m.id,result:{permissions:{}}})
  send({id:m.id,error:{code:-32601,message:'not supported'}})
 }
 return line=>{
  let m;try{m=JSON.parse(line)}catch{return}
  if(m.method&&m.id!==undefined)return asked?question(m):stop()
  if(m.id!==undefined&&m.error)return stop(String(m.error.message||''))
  const p=m.params
  if(m.id===1){send({method:'initialized'});send({id:2,method:'model/list',params:{}})}
  else if(m.id===2){
   const base=model?null:m.result?.data?.find(x=>x.isDefault)
   if(!model&&!base)return stop()
   if(base){model=base.model;effort||=base.defaultReasoningEffort}
   send({id:3,method:'thread/start',params:{cwd:folder,approvalPolicy:policy,approvalsReviewer:'user',ephemeral:true,model}})
  }else if(m.id===3){
   const r=m.result
   thread=r?.thread?.id
   // The questions must reach the user and the isolation must be the one asked for, or nothing is sent.
   if(!thread||r.model!==model||r.approvalPolicy!==policy||r.approvalsReviewer!=='user'||r.activePermissionProfile?.id!=='h404')return stop()
   send({id:4,method:'mcpServerStatus/list',params:{threadId:thread}})
  }else if(m.id===4){
   const list=m.result?.data
   if(!Array.isArray(list)||m.result.nextCursor||list.some(s=>Object.keys(s.tools||{}).length))return stop()
   asked=true
   send({id:5,method:'turn/start',params:{threadId:thread,...(effort?{effort}:{}),input:[{type:'text',text:prompt}]}})
  }else if(!asked||p?.threadId!==thread)return
  else if(m.method==='item/agentMessage/delta'){live+=p.delta;on({type:'live',text:live})}
  else if(m.method==='item/started'||m.method==='item/completed'){
   const item=p.item,done=m.method==='item/completed'
   items.set(item.id,item)
   if(codexSkip.has(item.type))return
   if(item.type!=='agentMessage')return step(item,done)
   live='';on({type:'live',text:''})
   if(!done||!item.text?.trim())return
   if(item.phase==='commentary')on({type:'step',id:item.id,kind:'text',text:clip(item.text.trim(),8000),state:'ok'})
   else answer=item.text.trim()
  }else if(m.method==='turn/completed'){
   if(p.turn.status==='completed')on({type:'end',answer})
   else stop(JSON.stringify(p.turn.error||p.turn.status))
  }
 }
}

// Node.js looks for package.json in every folder above and stops at one it may not read, so those names are opened.
export function above(folder){const found=[];for(let d=dirname(folder);;d=dirname(d)){found.push(join(d,'package.json'));if(dirname(d)===d)return found}}
const kill=p=>{if(p.pid&&p.exitCode===null)spawnSync(join(process.env.SystemRoot||'C:\\Windows','System32','taskkill.exe'),['/PID',String(p.pid),'/T','/F'],{windowsHide:true,timeout:5000});p.kill()}
// What an isolated command may read besides the folder: ordinary tools, never the user's own files.
export const codexReads=folder=>[...isolate.toolFolders('node npm npx pnpm python py pip uv git pdftotext'),...above(folder)]
// waiting() pauses the time limit while the user is deciding.
export async function runAgent(id,{folder,prompt,level,web,minutes,signal,model,effort,on,waiting=()=>false}){
 const exe=cli.locate(id)
 if(!exe||!workers.includes(id))throw Error('找不到這個 CLI，請先安裝。')
 let args,env=cli.cleanEnv()
 if(id==='claude')args=claudeArgs({level,web,model,effort})
 else{
  const listing=await cli.codexFeatures(exe,process.env.SystemRoot),lock=codexLock(listing)
  args=codexArgs({level,web,listing,reads:codexReads(folder),off:await cli.codexOutside(exe,process.env.SystemRoot,lock)})
  // The user's own Git settings lie outside the isolation, and Git refuses to run when it may not read them.
  env={...env,GIT_CONFIG_GLOBAL:'NUL'}
 }
 signal.throwIfAborted()
 return new Promise((done,fail)=>{
  const p=spawn(exe,args,{cwd:folder,env,windowsHide:true,stdio:'pipe',shell:false})
  let rest='',err='',end=null,late=false,used=0
  const began=Date.now(),stop=()=>kill(p)
  const clock=setInterval(()=>{if(!waiting()&&++used>=minutes*60&&!end){late=true;stop()}},1000)
  signal.addEventListener('abort',stop,{once:true})
  p.stdin.on('error',()=>{})
  const send=x=>{if(p.stdin.writable)p.stdin.write(JSON.stringify(x)+'\n')}
  const talk=(id==='claude'?claudeTalk:codexTalk)({prompt,folder,level,model,effort},send,e=>{
   if(end)return
   if(e.type!=='end')return on(e)
   end=e;p.stdin.end();setTimeout(()=>{if(p.exitCode===null)stop()},3000).unref()
  })
  p.stdout.setEncoding('utf8').on('data',s=>{
   rest+=s
   if(rest.length>40e6){end||={error:'',known:false};return stop()}
   const all=rest.split('\n');rest=all.pop()
   for(const x of all)if(x.trim())talk(x)
  })
  p.stderr.setEncoding('utf8').on('data',s=>err=(err+s).slice(-4000))
  p.on('error',e=>{clearInterval(clock);signal.removeEventListener('abort',stop);fail(Error('CLI 無法啟動 '+e.code))})
  p.on('close',code=>{
   clearInterval(clock);signal.removeEventListener('abort',stop)
   if(signal.aborted)return fail(signal.reason)
   const seconds=Math.round((Date.now()-began)/1000)
   if(late)return done({seconds,error:'等待超過 '+minutes*60+' 秒'})
   if(end?.answer)return done({seconds,answer:end.answer})
   done({seconds,error:end?.known?end.error:cli.failureMessage(id,'',err+(end?.error||''),code)})
  })
 })
}

import {publicStream,publicText,supportsPartials,claudeFlags} from './stream.mjs'
import {codexChat,mcpOff} from './codex.mjs'
import {codexLock,claudeLock,agyLock} from './lock.mjs'
import {prepareInput} from './attachments.mjs'
import {spawn,spawnSync,execFile} from 'node:child_process'
import {existsSync,mkdirSync,readdirSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {homedir} from 'node:os'
export const names={codex:'Codex',claude:'Claude Code',agy:'Antigravity'}
export const ids=Object.keys(names)
// npm puts a script on PATH and keeps the program inside its package.
export function npmProgram(id,base=join(process.env.APPDATA||'','npm','node_modules')){
 const pack={codex:'@openai',claude:'@anthropic-ai'}[id]
 try{
  const found=pack&&readdirSync(join(base,pack),{recursive:true}).find(p=>p.split('\\').at(-1)===id+'.exe')
  return found&&join(base,pack,found)
 }catch{}
}
// winget adds its folder to PATH only for programs started later, and may keep the name of the downloaded file.
export function wingetProgram(id,base=join(process.env.LOCALAPPDATA||'','Microsoft','WinGet','Packages')){
 const pack={codex:'OpenAI.Codex_',claude:'Anthropic.ClaudeCode_',agy:'Google.AntigravityCLI_'}[id]
 const own=new RegExp('^'+id+'(-(x86_64|aarch64)-pc-windows-msvc)?\\.exe$','i')
 try{
  for(const folder of readdirSync(base).filter(n=>pack&&n.startsWith(pack))){
   const found=readdirSync(join(base,folder)).find(n=>own.test(n))
   if(found)return join(base,folder,found)
  }
 }catch{}
}
export function locate(id){
 const file=id+'.exe'
 const candidates=process.env.PATH.split(';').filter(p=>/^[a-z]:\\/i.test(p)).map(p=>join(p.replaceAll('"',''),file))
 candidates.push(join(homedir(),'AppData','Local','agy','bin',file),join(homedir(),'.local','bin',file))
 if(id==='codex'&&process.execPath.includes('OpenAI.Codex')) candidates.push(join(dirname(process.execPath),file))
 const found=candidates.find(existsSync)
 const packed=!found&&(wingetProgram(id)||npmProgram(id))
 if(found||packed||id!=='codex')return found||packed||undefined
 const folder=spawnSync('powershell.exe',['-NoProfile','-Command','(Get-AppxPackage OpenAI.Codex | Select-Object -First 1).InstallLocation'],{encoding:'utf8',windowsHide:true,timeout:8000}).stdout?.trim()
 if(folder){
  const app=join(folder,'app','resources',file)
  if(existsSync(app))return app
 }
}
export function detect(){
 return Object.fromEntries(ids.map(id=>[id,!!locate(id)]))
}
export function cleanEnv(){return Object.fromEntries(Object.entries(process.env).filter(([k])=>!/(KEY|TOKEN|PASSWORD|SECRET|CLAUDECODE|^CODEX_THREAD_ID|^ANTHROPIC_|^OPENAI_|^CLAUDE_CODE_|^GOOGLE_GENAI_)/i.test(k)))}
export function modelArgs(id,model,effort){
 const args=model?['--model',model]:[]
 if(effort&&id==='codex')args.push('-c','model_reasoning_effort='+JSON.stringify(effort))
 if(effort&&id==='claude')args.push('--effort',effort)
 return args
}
const capability=new Map()
function partialSupport(exe,dir,test=supportsPartials){
 if(!capability.has(exe))capability.set(exe,new Promise(resolve=>{
  execFile(exe,['--help'],{cwd:dir,env:cleanEnv(),windowsHide:true,timeout:4000,encoding:'utf8'},(error,help,notes)=>resolve(!error&&test(help+notes)))
 }))
 return capability.get(exe)
}
const features=new Map()
export function codexFeatures(exe,dir){
 if(!features.has(exe)){
  const wanted=new Promise((resolve,reject)=>execFile(exe,['features','list'],{cwd:dir,env:cleanEnv(),windowsHide:true,timeout:15000,encoding:'utf8'},(error,out)=>error?reject(Error('無法確認 Codex 的工具限制，已停止呼叫。')):resolve(out)))
  features.set(exe,wanted)
  wanted.catch(()=>features.delete(exe))
 }
 return features.get(exe)
}
const outside=new Map()
export function codexOutside(exe,dir,lock){
 if(!outside.has(exe)){
  const wanted=new Promise((resolve,reject)=>execFile(exe,['mcp',...lock,'list','--json'],{cwd:dir,env:cleanEnv(),windowsHide:true,timeout:15000,encoding:'utf8'},(error,out)=>{try{if(error)throw error;resolve(mcpOff(out))}catch(e){reject(e)}}))
  outside.set(exe,wanted)
  wanted.catch(()=>outside.delete(exe))
 }
 return outside.get(exe)
}
export async function ask(id,prompt,dir,signal,model,effort,files=[],onPreview,web=false){
 if(id!=='codex'||!onPreview)return call(id,prompt,dir,signal,model,effort,files,onPreview,web)
 const live=await call(id,prompt,dir,signal,model,effort,files,onPreview,web,true)
 return typeof live==='string'?live:call(id,prompt,dir,signal,model,effort,files,onPreview,web)
}
const again=Symbol('use exec')
async function call(id,prompt,dir,signal,model,effort,files,onPreview,web,live=false){
 signal.throwIfAborted()
 const exe=locate(id)
 if(!exe)throw Error('找不到 '+names[id]+'，請檢查 PATH。')
 mkdirSync(dir,{recursive:true})
 const partial=!!onPreview&&(id==='claude'?await partialSupport(exe,dir):id==='agy'&&await partialSupport(exe,dir,help=>/--output-format[^\n]*stream-json/.test(help)))
 signal.throwIfAborted()
 const lock=id==='codex'?codexLock(await codexFeatures(exe,dir),web):id==='claude'?claudeLock(web):agyLock()
 const limit=web?300:180
 let off=[]
 if(live)try{off=await codexOutside(exe,dir,lock)}catch{return again}
 signal.throwIfAborted()
 const payload=prepareInput(id,prompt,dir,files)
 const format=claudeFlags(payload.flags,partial&&id==='claude')
 const args={
 codex:live?['app-server',...lock,...off]:['exec','--ephemeral','--ignore-user-config','--sandbox','read-only','--skip-git-repo-check','--json',...lock,'-'],
 claude:['-p','--output-format',format.stream?'stream-json':'json',...lock,'--strict-mcp-config','--no-session-persistence','--disable-slash-commands','--no-chrome','--setting-sources','project','--permission-mode','dontAsk'],
 agy:[...lock,...(partial?['--output-format','stream-json']:[]),'--sandbox','--mode','plan','--disable-slash-commands','--print-timeout',limit-30+'s','-p',prompt]
 }[id]
 if(!live)args.splice(id==='codex'?1:0,0,...modelArgs(id,model,effort),...format.flags)
 const env=cleanEnv()
 return new Promise((resolve,reject)=>{
 const p=spawn(exe,args,{env,cwd:dir,windowsHide:true,stdio:'pipe',shell:false})
 let out='',err='',failure='',result=null,rest=''
 function kill(why){
   if(failure)return
   if(!why&&!result)return
   failure=why
   if(p.pid&&p.exitCode===null){
    spawnSync(join(process.env.SystemRoot,'System32','taskkill.exe'),['/PID',String(p.pid),'/T','/F'],{windowsHide:true,timeout:5000})
    p.kill()
   }
 }
 const cancel=()=>kill('已停止')
 const timer=setTimeout(()=>kill('等待超過 '+limit+' 秒'),limit*1000)
 signal.addEventListener('abort',cancel,{once:true})
 p.stdin.on('error',()=>{})
 const chat=live&&codexChat({prompt,images:payload.paths,cwd:dir,model,effort,web},x=>p.stdin.write(JSON.stringify(x)+'\n'),publicText(onPreview,signal),x=>{
  result=x
  // It exits when its input ends. Make sure of it, so no helper process is left.
  p.stdin.end()
  setTimeout(()=>{if(p.exitCode===null)kill('')},3000).unref()
 })
 if(!live)p.stdin.end(payload.input)
 const preview=!live&&onPreview&&(partial||id==='codex')?publicStream(id,onPreview,signal):null
 p.stdout.setEncoding('utf8').on('data',s=>{
  if(failure||result)return
  if(chat){
   rest+=s
   if(rest.length>2000000)return kill('回覆過長')
   const lines=rest.split('\n')
   rest=lines.pop()
   for(const line of lines)chat(line)
   return
  }
  out+=s
  if(out.length>2000000)return kill('回覆過長')
  preview?.(s)
 })
 p.stderr.setEncoding('utf8').on('data',s=>err=(err+s).slice(-4000))
 p.on('error',e=>{failure='CLI 無法啟動 '+e.code})
 p.on('close',code=>{
   signal.removeEventListener('abort',cancel);clearTimeout(timer)
   if(failure)return reject(Error(failure))
   if(live&&(!result||result.retry)){
    // A crash after the question was sent may have been charged, so it is not repeated.
    if(result?.retry||!chat.asked())return resolve(again)
    result={error:''}
   }
   let answer=out.trim()
   try{
     if(id==='codex')answer=out.split(/\r?\n/).flatMap(s=>{
       try{const ev=JSON.parse(s);return ev.type==='item.completed'&&ev.item.type==='agent_message'&&(!ev.item.phase||ev.item.phase==='final_answer')&&typeof ev.item.text==='string'?[ev.item.text]:[]}catch{return []}
     }).at(-1)||''
     if(live)answer=result.answer||''
     if(id==='claude')answer=claudeResult(out,format.stream)
     if(id==='agy'&&partial)answer=agyResult(out)
   }catch{answer=''}
   if(code&&!live||!answer){
     if(live&&/^[^{]*工具，已停止$/.test(result.error||''))return reject(Error(result.error))
     return reject(Error(failureMessage(id,live?'':out,err+(live?result.error||'':''),code)))
   }
   resolve(answer.trim().slice(0,10000))
 })
 }).finally(payload.cleanup)
}

export function failureMessage(id,out,err,code){
 const raw=err+failureText(id,out)
 const msg=/unsupported.*(model|effort)|model.*(unavailable|not available|not supported|not found)|invalid.*effort|access to.*model/i.test(raw)?'模型或投入程度不可用，請重新整理清單並檢查帳號權限':/quota|rate.limit|usage limit|429/i.test(raw)?'已達用量限制':/login|log in|not logged|sign in|unauthorized|401/i.test(raw)?'請在官方 CLI 重新登入':/unknown option|invalid value|unknown flag|unrecognized option/i.test(raw)?'CLI 版本或參數不相容':'請檢查登入、網路和用量'
 return msg+'（退出碼 '+code+'）'
}

// Only what the CLI reports as an error. Reply text or tool lists must not decide the cause.
export function failureText(id,out){
 const events=out.split(/\r?\n/).flatMap(line=>{try{const x=JSON.parse(line);return x&&typeof x==='object'?[x]:[]}catch{return line.trim()?[line]:[]}})
 return events.map(x=>typeof x==='string'?x:x.event==='result'?JSON.stringify({...x.result,response:undefined}):x.type==='result'?[x.result,x.api_error_status,...(x.errors||[])].filter(Boolean).join(' '):x.type==='error'||x.type==='turn.failed'?JSON.stringify(x):'').filter(Boolean).join('\n')
}

export function agyResult(out){
 const obj=out.trim().split(/\r?\n/).flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}}).findLast(x=>x.event==='result')?.result
 return obj?.status==='SUCCESS'&&typeof obj.response==='string'?obj.response.trim():''
}

export function claudeResult(out,stream){
 const obj=stream?out.trim().split(/\r?\n/).map(line=>JSON.parse(line)).findLast(x=>x.type==='result'):JSON.parse(out)
 return obj&&!obj.is_error?obj.result:''
}

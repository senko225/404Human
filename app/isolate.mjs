// Runs commands and CLIs that may change files, but only inside one folder. No option that skips permission checks is ever used.
import {spawn,spawnSync,execFile} from 'node:child_process'
import {existsSync,lstatSync,mkdirSync,rmdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {dirname,extname,join,relative,basename,isAbsolute} from 'node:path'
import {homedir} from 'node:os'
import * as cli from './cli.mjs'
import {codexLock} from './lock.mjs'
import {publicAnswer} from './stream.mjs'
const {agyResult,claudeResult,cleanEnv,codexFeatures,failureMessage,locate,modelArgs}=cli

const system=n=>join(process.env.SystemRoot||'C:\\Windows','System32',n)
// Codex's own Windows isolation: everything on the disk is closed, then the folder and what programs need are opened.
export function box(reads=[],write=true){
 const files=[[':root','deny'],[':minimal','read'],...reads.map(p=>[p,'read'])].map(([p,v])=>JSON.stringify(p)+'='+JSON.stringify(v))
 return ['windows.sandbox="mxc"','default_permissions="h404"','permissions.h404.extends="'+(write?':workspace':':read-only')+'"',
  'permissions.h404.filesystem={'+files.join(',')+',":workspace_roots"={"."="'+(write?'write':'read')+'"}}'].flatMap(x=>['-c',x])
}
// Programs under the user's own folder, such as a per-user Python, are closed by default. Open the folder of each one the command names.
export function toolFolders(command,path=process.env.PATH||'',home=homedir()){
 const found=new Set(),dirs=path.split(';').map(p=>p.replaceAll('"','')).filter(p=>/^[a-z]:\\/i.test(p)&&!/\\WindowsApps\\?$/i.test(p))
 for(const word of new Set(command.match(/[\w.+-]+/g)||[])){
  const names=extname(word)?[word]:['.exe','.cmd','.bat'].map(x=>word+x)
  const dir=dirs.find(d=>names.some(n=>existsSync(join(d,n))))
  if(!dir)continue
  const root=/^(scripts|bin)$/i.test(basename(dir))?dirname(dir):dir.replace(/\\$/,''),below=relative(home,root)
  if(below&&!below.startsWith('..')&&!isAbsolute(below)&&below.split('\\').length>2)found.add(root)
 }
 return [...found]
}
function start(exe,args,{cwd,input='',signal,seconds,env={},keep=2000000}){
 signal?.throwIfAborted()
 return new Promise((resolve,reject)=>{
  const began=Date.now(),p=spawn(exe,args,{cwd,env:{...cleanEnv(),...env},windowsHide:true,stdio:'pipe',shell:false})
  let out='',err='',late=false
  const kill=()=>{if(p.pid&&p.exitCode===null)spawnSync(system('taskkill.exe'),['/PID',String(p.pid),'/T','/F'],{windowsHide:true,timeout:5000});p.kill()}
  const timer=setTimeout(()=>{late=true;kill()},seconds*1000)
  signal?.addEventListener('abort',kill,{once:true})
  p.stdin.on('error',()=>{});p.stdin.end(input)
  p.stdout.setEncoding('utf8').on('data',s=>out=(out+s).slice(-keep))
  p.stderr.setEncoding('utf8').on('data',s=>err=(err+s).slice(-20000))
  const done=()=>{clearTimeout(timer);signal?.removeEventListener('abort',kill)}
  p.on('error',e=>{done();reject(Error('CLI 無法啟動 '+e.code))})
  p.on('close',code=>{done();signal?.aborted?reject(signal.reason):resolve({code,out,err,late,seconds:Math.round((Date.now()-began)/1000)})})
 })
}
const script='.h404-run.cmd'
// home is an empty folder, so the user's own Codex settings cannot loosen the isolation.
async function inBox(folder,command,{signal,seconds,reads=[]}){
 const exe=locate('codex'),copy=join(folder,'copy'),home=join(folder,'box'),file=join(copy,script),level=join(folder,'package.json')
 if(!exe)throw Error('隔離測試需要 Codex，請先安裝。')
 mkdirSync(home,{recursive:true})
 // Node.js looks for this file in every folder above and stops with an error at one it may not read.
 writeFileSync(level,'{}')
 rmSync(file,{force:true,recursive:true})
 writeFileSync(file,'@echo off\r\nchcp 65001 >nul\r\ncall '+command+'\r\nexit /b %errorlevel%\r\n',{flag:'wx'})
 try{return await start(exe,['sandbox',...box([level,...reads]),'-P','h404','--',system('cmd.exe'),'/d','/c','.\\'+script],{cwd:copy,signal,seconds,env:{CODEX_HOME:home,CI:'1',NO_COLOR:'1'},keep:20000})}
 finally{rmSync(file,{force:true,recursive:true})}
}
// Proves the isolation on this computer before anything a model wrote is run: the file next to the copy must stay closed.
export async function checkBox(folder,signal){
 const secret='h404-'+Math.random().toString(36).slice(2),kept=join(folder,'closed.txt'),made=join(folder,'made.txt')
 mkdirSync(join(folder,'copy'),{recursive:true})
 writeFileSync(kept,secret);rmSync(made,{force:true})
 try{
  const r=await inBox(folder,'echo h404-ok\r\ntype ..\\closed.txt\r\necho x> ..\\made.txt',{signal,seconds:30})
  return r.out.includes('h404-ok')&&!r.out.includes(secret)&&!existsSync(made)
 }catch(e){if(signal?.aborted)throw e;return false}
 finally{rmSync(made,{force:true});rmSync(kept,{force:true})}
}
const linked=p=>{try{return lstatSync(p).isSymbolicLink()}catch{return false}}
export function unlinkPackages(copy){const p=join(copy,'node_modules');if(linked(p))rmdirSync(p)}
// Installed packages are not in Git. Lend the project's own to the test run; the isolation keeps them read-only.
export async function runTests(folder,command,{signal,seconds=300,repo}={}){
 const copy=join(folder,'copy'),reads=toolFolders(command),here=join(copy,'node_modules'),theirs=join(repo,'node_modules')
 const lend=!existsSync(here)&&existsSync(theirs)&&!linked(theirs)
 if(lend){symlinkSync(theirs,here,'junction');reads.push(theirs)}
 try{
  const {code,out,err,late,seconds:took}=await inBox(folder,command,{signal,seconds,reads})
  return {code:late?-1:code,late,seconds:took,out:(out+(err?'\n'+err:'')).replace(/\x1b\[[0-9;?]*[a-zA-Z]/g,'').replaceAll('\r','').trim().slice(-6000)}
 }finally{unlinkPackages(copy)}
}
export function workerArgs(id,{prompt='',seconds,boxed,listing='',reads=[],model,effort}){
 const pref=modelArgs(id,model,effort)
 if(id==='codex')return ['exec',...pref,'--ephemeral','--ignore-user-config','--skip-git-repo-check','--json',...box(reads),'-c','approval_policy="never"',...codexLock(listing,false,['shell_tool','unified_exec']),'-']
 // Claude Code has no isolation for commands on Windows, so it gets file tools only.
 if(id==='claude')return ['-p',...pref,'--output-format','json','--restricted','--strict-mcp-config','--no-session-persistence','--disable-slash-commands','--no-chrome','--permission-prompts','none','--permission-mode','acceptEdits','--tools','Read,Edit,Write,Glob,Grep']
 // Its automatic mode may edit outside the folder, so only edits inside are accepted. Commands need its own isolation.
 return [...pref,'--output-format','stream-json','--sandbox','--mode','accept-edits','--disable-slash-commands','--print-timeout',seconds+'s','--settings',JSON.stringify({permissions:{allow:boxed?['command(*)']:[],deny:['read_url(*)','execute_url(*)','mcp(*)',...(boxed?[]:['command(*)'])]}}),'-p',prompt]
}
export function finalText(id,out){
 try{
  if(id==='claude')return claudeResult(out)||''
  if(id==='agy')return agyResult(out)
  return out.split(/\r?\n/).flatMap(s=>{try{const e=JSON.parse(s);return e.type==='item.completed'&&e.item.type==='agent_message'?[e.item.text]:[]}catch{return []}}).at(-1)||''
 }catch{return ''}
}
// What a CLI says about itself is only a note. The caller decides from the files and from its own test run.
export async function runWorker(id,folder,prompt,{signal,minutes,boxed,command='',model,effort}){
 const exe=locate(id),copy=join(folder,'copy'),seconds=minutes*60
 if(!exe)throw Error('找不到這個 CLI，請先安裝。')
 if(id==='codex'&&!boxed)throw Error('這台電腦無法使用 Codex 的隔離功能，請改由其他成員修改。')
 const listing=id==='codex'?await codexFeatures(exe,folder):''
 const r=await start(exe,workerArgs(id,{prompt,seconds,boxed,listing,reads:toolFolders(command),model,effort}),{cwd:copy,input:id==='agy'?'':prompt,signal,seconds:seconds+15})
 const said=finalText(id,r.out)
 let note=''
 try{note=publicAnswer(said).slice(0,1500)}catch{}
 return {note,seconds:r.seconds,error:r.late?'等待超過 '+seconds+' 秒':id==='agy'&&!said&&/"denied_actions":\[\{/.test(r.out)?'成員需要的動作不在允許範圍內，已停止。':r.code||!said?failureMessage(id,r.out,r.err,r.code):''}
}
export function hasGit(){return new Promise(done=>execFile('git',['--version'],{cwd:system(''),windowsHide:true,timeout:8000},e=>done(!e)))}

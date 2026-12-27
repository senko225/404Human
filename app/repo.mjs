// A separate copy of a Git project to work in, the difference it ends up with, and putting that back into the project.
// The user's repository is only read: nothing is committed, no branch is made, and files change only in apply() and undo().
import {execFile} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,rmSync,statSync,unlinkSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,parse,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const check=(v,msg)=>{if(!v)throw Error(msg)}
const safeDir=()=>process.env.SystemRoot||process.cwd()
// Runs from a system folder: Windows would otherwise look for git.exe in the project first.
function run(args,{env={},ok=[0],signal}={}){
 return new Promise((done,fail)=>execFile('git',['-c','core.fsmonitor=false','-c','core.hooksPath=NUL','-c','core.longpaths=true','-c','core.quotePath=false',...args],
  {cwd:safeDir(),env:{...process.env,GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0',GIT_LFS_SKIP_SMUDGE:'1',...env},windowsHide:true,maxBuffer:64e6,timeout:120000,encoding:'buffer',signal},(e,out,err)=>{
   if(signal?.aborted)return fail(signal.reason)
   if(e&&!ok.includes(e.code))return fail(Error(e.code==='ENOENT'?'找不到 Git，請先安裝 Git for Windows。':'Git 無法完成這個步驟：'+String(err).trim().split('\n').at(-1).slice(0,200)))
   done(out.toString('utf8'))
  }))
}
const at=(repo,args,opts)=>run(['-C',repo,...args],opts)
// The copy's Git data lives outside the copy and uses no user settings, so a file written in the copy cannot make Git run anything.
const inCopy=(folder,args,opts={})=>run(['--git-dir='+join(folder,'git'),'--work-tree='+join(folder,'copy'),...args],{...opts,env:{GIT_CONFIG_GLOBAL:join(folder,'gitconfig'),GIT_CONFIG_NOSYSTEM:'1',GIT_ATTR_NOSYSTEM:'1'}})
const linked=p=>{try{return lstatSync(p).isSymbolicLink()}catch{return false}}

export async function inspect(path){
 const chosen=resolve(path)
 check(/^[a-z]:\\/i.test(chosen)&&chosen!==parse(chosen).root,'請選擇本機磁碟中的專案資料夾。')
 let root,inside
 try{inside=(await at(chosen,['rev-parse','--show-prefix'])).trim();root=resolve((await at(chosen,['rev-parse','--show-toplevel'])).trim())}
 catch(e){throw /找不到 Git/.test(e.message)?e:Error('這個資料夾不是 Git 專案。請先在專案中執行 git init 並提交一次。')}
 // Git decides: the same folder can be written in other ways, such as C:\Users\RUNNER~1.
 check(!inside,'請選擇 Git 專案最上層的資料夾。')
 let head
 try{head=(await at(root,['rev-parse','--verify','HEAD^{commit}'])).trim()}catch{throw Error('這個 Git 專案還沒有任何提交，請先提交一次。')}
 const [branch,status,list]=await Promise.all([at(root,['branch','--show-current']),at(root,['status','--porcelain','-z']),at(root,['ls-tree','-r','-z','--name-only','HEAD'])])
 const names=list.split('\0').filter(Boolean)
 check(names.length<=20000,'這個專案超過 20000 個檔案，目前無法處理。')
 let test=''
 if(names.includes('package.json'))try{if(JSON.parse(readFileSync(join(root,'package.json'),'utf8')).scripts?.test)test='npm test'}catch{}
 if(!test&&names.some(n=>/^(pytest\.ini|conftest\.py|tests\/conftest\.py)$/.test(n)))test='python -m pytest'
 return {root,name:basename(root),head,branch:branch.trim(),files:names.length,unsaved:status.split('\0').filter(Boolean).length,test}
}
export async function makeCopy(repo,head,folder,signal){
 const copy=join(folder,'copy'),git=join(folder,'git')
 mkdirSync(folder,{recursive:true});writeFileSync(join(folder,'gitconfig'),'')
 // Line endings must match the project, or every file would look changed when it goes back.
 const setting=async k=>(await at(repo,['config','--get',k],{ok:[0,1]})).trim(),crlf=await setting('core.autocrlf'),eol=await setting('core.eol')
 await run(['clone','-q','--no-checkout','--depth','1','--no-tags','--template=','--separate-git-dir='+git,pathToFileURL(repo).href,copy],{signal})
 rmSync(join(copy,'.git'),{force:true})
 const set=(k,v)=>inCopy(folder,['config',k,v])
 await set('core.symlinks','false')
 if(/^(true|false|input)$/.test(crlf))await set('core.autocrlf',crlf)
 if(/^(lf|crlf|native)$/.test(eol))await set('core.eol',eol)
 await inCopy(folder,['remote','remove','origin'])
 check((await inCopy(folder,['rev-parse','HEAD'])).trim()===head,'專案在準備期間有新的提交，請重新開始。')
 await inCopy(folder,['read-tree','HEAD']);await inCopy(folder,['checkout-index','-a','-f'],{signal})
}
// Links could lead outside, and a nested .git could carry settings that run programs.
export function clean(copy,limit=60000){
 let seen=0
 const walk=dir=>{for(const e of readdirSync(dir,{withFileTypes:true})){
  check(++seen<=limit,'副本中的檔案過多，已停止。')
  check(e.name.toLowerCase()!=='.git','成員在副本中建立了 Git 資料，已停止。')
  const p=join(dir,e.name)
  check(!e.isSymbolicLink()&&!linked(p),'成員在副本中建立了連結，已停止。')
  if(e.isDirectory())walk(p)
 }}
 walk(copy)
}
export function touched(copy,since){
 let count=0,seen=0
 const walk=dir=>{let list;try{list=readdirSync(dir,{withFileTypes:true})}catch{return}
  for(const e of list){
   if(++seen>20000||e.isSymbolicLink()||e.name==='node_modules')continue
   const p=join(dir,e.name)
   if(e.isDirectory())walk(p)
   else try{if(statSync(p).mtimeMs>since)count++}catch{}
  }}
 walk(copy)
 return count
}
// tree names the exact content of every file, so approving one tree cannot apply another.
export async function changes(folder){
 clean(join(folder,'copy'))
 await inCopy(folder,['add','-A'])
 const tree=(await inCopy(folder,['write-tree'])).trim()
 const list=(await inCopy(folder,['diff','--cached','--no-renames','--name-status','-z','HEAD'])).split('\0').filter(Boolean),files=[]
 for(let i=0;i<list.length;i+=2)files.push({status:list[i][0],path:list[i+1]})
 // --text: attributes written in the copy must not be able to hide a change as binary.
 const diff=files.length?await inCopy(folder,['diff','--cached','--no-renames','--no-ext-diff','--no-textconv','--no-color','--text','HEAD']):''
 return {tree,files,diff}
}
// Puts every file back to one recorded state, so files a test run wrote are not taken for the member's work.
export async function restore(folder,tree='HEAD'){
 await inCopy(folder,['read-tree',tree]);await inCopy(folder,['checkout-index','-a','-f']);await inCopy(folder,['clean','-fdq'])
}
const hash=b=>createHash('sha256').update(b).digest('hex')
function target(repo,path){
 const parts=path.split('/')
 check(parts.every(x=>x&&x!=='.'&&x!=='..'&&!/[:\\\0]|[. ]$/.test(x)&&!/^\.git$|^git~\d/i.test(x)),'差異包含不允許的路徑：'+path)
 let here=repo
 for(const x of parts){here=join(here,x);check(!linked(here),'專案中的這個路徑是連結，無法套用：'+path)}
 return here
}
// Git may check files out with other line endings than the ones on disk. Keep what the project's file uses.
function sameEnds(before,after){
 if(before.includes(0)||after.includes(0)||!before.includes('\n')||before.includes('\r\n'))return after
 return Buffer.from(after.toString('latin1').replaceAll('\r\n','\n'),'latin1')
}
export async function apply(repo,base,folder,tree){
 const now=await changes(folder)
 check(now.tree===tree,'副本內容和你看到的差異不同，請重新檢查。')
 check(now.files.length,'沒有可以套用的改動。')
 const moved=new Set((await at(repo,['diff','--name-only','-z',base])).split('\0').filter(Boolean))
 const plan=now.files.map(({path,status})=>{
  const file=target(repo,path)
  check(!moved.has(path)&&(status==='A')===!existsSync(file),'專案中的檔案已經不同，沒有套用：'+path)
  const before=status==='A'?null:readFileSync(file),after=status==='D'?null:readFileSync(join(folder,'copy',path))
  return {path,file,before,after:before&&after?sameEnds(before,after):after}
 })
 const keep=join(folder,'undo');rmSync(keep,{recursive:true,force:true});mkdirSync(keep)
 plan.forEach((x,i)=>{if(x.before)writeFileSync(join(keep,String(i)),x.before,{flush:true})})
 writeFileSync(join(keep,'list.json'),JSON.stringify(plan.map(x=>({path:x.path,had:!!x.before,after:x.after&&hash(x.after)}))),{flush:true})
 const done=[]
 try{for(const x of plan){done.push(x);put(x.file,x.after)}}
 catch{
  for(const x of done)try{put(x.file,x.before)}catch{}
  throw Error('寫入專案失敗，已還原改過的檔案。請確認檔案沒有被其他程式鎖住。')
 }
 return plan.length
}
function put(file,bytes){
 if(!bytes){if(existsSync(file))unlinkSync(file);return}
 mkdirSync(dirname(file),{recursive:true});writeFileSync(file,bytes)
}
export function undo(repo,folder){
 const keep=join(folder,'undo'),list=JSON.parse(readFileSync(join(keep,'list.json'),'utf8')).map((x,i)=>({...x,i,file:target(repo,x.path)}))
 for(const x of list)check(x.after?existsSync(x.file)&&hash(readFileSync(x.file))===x.after:!existsSync(x.file),'套用後這個檔案又有改動，沒有復原：'+x.path)
 for(const x of list)put(x.file,x.had?readFileSync(join(keep,String(x.i))):null)
 return list.length
}

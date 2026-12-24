import {lstatSync,realpathSync,openSync,closeSync,fstatSync,readSync,writeFileSync,ftruncateSync,fsyncSync} from 'node:fs'
import {parse,join,sep,basename,normalize} from 'node:path'
import {randomUUID,createHash} from 'node:crypto'
const max=256*1024
const hash=b=>createHash('sha256').update(b).digest('hex')
const same=(a,b)=>a.dev===b.dev&&a.ino===b.ino
const check=(v,msg='無法使用這個路徑或檔案類型。')=>{if(!v)throw Error(msg)}
function inspect(path){
 const root=parse(path).root
 check(root&&path===normalize(path)&&!path.startsWith('\\\\'))
 if(process.platform==='win32')check(/^[a-z]:\\$/i.test(root))
 const parts=path.slice(root.length).split(sep)
 check(/\.(txt|md|json|m?js|tsx?|jsx|html|css|py|ya?ml|csv|toml)$/i.test(path))
 check(!/^(?:\.|credentials|secrets?|id_rsa|auth\.json|tokens?\.)/i.test(basename(path)))
 let here=root
 for(const part of parts){
  check(part&&part!=='.'&&part!=='..'&&!/[:\\/\0]|[. ]$/.test(part)&&!/^(\.git|\.ssh|\.aws|\.codex|\.claude|\.gemini)$/i.test(part))
  here=join(here,part)
  check(!lstatSync(here).isSymbolicLink(),'不能使用連結或接合點。')
 }
 const real=realpathSync.native(path)
 check(real===path||(process.platform==='win32'&&real.toLowerCase()===path.toLowerCase()))
 const stat=lstatSync(path,{bigint:true})
 check(stat.isFile()&&stat.nlink===1n&&stat.size<=max,'請選擇不超過 256 KiB 的單一一般檔案，不能使用硬連結。')
 return stat
}
function read(fd){
 const size=Number(fstatSync(fd).size)
 check(size<=max)
 const b=Buffer.alloc(size)
 let n=0
 while(n<size){const count=readSync(fd,b,n,size-n,n);check(count>0);n+=count}
 return b
}
function decode(b){
 const text=new TextDecoder('utf-8',{fatal:true}).decode(b)
 check(!text.includes('\0')&&!/\r(?!\n)/.test(text)&&!(text.includes('\r\n')&&/(?:^|[^\r])\n/.test(text)),'僅支援 UTF-8 純文字及一致的換行格式。')
 return text
}
function access(path,identity,write,fn){
 const stat=inspect(path)
 check(!identity||same(identity,stat),'檔案已被替換，請重新選取。')
 const fd=openSync(path,write?'r+':'r')
 try{
  check(same(stat,fstatSync(fd,{bigint:true}))&&same(stat,inspect(path)),'檔案已變更，請重新選取。')
  return fn(fd,read(fd),stat)
 }finally{closeSync(fd)}
}
export function workspace(db,pick,blocked=[]){
 const sessions=new Map()
 db.exec('CREATE TABLE IF NOT EXISTS snapshots(id TEXT PRIMARY KEY, project TEXT, path TEXT, saved INTEGER, body BLOB, digest TEXT)')
 const versions=db.prepare('SELECT id,saved,length(body) AS bytes FROM snapshots WHERE project=? AND path=? ORDER BY rowid DESC')
 function sweep(){
  for(const [id,s] of sessions)if(s.until<Date.now())sessions.delete(id)
 }
 function summary(s,bytes){
  return {token:s.token,path:s.path,text:decode(bytes),versions:versions.all(s.project,s.path)}
 }
 return async function action(b,project){
  sweep()
  check(!Object.hasOwn(b,'path'),'路徑只能從系統選擇器指定。')
  if(b.op==='pick'){
   const path=await pick()
   if(!path)return {cancelled:true}
   check(!blocked.some(dir=>path.toLowerCase().startsWith((normalize(dir).replace(/[\\/]+$/,'')+sep).toLowerCase())),'不能編輯服務或資料目錄。')
   return access(path,null,false,(_,bytes,stat)=>{
    const token=randomUUID()
    const s={path,project,token,identity:stat,base:hash(bytes),until:Date.now()+1800000}
    const result=summary(s,bytes)
    sessions.set(token,s)
    return result
   })
  }
  const s=sessions.get(b.token)
  check(s&&s.project===project,'檔案授權已失效，請重新選取。')
  if(b.op==='close'){sessions.delete(s.token);return {}}
  return access(s.path,s.identity,b.op==='apply',(fd,before)=>{
   check(hash(before)===s.base,'檔案已被其他程式修改，請重新選取並比對。')
   const old=decode(before)
   if(b.op==='scope'||b.op==='approved'){
    const text=old.replaceAll('\r\n','\n')
    check(Number.isInteger(b.start)&&Number.isInteger(b.end)&&b.start>=0&&b.end<=text.length&&b.end>b.start&&
     b.end-b.start<=4000&&text.slice(b.start,b.end)===b.selection&&b.selection.isWellFormed()&&b.selection.trim(),'請選取原檔中的 1 至 4000 個字元。')
    for(const session of sessions.values())if(same(session.identity,s.identity))delete session.preview
    if(b.op==='scope')return {selection:b.selection}
    b={op:'preview',reviewed:true,text:text.slice(0,b.start)+b.replacement+text.slice(b.end)}
   }
   if(b.op==='preview'){
    let after
    if(b.backup){
     const row=db.prepare('SELECT body,digest FROM snapshots WHERE id=? AND project=? AND path=?').get(b.backup,project,s.path)
     check(row&&hash(row.body)===row.digest,'備份不存在或內容損壞。')
     after=Buffer.from(row.body)
    }else{
     check(typeof b.text==='string'&&b.text.isWellFormed()&&b.text.trim().length>0,'請輸入完整文字，不接受空白檔案。')
     const bom=before.subarray(0,3).equals(Buffer.from([239,187,191]))?'\ufeff':''
     after=Buffer.from(bom+b.text.replace(/\r\n?/g,'\n').replace(/\n/g,old.includes('\r\n')?'\r\n':'\n'))
    }
    check(after.length<=max,'修改超過 256 KiB。')
    check(!after.equals(before),'沒有變更。')
    const text=decode(after)
    const ticket=randomUUID()
    const digest=hash(after)
    s.preview={after,ticket,digest,reviewed:!!b.reviewed}
    return {before:old,after:text,ticket,bytes:after.length,digest}
   }
   check(b.op==='apply'&&s.preview&&s.preview.ticket===b.ticket&&b.confirm===true,'請先預覽並確認這次變更。')
   if(s.preview.reviewed)check(b.accepted===true&&b.digest===s.preview.digest&&hash(s.preview.after)===b.digest,'請先驗收本次送審版本。')
   const {after}=s.preview
   delete s.preview
   db.prepare('INSERT INTO snapshots VALUES(?,?,?,?,?,?)').run(randomUUID(),project,s.path,Date.now(),before,s.base)
   check(same(inspect(s.path),s.identity)&&read(fd).equals(before),'寫入前檔案已變更，請重新選取。')
   try{
    writeFileSync(fd,after);ftruncateSync(fd,after.length);fsyncSync(fd)
    check(read(fd).equals(after))
   }catch{
    throw Error('寫入或驗證失敗。已保存原始備份，請重新選取並檢查。')
   }
   s.base=hash(after)
   for(const session of sessions.values())if(same(session.identity,s.identity))delete session.preview
   return summary(s,after)
  })
 }
}

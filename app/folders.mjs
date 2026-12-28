// The folder a member may work in: which ones are allowed, a copy taken before each round, what changed, and putting it back.
import {createHash} from 'node:crypto'
import {constants,copyFileSync,existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,realpathSync,rmSync,rmdirSync,statSync,unlinkSync,writeFileSync} from 'node:fs'
import {basename,dirname,isAbsolute,join,parse,relative,resolve} from 'node:path'
import {homedir} from 'node:os'
import {setImmediate as breathe} from 'node:timers/promises'

const check=(v,msg)=>{if(!v)throw Error(msg)}
export const limits={files:5000,bytes:300e6}
// Downloaded packages and Git's own data are neither copied nor compared.
const skipped=new Set(['.git','node_modules','.venv','venv','__pycache__'])
const inside=(parent,child)=>{const r=relative(parent,child);return r===''||!r.startsWith('..')&&!isAbsolute(r)}
const real=p=>{try{return realpathSync.native(p)}catch{return resolve(p)}}
const secret=/^\.env(\.|$)|\.(pem|key|pfx|p12|kdbx)$|^id_(rsa|dsa|ed25519|ecdsa)|^(credentials|secrets?)(\.|$)/i

export function allowedFolder(path,own=[],env=process.env,home=homedir()){
 check(typeof path==='string'&&/^[a-z]:\\/i.test(resolve(path)),'請選擇本機磁碟中的資料夾。')
 const root=real(path),me=real(home)
 check(existsSync(root)&&statSync(root).isDirectory(),'找不到這個資料夾。')
 check(root!==parse(root).root&&!inside(root,me),'範圍太大。請選擇一個只放這次工作內容的資料夾。')
 const system=[env.SystemRoot,env.ProgramFiles,env['ProgramFiles(x86)'],env.ProgramData].filter(Boolean).map(real)
 check(!system.some(s=>inside(s,root)||inside(root,s)),'這是系統或程式的資料夾，不能用來工作。')
 const apps=join(me,'AppData'),temp=join(apps,'Local','Temp')
 check(!inside(root,apps)&&(!inside(apps,root)||inside(temp,root)&&root!==temp),'這個資料夾存放其他程式的資料，不能用來工作。')
 // .ssh, .codex, .claude and the like hold keys and settings.
 check(!inside(me,root)||!relative(me,root).startsWith('.'),'這個資料夾存放設定或金鑰，不能用來工作。')
 check(!own.map(real).some(s=>inside(s,root)||inside(root,s)),'這個資料夾包含 404Human 自己的程式或資料，不能用來工作。')
 return root
}
// Links are never followed: they could lead outside the folder.
function walk(root,{files,bytes}=limits){
 const found=new Map(),dirs=new Set()
 let size=0,whole=true
 const visit=dir=>{
  let list;try{list=readdirSync(dir,{withFileTypes:true})}catch{whole=false;return}
  for(const e of list){
   if(!whole)return
   const p=join(dir,e.name)
   if(e.isSymbolicLink()||skipped.has(e.name.toLowerCase()))continue
   const rel=relative(root,p).replaceAll('\\','/')
   if(e.isDirectory()){dirs.add(rel);visit(p);continue}
   if(!e.isFile())continue
   let s;try{s=statSync(p)}catch{continue}
   size+=s.size
   if(found.size>=files||size>bytes){whole=false;return}
   found.set(rel,{size:s.size,mtime:s.mtimeMs})
  }
 }
 visit(root)
 return {files:found,dirs,bytes:size,whole}
}
export function inspectFolder(path,own){
 const root=allowedFolder(path,own),seen=walk(root)
 return {root,name:basename(root),files:seen.files.size,bytes:seen.bytes,whole:seen.whole,secrets:[...seen.files.keys()].filter(p=>secret.test(basename(p))).slice(0,5)}
}
const at=(root,rel)=>join(root,...rel.split('/'))
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const place=(from,to)=>{mkdirSync(dirname(to),{recursive:true});copyFileSync(from,to,constants.COPYFILE_FICLONE)}
// Before a round: a full copy, so any change can be shown and undone.
export async function take(root,dest,signal){
 const seen=walk(root)
 check(seen.whole,'資料夾太大，無法在執行前備份。')
 mkdirSync(join(dest,'before'),{recursive:true})
 let n=0
 for(const rel of seen.files.keys()){
  try{place(at(root,rel),at(join(dest,'before'),rel))}catch(e){throw Error('無法備份「'+rel+'」，請關閉正在使用它的程式後再試。')}
  if(++n%40===0){await breathe();signal?.throwIfAborted()}
 }
 writeFileSync(join(dest,'index.json'),JSON.stringify({files:Object.fromEntries(seen.files),dirs:[...seen.dirs]}))
}
// '' when there is no such file, null when it is not text.
export const plain=p=>{
 let b;try{b=readFileSync(p)}catch{return ''}
 if(b.length>400000||b.subarray(0,8000).includes(0))return null
 try{return new TextDecoder('utf-8',{fatal:true}).decode(b).replaceAll('\r\n','\n')}catch{return null}
}
// Lines that differ, with a little of what surrounds them.
export function lineDiff(a,b,around=2){
 const x=a===''?[]:a.replace(/\n$/,'').split('\n'),y=b===''?[]:b.replace(/\n$/,'').split('\n')
 let s=0,e=0
 while(s<x.length&&s<y.length&&x[s]===y[s])s++
 while(e<x.length-s&&e<y.length-s&&x.at(-1-e)===y.at(-1-e))e++
 const m=x.slice(s,x.length-e),n=y.slice(s,y.length-e),ops=[]
 if(m.length*n.length>4e6)ops.push(...m.map(t=>'-'+t),...n.map(t=>'+'+t))
 else{
  const w=n.length+1,best=new Uint32Array((m.length+1)*w)
  for(let i=m.length-1;i>=0;i--)for(let j=n.length-1;j>=0;j--)best[i*w+j]=m[i]===n[j]?best[(i+1)*w+j+1]+1:Math.max(best[(i+1)*w+j],best[i*w+j+1])
  let i=0,j=0
  while(i<m.length||j<n.length){
   if(i<m.length&&j<n.length&&m[i]===n[j]){ops.push(' '+m[i++]);j++}
   else if(i<m.length&&(j>=n.length||best[(i+1)*w+j]>=best[i*w+j+1]))ops.push('-'+m[i++])
   else ops.push('+'+n[j++])
  }
 }
 const all=[...x.slice(Math.max(0,s-around),s).map(t=>' '+t),...ops,...x.slice(x.length-e,x.length-e+around).map(t=>' '+t)]
 const near=all.map((l,i)=>all.slice(Math.max(0,i-around),i+around+1).some(t=>t[0]!==' ')),out=[]
 all.forEach((l,i)=>{if(near[i])out.push(l);else if(out.at(-1)!=='⋯')out.push('⋯')})
 return out.join('\n')
}
// After a round: what changed. Only the earlier versions of changed files are kept.
export function settle(root,dest){
 const file=join(dest,'result.json')
 if(existsSync(file))return JSON.parse(readFileSync(file,'utf8'))
 const {files:old,dirs}=JSON.parse(readFileSync(join(dest,'index.json'),'utf8')),now=walk(root,{files:40000,bytes:4e9}),before=join(dest,'before'),files=[]
 let room=600000
 const add=(path,status)=>{
  const a=status==='A'?'':plain(at(before,path)),b=status==='D'?'':plain(at(root,path))
  let diff=a===null||b===null?'':lineDiff(a,b)
  if(diff.length>Math.min(200000,room))diff=''
  room-=diff.length
  files.push({path,status,hash:status==='D'?null:hash(at(root,path)),diff})
 }
 for(const [path,s] of now.files){
  const o=old[path]
  if(!o)add(path,'A')
  else if((o.size!==s.size||o.mtime!==s.mtime)&&(o.size!==s.size||hash(at(before,path))!==hash(at(root,path))))add(path,'M')
 }
 // An incomplete listing must not report files as deleted.
 if(now.whole)for(const path of Object.keys(old))if(!now.files.has(path)&&!existsSync(at(root,path)))add(path,'D')
 const changed=new Set(files.map(f=>f.path))
 for(const path of Object.keys(old))if(!changed.has(path))rmSync(at(before,path),{force:true})
 const result={files,dirs,whole:now.whole}
 writeFileSync(file,JSON.stringify(result))
 return result
}
const direct=(root,rel)=>{let p=root;for(const part of rel.split('/').slice(0,-1)){p=join(p,part);try{if(lstatSync(p).isSymbolicLink())return false}catch{return true}}return true}
// Puts the earlier versions back. New files are moved into the task's own folder, not deleted. Nothing is touched when something changed since.
export function undo(root,dest){
 const {files,dirs}=settle(root,dest),before=join(dest,'before')
 const back=[]
 for(const f of files){
  const p=at(root,f.path),now=existsSync(p)?hash(p):null
  // Already as it was: an earlier attempt got this far before a file was in use.
  if(now===(f.status==='A'?null:hash(at(before,f.path))))continue
  back.push(f)
  check(direct(root,f.path)&&now===f.hash,'「'+f.path+'」之後又有改動，沒有復原任何檔案。')
 }
 const known=new Set(dirs)
 for(const f of back)try{
  const p=at(root,f.path)
  if(f.status!=='A'){place(at(before,f.path),p);continue}
  const kept=at(join(dest,'undone'),f.path)
  place(p,kept);unlinkSync(p)
  // Folders that were made for the new files go too, once empty.
  for(let d=dirname(f.path);d!=='.'&&!known.has(d);d=dirname(d))try{rmdirSync(at(root,d))}catch{break}
 }catch{throw Error('「'+f.path+'」正在被其他程式使用，復原還沒完成。請關閉那個程式後再按一次。')}
 return files.length
}

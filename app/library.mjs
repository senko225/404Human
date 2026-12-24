import {randomUUID} from 'node:crypto'
const types=['核心','偏好','專案','經驗','事件','工作']
export const normalized=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ').replace(/[。!！.]+$/u,'')
function requireValid(test,message='記憶資料格式錯誤'){
 if(!test)throw Error(message)
}
export function library(db){
 db.exec(`CREATE TABLE IF NOT EXISTS memories (
 id TEXT PRIMARY KEY, category TEXT NOT NULL, body TEXT NOT NULL,
 source TEXT NOT NULL, readers TEXT NOT NULL, locked INTEGER NOT NULL,
 archived INTEGER NOT NULL, updated INTEGER NOT NULL, version INTEGER NOT NULL)`)
 db.exec(`CREATE TABLE IF NOT EXISTS revisions (
 id TEXT NOT NULL, version INTEGER NOT NULL, snapshot TEXT NOT NULL,
 PRIMARY KEY(id,version))`)
 const list=()=>db.prepare('SELECT * FROM memories ORDER BY updated DESC,rowid DESC').all().map(x=>({...x,readers:JSON.parse(x.readers)}))
 function versions(id){
  const current=list().find(x=>x.id===id)
  requireValid(current,'找不到這筆記憶')
  return [current,...db.prepare('SELECT snapshot FROM revisions WHERE id=? ORDER BY version DESC').all(id).map(x=>JSON.parse(x.snapshot))]
 }
 function change(b,source,readerIds=['codex','agy','claude']){
  db.exec('SAVEPOINT edit_memory')
  try{
   const id=write(b,source,readerIds)
   db.exec('RELEASE edit_memory')
   return id
  }catch(e){
   db.exec('ROLLBACK TO edit_memory; RELEASE edit_memory')
   throw e
  }
 }
 function write(b,source,readerIds){
  const items=list(),old=items.find(x=>x.id===b.id)
  if(b.id)requireValid(old&&old.version===b.version,'記憶已變動，請重新開啟記憶中心。')
  else requireValid(b.op==='save')
  const entry=old?{...old}:{id:randomUUID(),source,locked:0,archived:0,version:0}
  if(b.op==='delete'){
   requireValid(old.archived&&!old.locked&&b.confirm==='永久刪除','請先封存並輸入「永久刪除」')
   db.prepare('DELETE FROM revisions WHERE id=?').run(old.id)
   if(db.prepare("SELECT name FROM sqlite_master WHERE name='proposals'").get())
    db.prepare('DELETE FROM proposals WHERE noteId=?').run(old.id)
   db.prepare('DELETE FROM memories WHERE id=?').run(old.id)
   return old.id
  }
  if(b.op==='lock'){
   requireValid(!entry.archived);entry.locked=1-entry.locked
  }else{
   requireValid(!entry.locked,'請先解除鎖定')
   if(b.op==='archive')entry.archived=1-entry.archived
   else if(b.op==='restore'){
    const prior=versions(old.id).find(x=>x.version===b.from)
    requireValid(prior&&prior.version<old.version&&!old.archived,'請選擇有效舊版，已封存記憶須先還原')
    entry.body=prior.body;entry.category=prior.category
    entry.readers=old.readers.filter(x=>prior.readers.includes(x))
   }else{
    requireValid(b.op==='save'&&!entry.archived)
    requireValid(types.includes(b.category)&&typeof b.body==='string'&&b.body.trim()&&b.body.length<=600,'請輸入 1 至 600 字元')
    requireValid(Array.isArray(b.readers)&&b.readers.every(x=>readerIds.includes(x)||old?.readers.includes(x)))
    entry.category=b.category;entry.body=b.body.trim();entry.readers=[...new Set(b.readers)]
   }
  }
  const all=[entry,...items.filter(x=>x.id!==entry.id)]
  if(!entry.archived&&b.op!=='lock'&&(!old||entry.body!==old.body||old.archived)){
   requireValid(!items.some(n=>n.id!==entry.id&&!n.archived&&normalized(n.body)===normalized(entry.body)),'相同內容已存在，請編輯原記憶。')
  }
  const pinned=all.filter(x=>!x.archived&&(x.locked||x.category==='核心'))
  requireValid(pinned.reduce((n,x)=>n+x.body.length+10,0)<=2400,'核心及鎖定記憶已滿，請先縮短或解除鎖定。')
  if(old)db.prepare('INSERT INTO revisions VALUES (?,?,?)').run(old.id,old.version,JSON.stringify(old))
  db.prepare('INSERT OR REPLACE INTO memories VALUES (?,?,?,?,?,?,?,?,?)').run(entry.id,entry.category,entry.body,entry.source,JSON.stringify(entry.readers),entry.locked,entry.archived,Date.now(),entry.version+1)
  return entry.id
 }
 return {list,change,versions}
}
import {createSearch} from './search.mjs'
export function selectNotes(items,role,topic){
 const index=createSearch()
 try{
  index.sync({projects:[]},items)
  return index.context(topic,role,null,new Set()).text
 }finally{index.close()}
}

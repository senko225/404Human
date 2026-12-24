import {migrate} from './memory.mjs'
import {DatabaseSync,backup} from 'node:sqlite'
import {join,resolve} from 'node:path'
import {existsSync,mkdirSync,renameSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:net'
import {once} from 'node:events'

function inspect(file,validateTeam=false){
 const db=new DatabaseSync(file,{readOnly:true})
 try{
  if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Database damaged')
  const state=JSON.parse(db.prepare('SELECT body FROM state WHERE id=1').get().body)
  if(!state.projects?.length||!state.projects.every(p=>p.rooms?.length&&p.rooms.every(r=>Array.isArray(r.history)&&Array.isArray(r.jobs)&&r.memory&&r.players)))throw Error('Invalid 404Human database')
  if(db.prepare("SELECT name FROM sqlite_master WHERE type IN ('trigger','view')").get())throw Error('Unexpected schema')
  if(validateTeam)migrate(state)
  return db
 }catch(e){db.close();throw e}
}
async function snapshot(source,target,validateTeam=false){
 const db=inspect(source,validateTeam)
 try{await backup(db,target)}finally{db.close()}
 inspect(target,validateTeam).close()
}
export async function maintain(folder,mode,input,port){
 const socket=createServer(c=>c.destroy())
 socket.listen(port,'127.0.0.1')
 await once(socket,'listening')
 try{
  const db=join(folder,'human.db'),out=join(folder,'backups')
  mkdirSync(out,{recursive:true})
  const label=new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8)
  const file=join(out,label+'.db')
  if(mode==='backup'){await snapshot(db,file);return file}
  if(mode!=='restore'||!input||resolve(input).toLowerCase()===resolve(db).toLowerCase())throw Error('Choose another backup')
  if(['-wal','-shm','-journal'].some(ext=>existsSync(db+ext)))throw Error('Database is in use or requires recovery')
  const temp=join(folder,'validated-'+label+'.db')
  await snapshot(input,temp,true)
  if(existsSync(db))await snapshot(db,file)
  renameSync(temp,db)
  return db
 }finally{socket.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [mode,input]=process.argv.slice(2)
 try{console.log(await maintain(resolve(process.env.HUMAN_DATA||'data'),mode,input,Number(process.env.HUMAN_PORT||40428)))}
 catch(e){console.error(e.message);process.exitCode=1}
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {maintain} from '../maintenance.mjs'
import {migrate} from '../memory.mjs'
import {createMember} from '../members.mjs'

function fixture(name){
 return {projects:[{name,rooms:[{id:'old',name:'討論',history:[],jobs:[],memory:{codex:'成員'},players:['codex']}]}]}
}
function seed(file,state){
 const db=new DatabaseSync(file)
 try{
  db.exec('CREATE TABLE state (id INTEGER PRIMARY KEY,body TEXT)')
  db.prepare('INSERT INTO state VALUES (1,?)').run(JSON.stringify(state))
 }finally{db.close()}
}
test('匯入前驗證成員，拒絕無效封存對話且不覆蓋目前資料',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'human16-')),live=join(folder,'human.db'),source=join(folder,'bad.db')
 seed(live,fixture('原專案'))
 const original=readFileSync(live),invalid=fixture('測試')
 invalid.archivedProjects=fixture('舊資料').projects
 invalid.archivedProjects[0].rooms[0].players=['missing']
 seed(source,invalid)
 await assert.rejects(maintain(folder,'restore',source,0),/成員/)
 assert.deepEqual(readFileSync(live),original)
})
test('舊版備份可匯入，原自訂成員仍可從自動備份還原',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'human16-')),live=join(folder,'human.db'),source=join(folder,'legacy.db')
 const state=fixture('目前')
 migrate(state)
 const room=state.projects[0].rooms[0],id=createMember(room,{provider:'codex',name:'獨立測試'})
 room.memory[id]='自訂備註'
 seed(live,state)
 seed(source,fixture('舊版'))
 await maintain(folder,'restore',source,0)
 const load=()=>{
  const db=new DatabaseSync(live,{readOnly:true})
  try{const data=JSON.parse(db.prepare('SELECT body FROM state').get().body);migrate(data);return data.projects[0].rooms[0]}finally{db.close()}
 }
 assert.equal(load().members.length,3)
 const backups=join(folder,'backups')
 await maintain(folder,'restore',join(backups,readdirSync(backups)[0]),0)
 assert.equal(load().memory[id],'自訂備註')
 assert.equal(load().members.at(-1).id,id)
})

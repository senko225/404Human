import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,realpathSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {collaboration} from '../collaboration.mjs'
import {workspace} from '../workspace.mjs'
const ids=['codex','claude','agy']
const reply=(id)=>id==='codex'?'{"replacement":"新版"}':'{"pass":true,"reason":"保留原本格式"}'
async function setup(t,ask=reply){
 const dir=mkdtempSync(join(realpathSync.native(tmpdir()),'human-team-'))
 const path=join(dir,'draft.md'),text='隱私內容\r\n原文\r\n不應傳送的尾段'
 writeFileSync(path,text)
 const db=new DatabaseSync(':memory:')
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})})
 const edit=workspace(db,async()=>path)
 const {token}=await edit({op:'pick'},'p')
 const calls=[],events=[]
 const team=collaboration(edit,async(...args)=>{calls.push(args);return ask(...args)},()=>events.push({...team.status()}))
 const start=extra=>team.start({token,team:ids,limit:3,start:5,end:7,selection:'原文',consent:true,request:'更新文字',...extra},'p',ids)
 const apply=(x,extra)=>edit({token,op:'apply',ticket:x.ticket,digest:x.digest,confirm:true,accepted:true,...extra},'p')
 return {team,token,start,apply,calls,events,path,text,edit}
}
test('只發送選區，獨立審查兩次，驗收雜湊和票證綁定',async t=>{
 const {calls,start,apply,path,text,events}=await setup(t)
 const diff=await start()
 assert.equal(calls.length,3)
 assert.ok(calls.every(([,s])=>!s.includes('隱私內容')&&!s.includes('不應傳送的尾段')&&!s.includes(path)))
 assert.ok(events.every(e=>!JSON.stringify(e).includes('原文')))
 assert.equal(readFileSync(path,'utf8'),text)
 await assert.rejects(apply(diff,{accepted:false}))
 await assert.rejects(apply(diff,{digest:'wrong'}))
 await apply(diff)
 assert.equal(readFileSync(path,'utf8'),text.replace('原文','新版'))
 await assert.rejects(apply(diff))
})
test('拒絕偽造選區、未同意、重複角色及超過額度',async t=>{
 const {calls,start}=await setup(t)
 for(const input of [{selection:'其他'},{consent:false},{limit:2},{limit:4},{team:['agy','agy','codex']},{team:['a','b','c']}]){
  await assert.rejects(start(input))
 }
 assert.equal(calls.length,0)
})
test('未通過或格式異常即停止，不產生寫入票證',async t=>{
 const {calls,start,path,text}=await setup(t,id=>id==='codex'?reply(id):'{"pass":false,"reason":"不符需求"}')
 const diff=await start()
 assert.equal(diff.passed,false)
 assert.equal(diff.ticket,undefined)
 assert.equal(calls.length,2)
 assert.equal(readFileSync(path,'utf8'),text)
 const bad=await setup(t,()=>'<public>錯誤</public>')
 await assert.rejects(bad.start())
 assert.equal(bad.calls.length,1)
})
test('多視窗競爭、停止、寫入後舊預覽失效',async t=>{
 const {team,calls,start}=await setup(t,(id,prompt,signal)=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('停止')))))
 const task=start()
 await new Promise(resolve=>setImmediate(resolve))
 await assert.rejects(start())
 team.cancel(team.status().id)
 await assert.rejects(task)
 assert.equal(team.status(),null)
 assert.equal(calls.length,1)
 const other=await setup(t)
 const second=await other.edit({op:'pick'},'p')
 const preview=await other.edit({op:'preview',token:second.token,text:'other'},'p')
 const diff=await other.start({team:ids.slice(0,2),limit:2})
 await assert.rejects(other.edit({op:'apply',token:second.token,ticket:preview.ticket,confirm:true},'p'))
 assert.equal(other.calls.length,2)
 writeFileSync(other.path,'外部變更')
 await assert.rejects(other.apply(diff))
 assert.equal(readFileSync(other.path,'utf8'),'外部變更')
})


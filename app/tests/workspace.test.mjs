import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,realpathSync,writeFileSync,readFileSync,linkSync,mkdirSync,symlinkSync,rmSync,renameSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {workspace} from '../workspace.mjs'
function fixture(t){
 const dir=mkdtempSync(join(realpathSync.native(tmpdir()),'human-file-'))
 const db=new DatabaseSync(':memory:')
 t.after(()=>{db.close();rmSync(dir,{force:true,recursive:true})})
 let file=join(dir,'設計文件.md')
 writeFileSync(file,'\ufeff原始內容\r\n第二行\r\n')
 const action=workspace(db,async()=>file,[join(dir,'service')])
 const call=(op,args={},project='p')=>action({op,...args},project)
 return {dir,db,file,call,choose:path=>file=path}
}
test('預覽不寫入，確認後保留 BOM 和 CRLF，還原也備份',async t=>{
 const {file,call}=fixture(t)
 const {token}=await call('pick')
 const preview=await call('preview',{token,text:'修改\n'})
 assert.equal(readFileSync(file,'utf8'),'\ufeff原始內容\r\n第二行\r\n')
 const args={token,ticket:preview.ticket,confirm:true}
 await assert.rejects(call('apply',{...args,confirm:false}))
 const saved=await call('apply',args)
 assert.equal(readFileSync(file,'utf8'),'\ufeff修改\r\n')
 await assert.rejects(call('apply',args))
 await call('close',{token})
 await assert.rejects(call('preview',{token,text:'test'}))
 const reopened=await call('pick')
 const backup=saved.versions[0].id
 const diff=await call('preview',{token:reopened.token,backup})
 const result=await call('apply',{token:reopened.token,ticket:diff.ticket,confirm:true})
 assert.equal(result.versions.length,2)
 assert.equal(readFileSync(file,'utf8'),'\ufeff原始內容\r\n第二行\r\n')
})
test('禁止傳入任意路徑、跨專案使用及跨檔備份',async t=>{
 const {call,choose,file,dir}=fixture(t)
 await assert.rejects(call('pick',{path:file}))
 const {token}=await call('pick')
 await assert.rejects(call('preview',{token,text:'test'},'else'))
 const {ticket}=await call('preview',{token,text:'test'})
 const result=await call('apply',{token,ticket,confirm:true})
 const other=join(dir,'other.md')
 writeFileSync(other,'other')
 choose(other)
 const target=await call('pick')
 await assert.rejects(call('preview',{token:target.token,backup:result.versions[0].id}))
 assert.equal(readFileSync(other,'utf8'),'other')
})
test('拒絕被替換的檔案、過期預覽及外部修改',async t=>{
 const {call,file}=fixture(t)
 const {token}=await call('pick')
 const old=await call('preview',{token,text:'first'})
 const {ticket}=await call('preview',{token,text:'second'})
 await assert.rejects(call('apply',{token,ticket:old.ticket,confirm:true}))
 writeFileSync(file,'外部變更')
 await assert.rejects(call('apply',{token,ticket,confirm:true}))
 assert.equal(readFileSync(file,'utf8'),'外部變更')
 renameSync(file,file+'.old');writeFileSync(file,'\ufeff原始內容\r\n第二行\r\n')
 await assert.rejects(call('apply',{token,ticket,confirm:true}))
})
test('拒絕硬連結、目錄接合點、越界路徑及內部服務目錄',async t=>{
 const {dir,call,choose,file}=fixture(t)
 const inner=join(dir,'service');mkdirSync(inner)
 const target=join(inner,'test.txt');writeFileSync(target,'test')
 choose(target);await assert.rejects(call('pick'))
 const alias=join(dir,'pointer')
 symlinkSync(inner,alias,'junction')
 choose(join(alias,'test.txt'));await assert.rejects(call('pick'))
 choose(inner+'/../設計文件.md');await assert.rejects(call('pick'))
 linkSync(file,join(dir,'other.md'));choose(file);await assert.rejects(call('pick'))
})
test('拒絕非文字檔案及過大草稿',async t=>{
 const {call,file}=fixture(t)
 const {token}=await call('pick')
 for(const text of ['ABC\0D','字'.repeat(90000),'  '])await assert.rejects(call('preview',{token,text}))
 writeFileSync(file,Buffer.from([255]))
 await assert.rejects(call('pick'))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {join} from 'node:path'
import {apply,changes,inspect,makeCopy,undo} from '../repo.mjs'
import {box,finalText,toolFolders,workerArgs} from '../isolate.mjs'
import {devTasks,passed,verdict} from '../devtasks.mjs'
const root=mkdtempSync(join(tmpdir(),'h404-dev-'))
test.after(()=>rmSync(root,{recursive:true,force:true}))
let n=0
function project(crlf='false'){
 const dir=join(root,'p'+ ++n);mkdirSync(join(dir,'src'),{recursive:true})
 const git=(...a)=>execFileSync('git',['-C',dir,...a],{encoding:'utf8',stdio:'pipe'})
 git('init','-q','-b','main');git('config','user.name','t');git('config','user.email','t@localhost');git('config','core.autocrlf',crlf);git('config','commit.gpgsign','false')
 const nl=crlf==='true'?'\r\n':'\n'
 writeFileSync(join(dir,'src','a.txt'),'one'+nl+'two'+nl);writeFileSync(join(dir,'old.txt'),'old'+nl);writeFileSync(join(dir,'package.json'),'{"scripts":{"test":"node --test"}}'+nl)
 git('add','.');git('commit','-qm','start')
 return {dir,git}
}
async function copyOf(p){const at=join(root,'c'+ ++n),info=await inspect(p.dir);await makeCopy(info.root,info.head,at);return {at,info}}
const edit=at=>{writeFileSync(join(at,'copy','src','a.txt'),readFileSync(join(at,'copy','src','a.txt'),'utf8').replace('two','2'));writeFileSync(join(at,'copy','新增.txt'),'new\n');rmSync(join(at,'copy','old.txt'))}

test('選擇專案時說明分支、未提交的改動與測試指令',async()=>{
 const p=project();writeFileSync(join(p.dir,'draft.txt'),'x')
 const info=await inspect(p.dir);assert.equal(info.branch,'main');assert.equal(info.unsaved,1);assert.equal(info.test,'npm test')
 await assert.rejects(inspect(join(p.dir,'src')),/最上層/);symlinkSync(p.dir,join(root,'way'),'junction');assert.equal((await inspect(join(root,'way'))).head,info.head);rmSync(join(root,'way'),{recursive:true});await assert.rejects(inspect(root),/不是 Git/)
})
for(const crlf of ['false','true'])test('副本的改動可套用並完整復原，不提交也不留下分支 autocrlf='+crlf,async()=>{
 const p=project(crlf),{at,info}=await copyOf(p),before=readFileSync(join(p.dir,'src','a.txt'))
 assert.deepEqual((await changes(at)).files,[]);assert.ok(!existsSync(join(at,'copy','.git')))
 edit(at)
 const now=await changes(at);assert.deepEqual(now.files.map(f=>f.status+f.path).sort(),['Asrc/a.txt'.replace('A','M'),'A新增.txt','Dold.txt'].sort());assert.match(now.diff,/-two/)
 assert.equal(p.git('status','--porcelain'),'')
 await assert.rejects(apply(p.dir,info.head,at,'0'.repeat(40)),/差異不同|差異/)
 assert.equal(await apply(p.dir,info.head,at,now.tree),3)
 assert.equal(readFileSync(join(p.dir,'src','a.txt'),'utf8'),before.toString().replace('two','2'));assert.ok(!existsSync(join(p.dir,'old.txt')))
 assert.equal(p.git('rev-parse','HEAD').trim(),info.head);assert.equal(p.git('branch','--list').trim(),'* main')
 assert.equal(undo(p.dir,at),3);assert.deepEqual(readFileSync(join(p.dir,'src','a.txt')),before);assert.equal(p.git('status','--porcelain'),'')
})
test('專案在期間改過同一檔案時不套用，套用後又改過時不復原',async()=>{
 const p=project(),{at,info}=await copyOf(p);edit(at);const {tree}=await changes(at)
 writeFileSync(join(p.dir,'src','a.txt'),'mine\n');await assert.rejects(apply(p.dir,info.head,at,tree),/已經不同.*a\.txt/)
 assert.ok(existsSync(join(p.dir,'old.txt')));assert.equal(readFileSync(join(p.dir,'src','a.txt'),'utf8'),'mine\n')
 p.git('checkout','-q','--','.');writeFileSync(join(p.dir,'新增.txt'),'mine');await assert.rejects(apply(p.dir,info.head,at,tree),/已經不同/)
 rmSync(join(p.dir,'新增.txt'));await apply(p.dir,info.head,at,tree);writeFileSync(join(p.dir,'src','a.txt'),'later\n')
 assert.throws(()=>undo(p.dir,at),/又有改動/);assert.equal(readFileSync(join(p.dir,'src','a.txt'),'utf8'),'later\n')
})
test('副本中的連結、Git 資料與隱藏差異的屬性都不會被接受',async()=>{
 const p=project(),{at}=await copyOf(p),copy=join(at,'copy')
 symlinkSync(p.dir,join(copy,'way-out'),'junction');await assert.rejects(changes(at),/連結/);rmSync(join(copy,'way-out'),{recursive:true})
 mkdirSync(join(copy,'x','.GIT'),{recursive:true});await assert.rejects(changes(at),/Git 資料/);rmSync(join(copy,'x'),{recursive:true})
 assert.ok(existsSync(join(p.dir,'old.txt')))
 writeFileSync(join(copy,'.gitattributes'),'* -diff binary filter=evil\n');writeFileSync(join(copy,'src','a.txt'),'hidden change\n')
 assert.match((await changes(at)).diff,/\+hidden change/)
})
test('專案路徑中的連結不會被寫穿',async()=>{
 const p=project(),{at,info}=await copyOf(p),elsewhere=join(root,'else'+ ++n);mkdirSync(elsewhere)
 mkdirSync(join(at,'copy','lib'));writeFileSync(join(at,'copy','lib','b.txt'),'b');const {tree}=await changes(at)
 symlinkSync(elsewhere,join(p.dir,'lib'),'junction');await assert.rejects(apply(p.dir,info.head,at,tree),/連結/);assert.ok(!existsSync(join(elsewhere,'b.txt')))
})
test('各 CLI 的參數不含略過權限的選項',()=>{
 const listing='shell_tool  stable  true\nunified_exec  stable  true\napps  stable  true\nhooks  stable  true'
 for(const id of ['codex','claude','agy'])for(const boxed of [true,false]){
  const a=workerArgs(id,{prompt:'x',seconds:300,boxed,listing}).join(' ')
  assert.ok(!/dangerous|bypass|skip-permissions|full-access|--mode auto/i.test(a),a)
 }
 const codex=workerArgs('codex',{seconds:300,boxed:true,listing});assert.ok(codex.includes('apps')&&codex.includes('hooks')&&!codex.includes('shell_tool')&&!codex.includes('--sandbox'))
 const claude=workerArgs('claude',{seconds:300});assert.equal(claude.at(-1),'Read,Edit,Write,Glob,Grep');assert.ok(claude.includes('--restricted'))
 const rules=boxed=>{const a=workerArgs('agy',{seconds:300,boxed});return JSON.parse(a[a.indexOf('--settings')+1]).permissions}
 assert.deepEqual(rules(true).allow,['command(*)']);assert.deepEqual(rules(false).allow,[]);assert.ok(rules(false).deny.includes('command(*)'))
 assert.match(box(['C:\\a b']).join(' '),/":root"="deny".*"C:\\\\a b"="read"/)
})
test('只開放指令用到的工具資料夾，不開放整個使用者資料夾',()=>{
 const home=join(root,'home'),py=join(home,'AppData','Local','Py');for(const d of [join(py,'Scripts'),join(home,'bin')])mkdirSync(d,{recursive:true})
 writeFileSync(join(py,'Scripts','pytest.exe'),'');writeFileSync(join(home,'bin','mine.cmd'),'')
 const path=[join(py,'Scripts'),join(home,'bin')].join(';')
 assert.deepEqual(toolFolders('pytest -q',path,home),[py]);assert.deepEqual(toolFolders('mine',path,home),[]);assert.deepEqual(toolFolders('node --test','',homedir()),[])
})
test('審查回覆需有明確結果',()=>{
 assert.deepEqual(verdict('```json\n{"pass":false,"reason":"a.js 少了檢查"}\n```'),{pass:false,reason:'a.js 少了檢查'})
 for(const x of ['通過','{"pass":"yes","reason":"x"}','{"pass":true,"reason":""}'])assert.throws(()=>verdict(x),/格式/)
 assert.equal(finalText('codex','{"type":"item.completed","item":{"type":"agent_message","text":"ok"}}\nnoise'),'ok');assert.equal(finalText('claude','x'),'')
})
// The whole flow with stand-ins for the CLIs, on real Git projects.
function flow({edits,tests=[0],reviews=['{"pass":true,"reason":"好"}'],boxed=true}){
 const list=[],prompts=[],asked=[];let i=0,k=0,q=0
 const who=(room,id)=>({name:id,provider:id,cli:!id.startsWith('api'),settings:async()=>({model:'',effort:''})})
 const tools={unlinkPackages(){},checkBox:async()=>boxed,runTests:async()=>({code:tests[Math.min(k++,tests.length-1)],out:'測試輸出'+k,seconds:1}),
  runWorker:async(id,at,prompt,{signal})=>{prompts.push(prompt);await edits[Math.min(i++,edits.length-1)](join(at,'copy'),signal);return {note:'done',seconds:1,error:''}}}
 const dev=devTasks({list,dir:join(root,'d'+ ++n),who,notify(){},log(){},lang:()=>'zh-Hant',tools,ask:async(room,r,prompt)=>{asked.push(prompt);const x=reviews[Math.min(q++,reviews.length-1)];if(x instanceof Error)throw x;return x}})
 return {dev,list,prompts,asked}
}
const settle=async f=>{for(let i=0;i<2400&&f.dev.status();i++)await new Promise(r=>setTimeout(r,25));assert.equal(f.dev.status(),null)}
const write=(name,body)=>copy=>writeFileSync(join(copy,name),body)
const ask={goal:'改好它',test:'node --test',worker:'codex',reviewer:'claude',limit:2,minutes:5,consent:true}
test('流程：測試失敗與審查退回都會帶著原因重做，通過後才可直接套用',async()=>{
 const p=project(),f=flow({edits:[write('b.txt','1'),write('b.txt','2'),write('b.txt','3')],tests:[0,1,0],reviews:['{"pass":false,"reason":"少了說明"}','{"pass":true,"reason":"好"}']})
 const info=await f.dev.open(p.dir);assert.throws(()=>f.dev.begin({...ask,token:info.token,reviewer:'codex'},{id:'r'}),/不同的來源/);assert.throws(()=>f.dev.begin({...ask,token:info.token,worker:'api_1'},{id:'r'}),/API 成員只能審查/)
 f.dev.begin({...ask,limit:3,token:info.token},{id:'r'});await settle(f)
 const [t]=f.list;assert.equal(t.status,'待驗收');assert.equal(t.tries.length,3);assert.ok(passed(t));assert.equal(t.before.code,0)
 assert.match(f.prompts[1],/結束代碼 1/);assert.match(f.prompts[2],/少了說明/);assert.equal(f.asked.length,2);assert.match(f.asked[0],/"exitCode":0/)
 const [d]=await Promise.all([f.dev.diff(t.id),f.dev.diff(t.id),f.dev.diff(t.id)]);assert.equal(await f.dev.apply({id:t.id,tree:d.tree,confirm:true}),1);assert.equal(readFileSync(join(p.dir,'b.txt'),'utf8'),'3')
 f.dev.undo(t.id);assert.ok(!existsSync(join(p.dir,'b.txt')));f.dev.remove(t.id);assert.equal(f.list.length,0);assert.ok(existsSync(join(p.dir,'old.txt')))
})
test('流程：沒通過時需另外確認，沒有改動算失敗，審查出錯不當成通過',async()=>{
 const p=project(),bad=flow({edits:[write('b.txt','1')],tests:[1]});bad.dev.begin({...ask,limit:1,token:(await bad.dev.open(p.dir)).token},{id:'r'});await settle(bad)
 const [t]=bad.list,{tree}=await bad.dev.diff(t.id);assert.ok(!passed(t));await assert.rejects(bad.dev.apply({id:t.id,tree,confirm:true}),/沒有全部通過/)
 const none=flow({edits:[()=>{}]});none.dev.begin({...ask,token:(await none.dev.open(p.dir)).token},{id:'r'});await settle(none);assert.equal(none.list[0].status,'失敗');assert.match(none.list[0].error,/沒有改動/);assert.equal(none.asked.length,0)
 const odd=flow({edits:[write('b.txt','1')],reviews:[Error('已達用量限制')]});odd.dev.begin({...ask,token:(await odd.dev.open(p.dir)).token},{id:'r'});await settle(odd);assert.ok(!passed(odd.list[0]));assert.equal(odd.list[0].tries[0].review.error,'已達用量限制')
})
test('流程：隔離無法使用時 Codex 不執行，其他成員不測試',async()=>{
 const p=project(),f=flow({edits:[write('b.txt','1')],boxed:false});f.dev.begin({...ask,token:(await f.dev.open(p.dir)).token},{id:'r'});await settle(f);assert.equal(f.list[0].status,'失敗');assert.equal(f.prompts.length,0)
 const g=flow({edits:[write('b.txt','1')],boxed:false});g.dev.begin({...ask,worker:'claude',reviewer:'agy',token:(await g.dev.open(p.dir)).token},{id:'r'});await settle(g);assert.equal(g.list[0].status,'待驗收');assert.equal(g.list[0].tries[0].test,undefined);assert.ok(!passed(g.list[0]))
})
test('流程：停止後可從副本繼續，重新啟動後不會自動執行',async()=>{
 const p=project(),slow=(copy,signal)=>{writeFileSync(join(copy,'half.txt'),'x');return new Promise((_,no)=>signal.addEventListener('abort',()=>no(signal.reason)))}
 const f=flow({edits:[slow,write('b.txt','1')]});f.dev.begin({...ask,token:(await f.dev.open(p.dir)).token},{id:'r'})
 for(let i=0;i<2400&&f.list[0].status!=='修改中';i++)await new Promise(r=>setTimeout(r,25))
 const id=f.list[0].id;assert.throws(()=>f.dev.remove(id),/先停止/);await new Promise(r=>setTimeout(r,100));f.dev.stop(id);await settle(f);assert.equal(f.list[0].status,'已停止')
 f.dev.again({id,note:'記得加說明'},{id:'r'});await settle(f);assert.equal(f.list[0].status,'待驗收');assert.match(f.prompts[1],/記得加說明/);assert.equal((await f.dev.diff(id)).files.length,2)
 const list=[{...f.list[0],status:'修改中'}];devTasks({list,dir:root,who(){},notify(){},log(){},lang:()=>'en',ask(){assert.fail()}});assert.equal(list[0].status,'已中斷')
})

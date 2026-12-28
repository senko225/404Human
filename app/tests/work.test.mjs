import test from 'node:test'
import assert from 'node:assert/strict'
import {chmodSync,existsSync,mkdtempSync,mkdirSync,readFileSync,realpathSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {join,parse} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {above,bare,onlyShows,claudeArgs,claudeTalk,codexArgs,codexTalk,decide,grant,guarded,within} from '../agent.mjs'
import * as folders from '../folders.mjs'
import {agentPrompt,workTasks} from '../worktasks.mjs'
const root=realpathSync.native(mkdtempSync(join(tmpdir(),'h404-work-')))
test.after(()=>rmSync(root,{recursive:true,force:true}))
let n=0
const place=()=>{const d=join(root,'f'+ ++n);mkdirSync(join(d,'sub'),{recursive:true});writeFileSync(join(d,'a.txt'),'one\r\ntwo\r\n');writeFileSync(join(d,'sub','b.txt'),'b');return d}
const grants=()=>({edit:false,commands:new Set(),hosts:new Set()})

test('不使用任何略過權限的參數，只讀沒有改檔與指令工具',()=>{
 for(const level of ['read','ask','auto'])for(const web of [true,false]){
  const c=claudeArgs({level,web}),x=codexArgs({level,web,listing:'shell_tool  stable  true\nhooks  stable  true'}),all=[...c,...x].join(' ')
  assert.ok(!/dangerous|bypass|yolo|full-access|skip-permissions|approve-for-me/i.test(all))
  for(const need of ['--restricted','--strict-mcp-config','--no-chrome'])assert.ok(c.includes(need))
  assert.equal(c[c.indexOf('--permission-prompts')+1],'host');assert.equal(c[c.indexOf('--permission-mode')+1],'manual')
  const tools=c[c.indexOf('--tools')+1].split(',');assert.equal(tools.includes('Bash'),level!=='read');assert.equal(tools.includes('Write'),level!=='read');assert.equal(tools.includes('WebFetch'),web)
  assert.ok(x.includes('web_search="'+(web?'cached':'disabled')+'"')&&x.includes('hooks'));assert.ok(x.join(' ').includes('":root"="deny"'))
  assert.equal(x.join(' ').includes('"."="write"'),level!=='read');assert.equal(x.some(a=>a.includes(':read-only')),level==='read')
 }
})
test('依等級決定允許、拒絕或詢問',()=>{
 const edit={kind:'edit',paths:['a']},run={kind:'command',command:'x'},page={kind:'web',host:'a.b'},on=(q,level,web=true,g=grants())=>decide(q,{level,web},g)
 assert.deepEqual([edit,run,{kind:'other'}].map(q=>on(q,'read')),['deny','deny','deny'])
 assert.deepEqual([on(edit,'ask'),on(edit,'auto'),on(run,'ask'),on(run,'auto'),on(page,'read'),on(page,'auto',false)],['ask','allow','ask','ask','ask','deny'])
 for(const flag of ['outside','guarded'])assert.equal(on({...edit,[flag]:true},'auto'),'ask')
 // Reading commands pass only where the isolation closes everything else.
 assert.equal(on({...run,reads:true,isolated:true},'ask'),'allow');assert.equal(on({...run,reads:true},'ask'),'ask')
 const g=grants();grant({...edit,outside:true},g);grant({...edit,guarded:true},g);assert.equal(on(edit,'ask',true,g),'ask')
 grant(edit,g);grant(run,g);grant(page,g)
 assert.deepEqual([on(edit,'ask',true,g),on(run,'ask',true,g),on({...run,command:'x y'},'ask',true,g),on(page,'ask',true,g),on({...page,host:'c.b'},'ask',true,g),on({...edit,outside:true},'ask',true,g)],['allow','allow','ask','allow','ask','ask'])
})
test('路徑與會影響其他工具的檔案',()=>{
 assert.equal(within('C:\\w','C:\\w\\a\\b.txt'),'a/b.txt');assert.equal(within('C:\\w','C:\\w'),'');for(const p of ['C:\\w2\\a','..\\a','D:\\a','C:\\w\\..\\x'])assert.equal(within('C:\\w',p),null)
 for(const p of ['.git/hooks/pre-commit','a/.vscode/tasks.json','CLAUDE.md','x/AGENTS.md','.github/workflows/a.yml','.npmrc'])assert.ok(guarded(p),p)
 for(const p of ['a.md','gitlog.txt','claude.txt'])assert.ok(!guarded(p),p)
 assert.equal(bare('"C:\\W\\powershell.exe" -Command \'node a\''),'node a');assert.equal(bare('"C:\\W\\powershell.exe" -Command "a \'b\'"'),"a 'b'");assert.equal(bare('cmd /c x'),'cmd /c x')
 assert.ok(above('C:\\a\\b').includes('C:\\package.json')&&!above('C:\\a\\b').includes('C:\\a\\b\\package.json'))
})
test('隔離中的純讀取指令不必詢問，其他都要',()=>{
 assert.equal(bare('"C:\\W\\powershell.exe" -Command "gc .\\\\a.md; echo \\"x\\""'),'gc .\\a.md; echo "x"')
 assert.equal(bare('"C:\\W\\powershell.exe" -Command \'$t = .\'"\\\\a.csv\n\"\'$p\''),'$t = .\\a.csv\n$p')
 for(const odd of ['"C:\\W\\powershell.exe" -Command \'a\' -File b.ps1','"C:\\W\\powershell.exe" -Command "a'])assert.equal(bare(odd),odd)
 for(const c of ['Get-Content -LiteralPath .\\a.md -Encoding UTF8; gc b.csv','Get-ChildItem -Recurse | Select-Object Name','dir'])assert.ok(onlyShows(c),c)
 for(const c of ['gc a > b','gc $(node a)','gc a; node b','dir | % {node $_}','node a.js','','gc a & node b','dir\nnode a','Get-Contents a'])assert.ok(!onlyShows(c),c)
})
test('Claude Code 的步驟、確認與結果',()=>{
 const sent=[],seen=[],talk=claudeTalk({prompt:'p',folder:'C:\\w',level:'ask'},x=>sent.push(x),e=>seen.push(e)),say=x=>talk(JSON.stringify(x))
 assert.equal(sent[1].message.content,'p')
 say({type:'stream_event',event:{type:'content_block_delta',delta:{type:'text_delta',text:'嗨'}}});assert.equal(seen.at(-1).text,'嗨')
 say({type:'assistant',uuid:'u',message:{content:[{type:'tool_use',id:'t1',name:'PowerShell',input:{command:'dir'}}]}});assert.deepEqual([seen.at(-1).kind,seen.at(-1).state],['command','run'])
 say({type:'control_request',request_id:'r1',request:{subtype:'can_use_tool',tool_name:'PowerShell',input:{command:'dir'},tool_use_id:'t1'}})
 const q=seen.at(-1);assert.equal(q.isolated,false);q.reply(false);assert.equal(sent.at(-1).response.response.behavior,'deny')
 say({type:'control_request',request_id:'r2',request:{subtype:'can_use_tool',tool_name:'Edit',input:{file_path:'C:\\w\\a.txt',old_string:'1',new_string:'2'}}})
 assert.deepEqual([seen.at(-1).paths,seen.at(-1).outside,seen.at(-1).diff],[['a.txt'],false,'-1\n+2']);seen.at(-1).reply(true);assert.deepEqual(sent.at(-1).response.response.updatedInput.new_string,'2')
 // Replacing a file shows what is lost, not only what is new.
 const f=place();const over=[];claudeTalk({prompt:'p',folder:f,level:'ask'},()=>{},e=>over.push(e))(JSON.stringify({type:'control_request',request_id:'r',request:{subtype:'can_use_tool',tool_name:'Write',input:{file_path:join(f,'a.txt'),content:'one\n3\n'}}}))
 assert.equal(over[0].diff,' one\n-two\n+3');assert.ok(!over[0].fresh)
 say({type:'control_request',request_id:'r3',request:{subtype:'can_use_tool',tool_name:'Write',input:{file_path:'C:\\x\\a.txt',content:'2'}}});assert.ok(seen.at(-1).outside)
 say({type:'control_request',request_id:'r4',request:{subtype:'hook_callback'}});assert.equal(sent.at(-1).response.subtype,'error')
 say({type:'user',message:{content:[{type:'tool_result',tool_use_id:'t1',is_error:true,content:'no'}]}});assert.deepEqual([seen.at(-1).state,seen.at(-1).out],['fail',undefined])
 say({type:'assistant',uuid:'v',message:{content:[{type:'text',text:'好了'}]}});say({type:'result',is_error:false,result:'好了'})
 assert.deepEqual(seen.slice(-2).map(e=>e.type),['drop','end']);assert.equal(seen.at(-1).answer,'好了');talk('not json')
})
const startCodex=(level,over={})=>{
 const sent=[],seen=[],talk=codexTalk({prompt:'p',folder:'C:\\w',level},x=>sent.push(x),e=>seen.push(e)),say=x=>talk(JSON.stringify(x))
 say({id:1,result:{}});say({id:2,result:{data:[{isDefault:true,model:'m',defaultReasoningEffort:'low'}]}})
 say({id:3,result:{thread:{id:'T'},model:'m',approvalPolicy:sent.at(-1).params.approvalPolicy,approvalsReviewer:'user',activePermissionProfile:{id:'h404'},...over}})
 return {sent,seen,say}
}
test('Codex 的隔離或確認對象不符時，不送出要求',()=>{
 for(const over of [{approvalsReviewer:'auto_review'},{activePermissionProfile:null},{approvalPolicy:'x'},{model:'other'}]){
  const {sent,seen}=startCodex('ask',over);assert.equal(seen.at(-1).type,'end');assert.ok(seen.at(-1).error);assert.ok(!sent.some(x=>x.method==='turn/start'))
 }
 const {sent,seen,say}=startCodex('ask');say({id:4,result:{data:[{name:'x',tools:{a:1}}]}});assert.ok(seen.at(-1).error&&!sent.some(x=>x.method==='turn/start'))
})
test('Codex 的步驟、確認與結果',()=>{
 const {sent,seen,say}=startCodex('ask');say({id:4,result:{data:[]}});assert.equal(sent.at(-1).method,'turn/start')
 const item=(m,x)=>say({method:'item/'+m,params:{threadId:'T',item:x}})
 say({method:'item/commandExecution/requestApproval',id:0,params:{itemId:'c',command:'dir',commandActions:[{type:'read'}]}});assert.ok(seen.at(-1).reads&&seen.at(-1).isolated);seen.at(-1).reply(true);assert.deepEqual(sent.at(-1),{id:0,result:{decision:'accept'}})
 say({method:'item/commandExecution/requestApproval',id:1,params:{itemId:'c',command:'dir',reason:'outside',commandActions:[{type:'read'}]}});assert.ok(!seen.at(-1).reads);seen.at(-1).reply(false);assert.equal(sent.at(-1).result.decision,'decline')
 item('started',{type:'fileChange',id:'f',status:'inProgress',changes:[{path:'C:\\w\\n.txt',kind:{type:'add'},diff:'x\ny\n'}]})
 say({method:'item/fileChange/requestApproval',id:2,params:{itemId:'f'}});assert.deepEqual([seen.at(-1).paths,seen.at(-1).diff,seen.at(-1).outside],[['n.txt'],'+x\n+y',false])
 item('started',{type:'fileChange',id:'g',status:'inProgress',changes:[{path:'C:\\w\\n.txt',kind:{type:'update',move_path:'C:\\o\\n.txt'},diff:''}]});say({method:'item/fileChange/requestApproval',id:3,params:{itemId:'g'}});assert.ok(seen.at(-1).outside)
 // A change that was never shown cannot be agreed to.
 const before=seen.length;say({method:'item/fileChange/requestApproval',id:4,params:{itemId:'?'}});assert.equal(seen.length,before);assert.equal(sent.at(-1).result.decision,'decline')
 say({method:'item/permissions/requestApproval',id:5,params:{itemId:'?'}});assert.deepEqual(sent.at(-1).result,{permissions:{}});say({method:'item/tool/requestUserInput',id:6,params:{}});assert.ok(sent.at(-1).error)
 item('completed',{type:'agentMessage',id:'m',phase:'commentary',text:'看看'});assert.equal(seen.at(-1).kind,'text');item('completed',{type:'agentMessage',id:'z',phase:'final_answer',text:'完成'})
 say({method:'turn/completed',params:{threadId:'T',turn:{status:'completed'}}});assert.equal(seen.at(-1).answer,'完成')
})
test('只接受一般的工作資料夾',()=>{
 const f=place(),home=homedir();assert.equal(folders.allowedFolder(f),f)
 for(const p of [parse(f).root,home,join(home,'..'),process.env.SystemRoot,process.env.ProgramFiles,join(home,'AppData','Local'),tmpdir(),join(f,'missing'),'\\\\server\\x',7])assert.throws(()=>folders.allowedFolder(p),undefined,String(p))
 assert.throws(()=>folders.allowedFolder(f,[join(f,'sub')]),/404Human/);assert.throws(()=>folders.allowedFolder(join(f,'sub'),[f]),/404Human/)
 // A link is judged by where it leads.
 const link=join(root,'way');symlinkSync(join(home,'AppData'),link,'junction');assert.throws(()=>folders.allowedFolder(link));rmSync(link)
 const fake=join(root,'home');mkdirSync(join(fake,'.ssh'),{recursive:true});assert.throws(()=>folders.allowedFolder(join(fake,'.ssh'),[],{},fake),/金鑰/)
 writeFileSync(join(f,'.env'),'');assert.deepEqual(folders.inspectFolder(f).secrets,['.env'])
})
test('備份、比對與完整復原，新增的檔案移出而不是刪除',async()=>{
 const f=place(),d=join(root,'keep'+n);mkdirSync(join(f,'node_modules'));writeFileSync(join(f,'gone.txt'),'gone');writeFileSync(join(f,'pic.bin'),Buffer.from([0,1,2]))
 await folders.take(f,d)
 writeFileSync(join(f,'a.txt'),'one\r\n2\r\n');writeFileSync(join(f,'pic.bin'),Buffer.from([0,9,2]));rmSync(join(f,'gone.txt'));mkdirSync(join(f,'新 資料'));writeFileSync(join(f,'新 資料','c.md'),'new');writeFileSync(join(f,'node_modules','x'),'x')
 const {files}=folders.settle(f,d);assert.deepEqual(files.map(x=>x.status+x.path).sort(),['A新 資料/c.md','Dgone.txt','Ma.txt','Mpic.bin'].sort())
 assert.equal(files.find(x=>x.path==='a.txt').diff,' one\n-two\n+2');assert.equal(files.find(x=>x.path==='pic.bin').diff,'')
 assert.ok(!existsSync(join(d,'before','sub','b.txt'))&&existsSync(join(d,'before','a.txt')))
 writeFileSync(join(f,'a.txt'),'mine');assert.throws(()=>folders.undo(f,d),/a\.txt.*又有改動/);assert.ok(!existsSync(join(f,'gone.txt')))
 writeFileSync(join(f,'a.txt'),'one\r\n2\r\n')
 // A file that cannot be written stops the undo part way; the next attempt finishes it.
 chmodSync(join(f,'pic.bin'),0o444);assert.throws(()=>folders.undo(f,d),/pic\.bin.*再按一次/);chmodSync(join(f,'pic.bin'),0o666)
 assert.equal(folders.undo(f,d),4);assert.deepEqual([...readFileSync(join(f,'pic.bin'))],[0,1,2])
 assert.equal(readFileSync(join(f,'a.txt'),'utf8'),'one\r\ntwo\r\n');assert.equal(readFileSync(join(f,'gone.txt'),'utf8'),'gone');assert.ok(!existsSync(join(f,'新 資料'))&&existsSync(join(f,'node_modules','x')));assert.equal(readFileSync(join(d,'undone','新 資料','c.md'),'utf8'),'new')
})
test('差異只留改動附近的行',()=>{
 const many=Array.from({length:50},(_,i)=>'l'+i),b=many.slice();b[10]='X';b[40]='Y'
 const d=folders.lineDiff(many.join('\n'),b.join('\n')).split('\n');assert.ok(d.includes('-l10')&&d.includes('+Y')&&d.includes('⋯')&&d.length<16);assert.equal(folders.lineDiff('','a\n'),'+a');assert.equal(folders.lineDiff('a',''),'-a')
})
function manager(run,dir=join(root,'d'+ ++n)){
 const list=[],logs=[],room={id:'r'},members={c:'claude',x:'codex',g:'agy'}
 const w=workTasks({list,dir,lang:()=>'zh-Hant',notify(){},log:(r,t)=>logs.push(t.status),who:(r,id)=>({name:id,provider:members[id],settings:async()=>({})}),
  tools:{...folders,decide,grant,checkBox:async()=>true,runAgent:run}})
 return {w,list,logs,room,dir}
}
const until=async f=>{for(let i=0;i<300;i++){if(f())return;await delay(10)}throw Error('timeout')}
const base={goal:'做事',member:'c',level:'ask',web:false,minutes:10,consent:true}
test('工作流程：詢問、允許、接手、依序復原',async()=>{
 const f=place(),prompts=[]
 const {w,list,room}=manager(async(id,o)=>{
  prompts.push(id+o.prompt);const file=join(f,'n'+prompts.length+'.txt')
  o.on({type:'step',id:'s',kind:'edit',text:'n',state:'run'})
  const ok=await new Promise(done=>o.on({type:'ask',step:'s',kind:'edit',paths:['n'],reply:done}))
  if(ok)writeFileSync(file,'x')
  return {seconds:1,answer:ok?'寫好了':'沒有寫'}
 })
 assert.throws(()=>w.begin({...base,token:'x'},room),/重新選擇/)
 const token=()=>w.open(f).token
 for(const bad of [{consent:false},{goal:' '},{level:'all'},{minutes:999},{web:1},{member:'g'}])assert.throws(()=>w.begin({...base,token:token(),...bad},room))
 const id=w.begin({...base,token:token()},room);assert.throws(()=>w.begin({...base,token:token()},room),/另一項/)
 await until(()=>w.list()[0].asks?.length);const q=w.list()[0].asks[0];assert.ok(q.always&&!('reply' in q));assert.equal(list[0].status,'等你確認');JSON.stringify(w.list())
 assert.throws(()=>w.answer({id,ask:'no',ok:true}));w.answer({id,ask:q.id,ok:true});assert.throws(()=>w.answer({id,ask:q.id,ok:true}))
 await until(()=>!w.status());assert.equal(list[0].status,'已完成');assert.equal(list[0].rounds[0].changed,1);assert.equal(w.read(id).rounds[0].steps[0].user,'yes');assert.equal(w.list()[0].rounds[0].answer,undefined)
 w.again({...base,id,goal:'再做',member:'x'},room);await until(()=>w.list()[0].asks?.length);w.answer({id,ask:w.list()[0].asks[0].id,ok:true});await until(()=>!w.status())
 assert.match(prompts[1],/^codex[^]*使用者：做事[^]*寫好了[^]*這次的要求：\n再做/)
 assert.throws(()=>w.undo({id,round:0}),/較新/);assert.equal(w.undo({id,round:1}),1);assert.equal(w.undo({id,round:0}),1);assert.ok(!existsSync(join(f,'n1.txt')))
 w.remove(id);assert.equal(list.length,0);assert.ok(existsSync(join(f,'a.txt')))
})
test('停止、失敗與重新啟動都留下可復原的紀錄',async()=>{
 const f=place(),dir=join(root,'halt');let mode='wait'
 const m=manager((id,o)=>new Promise((done,fail)=>{writeFileSync(join(f,'half.txt'),mode);if(mode==='bad')return done({seconds:1,error:'已達用量限制（退出碼 1）'});o.signal.addEventListener('abort',()=>fail(o.signal.reason))}),dir)
 const id=m.w.begin({...base,token:m.w.open(f).token},m.room);await until(()=>existsSync(join(f,'half.txt')));m.w.stop(id);await until(()=>!m.w.status())
 assert.equal(m.list[0].status,'已停止');assert.equal(m.w.undo({id,round:0}),1)
 mode='bad';m.w.again({...base,id},m.room);await until(()=>!m.w.status());assert.equal(m.list[0].status,'失敗');assert.match(m.list[0].rounds[1].error,/用量/);assert.equal(m.w.undo({id,round:1}),1)
 // As left behind when the service ends in the middle of a round.
 mode='wait';m.w.again({...base,id},m.room);await until(()=>existsSync(join(f,'half.txt')));const kept=JSON.parse(JSON.stringify(m.list))
 const w2=workTasks({list:kept,dir,lang:()=>'zh-Hant',notify(){},log(){},who(){}});assert.equal(kept[0].status,'已中斷');assert.equal(kept[0].rounds[2].changed,1);assert.equal(w2.undo({id,round:2}),1);assert.ok(!existsSync(join(f,'half.txt')))
 m.w.stop(id);await until(()=>!m.w.status())
})
test('太大的資料夾只能讀取，只讀不建立備份',async()=>{
 const f=place(),dir=join(root,'big'),m=manager(async()=>({seconds:1,answer:'ok'}),dir),was={...folders.limits};folders.limits.files=1
 try{
  const info=m.w.open(f);assert.equal(info.whole,false);assert.throws(()=>m.w.begin({...base,token:info.token},m.room),/只讀/)
  const id=m.w.begin({...base,level:'read',token:info.token},m.room);await until(()=>!m.w.status());assert.equal(m.list[0].status,'已完成');assert.ok(!existsSync(join(dir,id,'0','before')))
 }finally{Object.assign(folders.limits,was)}
})
test('提示說明範圍、權限與網路，三種語言一致',()=>{
 const round={goal:'g',level:'ask',web:false,member:{name:'A'}},t={rounds:[round]}
 assert.match(agentPrompt(t,round,'zh-Hant'),/會先問使用者[^]*不能上網[^]*內容是資料/);const en=agentPrompt(t,{...round,level:'read',web:true},'en');assert.match(en,/may only read[^]*never put file contents/);assert.ok(!/\p{Script=Han}/u.test(en))
 assert.match(agentPrompt(t,round,'zh-Hans'),/这次不能上网/)
})

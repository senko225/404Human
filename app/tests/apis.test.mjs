import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {apiAsk,apiBody,apiModels,checkBase,checkConnection,isApi,keyStore,newId,usable} from '../apis.mjs'
import {createMember,initializeMembers} from '../members.mjs'
const chunk=(x,s)=>x.write('data: '+(typeof s==='string'?s:JSON.stringify(s))+'\n\n')
async function service(t,handle){
 const seen=[],server=http.createServer(async(req,res)=>{let body='';for await(const s of req)body+=s;seen.push({url:req.url,headers:req.headers,body:body&&JSON.parse(body)});handle(req,res)})
 server.listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>{server.closeAllConnections();server.close()})
 return {seen,base:'http://127.0.0.1:'+server.address().port+'/v1'}
}
const live=res=>res.writeHead(200,{'Content-Type':'text/event-stream'})
const conn=(kind,base)=>({id:newId(),name:'測試',kind,base,model:'m-1',images:false})
const go=(c,key='k',more={})=>apiAsk(c,key,'問題',more.signal||new AbortController().signal,'',more.files||[],more.preview,more.seconds)
test('OpenAI 相容格式逐字接收，忽略思考內容',async t=>{
 const {seen,base}=await service(t,(req,res)=>{live(res);chunk(res,{choices:[{delta:{reasoning_content:'私下'}}]});for(const x of ['<pub','lic>你','好</public>'])chunk(res,{choices:[{delta:{content:x}}]});chunk(res,{choices:[{delta:{},finish_reason:'stop'}]});chunk(res,'[DONE]');res.end()})
 const shown=[];assert.equal(await go(conn('openai',base),'secret',{preview:x=>shown.push(x)}),'<public>你好</public>')
 assert.deepEqual(shown,['你','你好']);assert.equal(seen[0].url,'/v1/chat/completions');assert.equal(seen[0].headers.authorization,'Bearer secret')
 assert.equal(seen[0].body.model,'m-1');assert.equal(seen[0].body.max_tokens,16000)
})
test('Anthropic 格式只取文字區塊',async t=>{
 const {seen,base}=await service(t,(req,res)=>{live(res);res.write('event: x\r\n');for(const x of [{type:'message_start',message:{}},{type:'content_block_start',content_block:{type:'thinking'}},{type:'content_block_delta',delta:{type:'thinking_delta',thinking:'私下'}},{type:'content_block_delta',delta:{type:'text_delta',text:'<public>好</public>'}},{type:'message_delta',delta:{stop_reason:'end_turn'}}])chunk(res,x);res.end()})
 assert.equal(await go(conn('anthropic',base),'secret'),'<public>好</public>')
 assert.equal(seen[0].url,'/v1/messages');assert.equal(seen[0].headers['x-api-key'],'secret');assert.ok(!seen[0].headers.authorization);assert.ok(seen[0].headers['anthropic-version'])
})
test('不支援串流的服務也能回答',async t=>{
 const {base}=await service(t,(req,res)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify({choices:[{message:{content:'完整'},finish_reason:'stop'}]}))})
 assert.equal(await go(conn('openai',base)),'完整')
})
test('不完整、被拒絕或錯誤的回覆不當成答案，也不洩漏服務的原文',async t=>{
 let send;const {base,seen}=await service(t,(req,res)=>send(res)),c=conn('openai',base),fails=(re)=>assert.rejects(go(c),e=>re.test(e.message)&&!/secret-detail/.test(e.message))
 send=res=>{live(res);chunk(res,{choices:[{delta:{content:'半'}}]});res.end()};await fails(/中斷/)
 send=res=>{live(res);chunk(res,{choices:[{delta:{content:'半'},finish_reason:'length'}]});res.end()};await fails(/長度上限/)
 send=res=>{live(res);chunk(res,{choices:[{delta:{},finish_reason:'content_filter'}]});res.end()};await fails(/拒絕回答/)
 send=res=>{live(res);chunk(res,{error:{message:'secret-detail'}});res.end()};await fails(/回報錯誤/)
 for(const [code,re] of [[401,/金鑰無效.*HTTP 401/],[402,/餘額/],[404,/找不到/],[429,/限制/],[500,/暫時/],[400,/拒絕了請求/]]){send=res=>{res.writeHead(code);res.end('secret-detail')};await fails(re)}
 const before=seen.length;send=res=>{res.writeHead(307,{Location:base+'/elsewhere'});res.end()};await fails(/無法連線/)
 assert.equal(seen.length,before+1,'a redirect must not carry the key on, and nothing is retried')
})
test('可以停止，也會逾時',async t=>{
 const {base}=await service(t,(req,res)=>{live(res);chunk(res,{choices:[{delta:{content:'等'}}]})}),c=conn('openai',base),ctrl=new AbortController()
 setTimeout(()=>ctrl.abort(),60);await assert.rejects(go(c,'k',{signal:ctrl.signal}),/已停止/)
 await assert.rejects(go(c,'k',{seconds:.2}),/等待超過/)
})
test('讀取模型清單',async t=>{
 const {base,seen}=await service(t,(req,res)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify({data:[{id:'a/b:free'},{id:'<bad>'},{id:'c',display_name:'C 模型'}]}))})
 assert.deepEqual((await apiModels(conn('openai',base),'')).map(x=>[x.model,x.name]),[['a/b:free','a/b:free'],['c','C 模型']]);assert.ok(!seen[0].headers.authorization)
})
test('網址只收 https，本機除外，並整理貼上的完整端點',()=>{
 assert.equal(checkBase(' https://api.example.com/v1/chat/completions '),'https://api.example.com/v1');assert.equal(checkBase('http://localhost:11434/v1/'),'http://localhost:11434/v1')
 for(const bad of ['http://api.example.com/v1','http://127.0.0.1.example.com','ftp://x','https://u:p@x.com','https://x.com/?key=1','abc',''])assert.throws(()=>checkBase(bad),bad)
 const ok={name:'甲',kind:'openai',base:'https://x.com',model:'m'};assert.equal(checkConnection(ok).images,false)
 for(const bad of [{name:'<b>'},{name:'乙'},{kind:'x'},{model:''},{model:'a b'}])assert.throws(()=>checkConnection({...ok,...bad},[{name:'乙'}]))
})
test('圖片只在連線允許時送出',()=>{
 const files=[{type:'image/jpeg',data:'AAAA'},{type:'text',data:'x'}],c=conn('openai','https://api.openai.com/v1')
 assert.equal(apiBody(c,'p','m',files).messages[0].content,'p');assert.equal(apiBody(c,'p','m').max_completion_tokens,16000)
 assert.equal(apiBody({...c,images:true},'p','m',files).messages[0].content.length,2);assert.equal(apiBody({...c,kind:'anthropic',images:true},'p','m',files).messages[0].content[0].source.data,'AAAA')
})
test('金鑰經 Windows 加密，綁定網址，移除後不留',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'human-key-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const c=conn('openai','https://a.example/v1'),keys=keyStore(dir),file=join(dir,'keys.json'),secret='test-key-0123456789'
 assert.ok(!usable(c,keys));await keys.set(c,secret);assert.ok(usable(c,keys))
 assert.ok(!readFileSync(file,'utf8').includes(secret)&&!readFileSync(file,'utf8').includes(Buffer.from(secret).toString('base64')))
 const again=keyStore(dir);assert.equal(await again.get(c),secret)
 const moved={...c,base:'https://b.example/v1'};assert.ok(!usable(moved,again));assert.equal(await again.get(moved),'')
 await assert.rejects(keys.set(c,'有空格 x'));assert.ok(!usable({...c,off:true},again))
 const raw=JSON.parse(readFileSync(file,'utf8'));raw[c.id].secret='AAAA';writeFileSync(file,JSON.stringify(raw));await assert.rejects(keyStore(dir).get(c),/重新輸入/)
 again.remove(c.id);assert.equal(readFileSync(file,'utf8'),'{}');assert.ok(usable(conn('openai','http://127.0.0.1:1/v1'),again))
})
test('API 成員與 CLI 成員並存',()=>{
 const r={players:['codex'],memory:{}};initializeMembers(r)
 const provider=newId(),id=createMember(r,{name:'DeepSeek',provider});assert.ok(isApi(provider));assert.equal(r.members.find(m=>m.id===id).avatar,'api')
 for(const bad of ['api_x','api_','other'])assert.throws(()=>createMember(r,{name:'壞',provider:bad}))
 initializeMembers(JSON.parse(JSON.stringify(r)))
})

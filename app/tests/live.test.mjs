import test from 'node:test'
import assert from 'node:assert/strict'
import {codexChat,mcpOff} from '../codex.mjs'
import {publicText,publicStream,safePart} from '../stream.mjs'
function talk(options={}){
 const sent=[],seen=[],ended=[]
 const handle=codexChat({prompt:'問',cwd:'c',...options},x=>sent.push(x),publicText(t=>seen.push(t)),x=>ended.push(x))
 return {sent,seen,ended,say:x=>handle(JSON.stringify(x))}
}
const item=(method,fields)=>({method,params:{threadId:'t',item:fields}}),delta=d=>({method:'item/agentMessage/delta',params:{threadId:'t',delta:d}})
function ready(t,tools={}){
 t.say({id:1,result:{}});t.say({id:2,result:{data:[{model:'a'},{model:'m',isDefault:true,defaultReasoningEffort:'low'}]}})
 t.say({id:3,result:{model:t.sent.at(-1).params.model,thread:{id:'t'}}});t.say({id:4,result:{data:[{name:'x',tools}]}})
}
test('Codex 逐字顯示，過程說明不外洩，結果取最後一則',()=>{
 const t=talk({images:['p.jpg']});ready(t)
 assert.equal(t.sent.at(-1).method,'turn/start');assert.equal(t.sent.at(-1).params.effort,'low');assert.deepEqual(t.sent.at(-1).params.input[1],{type:'localImage',path:'p.jpg'})
 assert.equal(t.sent.find(x=>x.method==='thread/start').params.model,'m')
 t.say(item('item/started',{type:'agentMessage',phase:'commentary'}));t.say(delta('<public>秘密</public>'))
 t.say(item('item/completed',{type:'agentMessage',phase:'commentary',text:'<public>秘密</public>'}))
 t.say(item('item/started',{type:'agentMessage',phase:'final_answer'}));for(const d of ['<pub','lic>你','好','</public>'])t.say(delta(d))
 t.say(item('item/completed',{type:'agentMessage',phase:'final_answer',text:'<public>你好</public>'}));t.say({method:'turn/completed',params:{threadId:'t',turn:{status:'completed'}}})
 assert.deepEqual(t.seen,['你','你好']);assert.deepEqual(t.ended,[{answer:'<public>你好</public>'}])
})
test('無法確認外部工具已關閉時，不送出問題並改用原有接法',()=>{
 const t=talk();ready(t,{run:{}});assert.deepEqual(t.ended,[{retry:true}]);assert.ok(!t.sent.some(x=>x.method==='turn/start'))
 const u=talk();u.say({id:1,error:{message:'x'}});assert.deepEqual(u.ended,[{retry:true}])
 assert.deepEqual(mcpOff('[{"name":"a","enabled":true},{"name":"b","enabled":false}]'),['-c','mcp_servers.a.enabled=false'])
 assert.throws(()=>mcpOff('[{"name":"a.b=1"}]'));assert.throws(()=>mcpOff('oops'))
})
test('送出問題後出現工具或錯誤即停止，不會重送',()=>{
 for(const bad of [item('item/started',{type:'commandExecution'}),item('item/started',{type:'mcpToolCall'}),item('item/started',{type:'webSearch'}),{id:9,method:'item/commandExecution/requestApproval',params:{}}]){
  const t=talk();ready(t);t.say(bad);assert.match(t.ended[0].error,/工具/);assert.ok(!t.ended[0].retry)
 }
 const w=talk({web:true});ready(w);w.say(item('item/started',{type:'webSearch'}));assert.deepEqual(w.ended,[])
 w.say({method:'turn/completed',params:{threadId:'t',turn:{status:'failed',error:{message:'usage limit'}}}});assert.match(w.ended[0].error,/usage limit/)
})
test('Antigravity 逐字顯示，換步驟時重新開始',()=>{
 const seen=[],push=publicStream('agy',t=>seen.push(t)),step=(n,d,type='agent_response')=>push(JSON.stringify({event:'step_update',step_update:{step_index:n,step_type:type,text_delta:d}})+'\n')
 step(1,'我先查一下這個問題的相關背景資料再回答你。');step(2,'<public>秘密','tool');step(3,'<public>甲');step(3,'乙</public>')
 assert.deepEqual(seen,['甲','甲乙'])
})
test('一般引號、括號與比較符號不會讓預覽停住，內部標記仍會',()=>{
 for(const ok of ['他說"好"，見 [文件](x) 與 {a}，1 < 2，<b>粗</b>，"budget": 3'])assert.equal(safePart(ok),ok)
 for(const cut of ['<','<mem','<memory>秘密','</pub','< / thinking>秘密','[{"category":"秘密','[{"','{"bo','{ "body" : "秘密','[{'])assert.equal(safePart('安全'+cut),'安全')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {publicAnswer,publicStream,publicText} from '../stream.mjs'

const line=obj=>JSON.stringify(obj)+'\r\n'
const event=(type,fields)=>line({type:'stream_event',event:{type,index:1,...fields}})
const start=event('content_block_start',{content_block:{type:'text',text:''}})
const delta=text=>event('content_block_delta',{delta:{type:'text_delta',text}})
const secret='<memory>[{"category":"專案","body":"秘密"}]</memory><effort>內部</effort>'
const envelope='<public>你好，世界。</public>'+secret
test('完整回覆只取第一個公開區塊，忽略尾端控制資料及偽造的第二段',()=>{
 assert.equal(publicAnswer(envelope+'<public>秘密</public>'),'你好，世界。')
 assert.equal(publicAnswer(' <PUBLIC> x < y </PUBLIC>'),'x < y')
 for(const bad of [null,'秘密',secret,secret+envelope,'<public>未完成','<public></public>','<public>'+secret+'</public>','<public><thinking>秘密</thinking></public>']){
  assert.throws(()=>publicAnswer(bad),e=>!e.message.includes('秘密'))
 }
})
test('Claude 每個字元與 JSON 行分段時仍只預覽公開文字',()=>{
 const seen=[]
 const push=publicStream('claude',text=>seen.push(text))
 const chunks=start+Array.from(envelope,delta).join('')
 for(const c of chunks)push(c)
 assert.equal(seen.at(-1),'你好，世界。')
 assert.ok(seen.length>1&&seen.every(text=>'你好，世界。'.startsWith(text)))
})
test('拒絕推理、工具、子任務、錯誤索引及畸形事件',()=>{
 const seen=[]
 const push=publicStream('claude',text=>seen.push(text))
 const bait='<public>秘密</public>'
 push('bad\nnull\n'+line({type:'system',text:bait})+delta(bait)+start)
 push(event('content_block_delta',{delta:{type:'thinking_delta',text:bait}}))
 push(event('content_block_delta',{index:2,delta:{type:'text_delta',text:bait}}))
 push(line({...JSON.parse(delta(bait)),parent_tool_use_id:'tool'}))
 push(delta('<public>安全')+delta('<mem')+delta('ory>秘密</memory></public>'))
 assert.deepEqual(seen,['安全'])
})
test('Codex 僅接受完成的助手訊息，禁止中間說明與工具結果',()=>{
 const seen=[]
 const push=publicStream('codex',text=>seen.push(text))
 const item=(type,phase,text)=>line({type:'item.completed',item:{type,phase,text}})
 push(item('agent_message','commentary','<public>秘密</public>')+item('reasoning',null,envelope))
 assert.deepEqual(seen,[])
 push(item('agent_message','final_answer',envelope))
 assert.deepEqual(seen,['你好，世界。'])
})
test('停止後不再更新，非結構化來源不預覽',()=>{
 const seen=[],ctrl=new AbortController()
 const push=publicStream('claude',text=>seen.push(text),ctrl.signal)
 push(start+delta('<public>一'))
 ctrl.abort()
 push(delta('二</public>'))
 publicStream('agy',text=>seen.push(text))(start+delta(envelope))
 assert.deepEqual(seen,['一'])
})

import {supportsPartials,claudeFlags} from '../stream.mjs'
test('Claude 只在確認支援增量時變更參數，圖片輸入不重複 verbose',()=>{
 const help='--include-partial-messages  --output-format <format>  text, json, stream-json\n --verbose'
 assert.ok(supportsPartials(help))
 assert.ok(!supportsPartials(help.replace('--include-partial-messages','--include-partial-messages-test')))
 assert.ok(!supportsPartials(''))
 assert.deepEqual(claudeFlags([],false),{flags:[],stream:false})
 assert.deepEqual(claudeFlags([],true),{flags:['--verbose','--include-partial-messages'],stream:true})
 const flags=['--input-format','stream-json','--verbose']
 assert.deepEqual(claudeFlags(flags,true),{flags:[...flags,'--include-partial-messages'],stream:true})
 assert.deepEqual(claudeFlags(flags,false),{flags,stream:true})
})

test('標記前的少量多餘文字會丟棄且不顯示，較長或多行的草稿不顯示，不明確的開頭仍拒絕',()=>{
 assert.equal(publicAnswer('的回覆<public>\n你好\n</public>'+secret),'你好')
 assert.equal(publicAnswer('內容。\n\n<public>你好</public>'),'你好')
 assert.equal(publicAnswer('好的：\n<public>你好</public>'),'你好')
 for(const bad of ['私'.repeat(21)+envelope,'{"a":1}'+envelope,'<memory>秘密</memory>'+envelope,'秘密<b>'+envelope,'的回覆<public>'+secret+'</public>'])assert.throws(()=>publicAnswer(bad),e=>!e.message.includes('秘密'))
 for(const [lead,shown] of [['的回覆',true],['內容。\n\n',true],['好的：\n',true],['私'.repeat(21),false],['秘密\n秘密\n',false],['秘密<memory>',false],['秘密 in <public> tags. ',false]]){
  const seen=[],push=publicStream('claude',text=>seen.push(text))
  for(const c of start+Array.from(lead+envelope,delta).join(''))push(c)
  assert.equal(seen.at(-1),shown?'你好，世界。':undefined)
  assert.ok(seen.every(text=>'你好，世界。'.startsWith(text)))
 }
})

test('草稿之後獨立成行的公開回覆可用，草稿不外洩',()=>{
 for(const draft of ['秘密\n秘密\n','秘密：in <public> tags. 秘密\n\nDraft:\n秘密\n\n','</thinking_mode>\n\n','秘密\n秘密 in <public> tags. 秘密\n秘密。OK.','<thinking>秘密</thinking>\n'])assert.equal(publicAnswer(draft+envelope),'你好，世界。')
 for(const bad of ['秘密 in <public> tags. 秘密</public>','秘密'.repeat(11)+'\n<public>秘密</public>\n秘密\n<public>你好</public>','秘密\n秘密\n<public>你好','秘密\n秘密\n<public>'+secret+'</public>'])assert.throws(()=>publicAnswer(bad),e=>!e.message.includes('秘密'))
})
test('單字標籤加冒號後的唯一公開回覆可用（真實案例），其餘仍隱藏，過程不預覽',()=>{
 assert.equal(publicAnswer('Model: <public>長期把筆記全交給 AI\n\n1. 理解變淺</public>'),'長期把筆記全交給 AI\n\n1. 理解變淺')
 for(const bad of ['use format: <public>例</public>','Format: <public>例</public> 接著寫','Format: <public>例</public>\n<public>正文</public>','Draft: <public>例','Model: x <public>例</public>','Model: <public><memory>x</memory></public>'])assert.throws(()=>publicAnswer(bad),undefined,bad)
 const seen=[],feed=publicText(x=>seen.push(x))
 for(const part of ['Model: ','<public>長期','把筆記'])feed.add(part)
 assert.deepEqual(seen,[])
})

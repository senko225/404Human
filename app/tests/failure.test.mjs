import test from 'node:test'
import assert from 'node:assert/strict'
import {failureText} from '../cli.mjs'
const j=x=>JSON.stringify(x)+'\n'
test('只有 CLI 回報的錯誤能決定失敗原因',()=>{
 const noise=j({type:'system',subtype:'init',model:'opus',note:'server not found'})+j({type:'stream_event',event:{delta:{text:'model not available, 429, login'}}})
 assert.equal(failureText('claude',noise),'')
 assert.match(failureText('claude',noise+j({type:'result',is_error:true,result:'API Error: 529 overloaded'})),/^API Error: 529 overloaded$/)
 assert.match(failureText('codex',j({type:'item.completed',item:{text:'model not found'}})+j({type:'turn.failed',error:{message:'usage limit'}})),/usage limit/)
 assert.ok(!failureText('codex',j({type:'item.completed',item:{text:'model not found'}})).includes('model'))
 assert.equal(failureText('claude','not json: please login\n'),'not json: please login')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {validateReply,replyContext} from '../reply.mjs'
const room={id:'a',history:[{who:'codex',time:1,text:'@Claude '+ '字'.repeat(800)}]}
const ref={room:'a',time:1,position:0}
test('引用只接受同房間的有效位置與時間',()=>{
 for(const bad of [null,{...ref,room:'b'},{...ref,time:0},{...ref,position:'0'},{...ref,position:5}])assert.throws(()=>validateReply(room,bad))
 assert.equal(validateReply(room),undefined)
})
test('引用取自原文並限制長度，不攜帶前端提供的文字或附件',()=>{
 const replyTo=validateReply(room,{...ref,text:'fake',attachments:['secret']})
 assert.deepEqual(replyTo,{position:0,time:1})
 const r={...room,history:[...room.history,{replyTo}]}
 const text=replyContext(r,1,{codex:'Codex'})
 assert.match(text,/@Claude/)
 assert.doesNotMatch(text,/secret|fake/)
 assert.ok(text.length<700)
 assert.equal(replyContext(r,0,{}),'')
 r.history[1].replyTo.time=5
 assert.equal(replyContext(r,1,{}),'')
})

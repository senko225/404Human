import test from 'node:test'
import assert from 'node:assert/strict'
import {dispatchMembers} from '../dispatch.mjs'
import {initialize,startRound,recover,priorResult} from '../rounds.mjs'

const defaults=()=>({players:['a','b','c','d','e','f'],chosen:['a','b'],managed:false,
 signal:new AbortController().signal,targets:value=>value,run:()=>[]})

test('兩項獨立工作同時啟動，先完成的回覆不能改變後續派工順序',async()=>{
 const starts=[],waiting=[],slots=new Map()
 let running=0,peak=0
 const pending=dispatchMembers({...defaults(),concurrency:2,chosen:['a','b','a','unknown'],
  onWaiting:list=>waiting.push(list),
  run:async id=>{
   starts.push(id)
   peak=Math.max(peak,++running)
   try{
    if(id==='a'||id==='b'){
     const slot=Promise.withResolvers()
     slots.set(id,slot)
     return await slot.promise
    }
    return []
   }finally{running--}
  }})
 assert.deepEqual(starts,['a','b'])
 slots.get('b').resolve(['d','c','e'])
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(starts,['a','b'])
 slots.get('a').resolve(['a','c','c','unknown'])
 const result=await pending
 assert.equal(peak,2)
 assert.deepEqual(result.order,['a','b','c','d','e'])
 assert.deepEqual(starts,result.order)
 assert.equal(result.follow,null)
 assert.ok(waiting.some(x=>x.join()==='e'))
 assert.deepEqual(waiting.at(-1),[])
})

test('保留主管兩次呼叫，滿額時跳過追問，超限或無效參數不啟動',async()=>{
 const inputs={...defaults(),managed:true,concurrency:2,chosen:['a','b','c','d'],run:()=>['a','b']}
 assert.equal((await dispatchMembers(inputs)).follow,null)
 assert.equal((await dispatchMembers({...inputs,chosen:['a','b']})).follow,'b')
 let calls=0
 for(const patch of [{chosen:['a','b','c','d','e']},{concurrency:0},{concurrency:7},{concurrency:1.5}]){
  await assert.rejects(dispatchMembers({...inputs,...patch,run:()=>{calls++}}))
 }
 assert.equal(calls,0)
})

test('循環點名只產生一次必要追問，還在等候的成員不另排追問',async()=>{
 const result=await dispatchMembers({...defaults(),run:id=>({a:['b','c'],b:['c'],c:['a','b']})[id]})
 assert.deepEqual(result,{order:['a','b','c'],follow:'a'})
})

test('整輪中止清空等待名單，延遲結果不再觸發派工',async()=>{
 const controller=new AbortController(),calls=[],waiting=[]
 const block=Promise.withResolvers()
 const pending=dispatchMembers({...defaults(),signal:controller.signal,concurrency:2,chosen:['a','b','c'],
  onWaiting:ids=>waiting.push(ids),run:id=>{calls.push(id);return block.promise}})
 controller.abort()
 block.resolve(['d'])
 await assert.rejects(pending,{name:'AbortError'})
 assert.deepEqual(calls,['a','b'])
 assert.deepEqual(waiting,[['c'],[]])
})

test('任務失敗時等待同批結束，不送出下一批',async()=>{
 const calls=[]
 await assert.rejects(dispatchMembers({...defaults(),chosen:['a','b','c'],concurrency:2,run:async id=>{
  if(id==='a')throw Error('測試失敗')
  await new Promise(resolve=>setImmediate(resolve))
  calls.push(id)
  return ['d']
 }}),/測試失敗/)
 assert.deepEqual(calls,['b'])
})

test('重啟後依已完成的點名重建佇列，跳過結果未知的工作',async()=>{
 const r={history:[{who:'user',text:'test'}],players:['a','b','c'],jobs:[],on:false}
 const m={boss:'codex'}
 initialize(r)
 const a=startRound(r,m,'live')
 r.jobs.push({id:'x',role:'a',kind:'a',reply:1,status:'已完成'},{id:'y',role:'b',kind:'b',status:'工作中'})
 r.history.push({who:'a',step:'x',mode:'live',text:'c'})
 initialize(r)
 const restored=recover(r,m,a.round.id,'skip')
 const calls=[]
 const result=await dispatchMembers({...defaults(),players:r.players,concurrency:2,signal:restored.ctrl.signal,run:id=>{
  const past=priorResult(restored,id,id)
  if(past!==null)return past?[past]:[]
  calls.push(id)
  return []
 }})
 assert.deepEqual(calls,['c'])
 assert.deepEqual(result.order,['a','b','c'])
})

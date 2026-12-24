import {roundLimit} from './members.mjs'

// Dispatch in ordered batches so replay and dynamic mentions do not depend on CLI latency.
// Replayed slots count against the original budget even if no new CLI process is needed.
export async function dispatchMembers({players,chosen,managed,reserve=managed?2:0,concurrency=1,maxMembers=null,allowFollow=true,signal,targets,run,prepare,onWaiting=()=>{}}){
 const budget=roundLimit-reserve
 const dynamicBudget=maxMembers?Math.min(budget,maxMembers):budget
 if(!Number.isInteger(concurrency)||concurrency<1||concurrency>roundLimit)throw Error('無效的併發數。')
 const allowed=new Set(players)
 const queue=[],seen=new Set(),completed=new Set()
 function enqueue(id){
  if(!allowed.has(id)||seen.has(id))return
  if(queue.length>=budget)throw Error('本輪成員超出呼叫上限。')
  queue.push(id)
  seen.add(id)
 }
 for(const id of chosen)enqueue(id)
 let follow=null,cursor=0
 try{
  while(cursor<queue.length){
   signal.throwIfAborted()
   const batch=queue.slice(cursor,cursor+concurrency)
   cursor+=batch.length
   onWaiting(queue.slice(cursor))
   const prepared=prepare?await prepare(batch):null
   const results=await Promise.allSettled(batch.map(async (id,index)=>{
    signal.throwIfAborted()
    return run(id,prepared?.[index])
   }))
   signal.throwIfAborted()
   const failure=results.find(result=>result.status==='rejected')
   if(failure)throw failure.reason
   for(const id of batch)completed.add(id)
   if(allowFollow!==false){
    for(const [index,{value}] of results.entries()){
     for(const target of targets(value)){
      if(target===batch[index]||!allowed.has(target))continue
      if(!seen.has(target)){if(queue.length<dynamicBudget)enqueue(target)}
      else if(completed.has(target)&&!follow)follow=target
     }
    }
   }
  }
  return {order:queue,follow:allowFollow!==false&&queue.length<dynamicBudget?follow:null}
 }finally{onWaiting([])}
}

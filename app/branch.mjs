import {validateReply} from './reply.mjs'

// A branch inherits public text only. Its room factory supplies fresh session IDs and empty jobs.
export function forkRoom(source,target,point){
 const ref=validateReply(source,point)
 if(!ref)throw Error('請先選擇分支起點。')
 target.branch={room:source.id,...ref}
 if(source.members)target.members=structuredClone(source.members)
 target.on=source.on
 target.players=[...source.players]
 target.history=source.history.slice(0,ref.position+1).map(({who,text,mode,time,via,replyTo},i)=>{
  const entry={who,text,mode,time,via}
  if(source.history[i].attachments?.length||source.history[i].needsFiles)entry.needsFiles=true
  if(replyTo&&Number.isSafeInteger(replyTo.position)&&replyTo.position>=0&&replyTo.position<i&&source.history[replyTo.position].time===replyTo.time){
   entry.replyTo={position:replyTo.position,time:replyTo.time}
  }
  return entry
 })
 return target
}

export function reviseRoom(source,target,point,rooms,files,again='重試'){
 forkRoom(source,target,point)
 const original=target.history.pop()
 if(original.who!=='user'||original.mode!=='live')throw Error('只能重新生成自己的正式訊息。')
 if(original.needsFiles&&!files.length)throw Error('原訊息有附件，請重新選取檔案。')
 if(source.models)target.models=structuredClone(source.models)
 let n=1
 do{target.name=source.name.slice(0,18)+' · '+again+' '+n++}while(rooms.some(x=>x.name===target.name))
 return original.replyTo
}

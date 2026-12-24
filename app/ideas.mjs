// Points worth keeping, from any conversation. Saved with the rest of the state, so backups include them.
import {randomUUID} from 'node:crypto'
const ensure=(ok,msg)=>{if(!ok)throw Error(msg)}
export function changeIdea(state,room,source,b){
 const list=state.ideas??=[]
 if(b.op==='add'){
  const m=room.history[b.position]
  ensure(Number.isSafeInteger(b.position)&&m&&m.time===b.time&&!['user','system'].includes(m.who),'找不到這則訊息，請重新整理。')
  const text=typeof b.text==='string'?b.text.trim():''
  ensure(text&&text.length<=1200,'請選擇 1 到 1200 字的內容。')
  ensure(!list.some(x=>x.room===room.id&&x.position===b.position&&x.text===text),'這個想法已經收藏過了。')
  ensure(list.length<500,'最多收藏 500 個想法，請先匯出並移除不需要的。')
  const by=m.who==='boss'?'整理':room.members.find(x=>x.id===m.who)?.name||'成員'
  const idea={id:randomUUID(),text,note:'',by,source,room:room.id,position:b.position,time:m.time,kept:Date.now()}
  list.push(idea)
  return idea.id
 }
 const idea=list.find(x=>x.id===b.id)
 ensure(idea,'找不到這個想法。')
 if(b.op==='note'){
  ensure(typeof b.note==='string'&&b.note.length<=600,'備註上限 600 字。')
  idea.note=b.note.trim()
 }else if(b.op==='remove')list.splice(list.indexOf(idea),1)
 else ensure(false,'未知操作')
 return idea.id
}

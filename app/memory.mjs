import {initializeMembers} from './members.mjs'
// Global manager identity. Channel switches and member notes stay local.
export function migrate(state){
 for(const project of [...state.projects,...(state.archivedProjects||[])])for(const room of project.rooms)initializeMembers(room)
 if(state.manager)return
 const first=state.projects[0].rooms[0]
 const boss=first.boss||'claude',model=first.model||''
 const notes=new Map()
 for(const p of state.projects)for(const r of p.rooms){
  const text=r.memory.boss?.trim()
  if(text&&!notes.has(text))notes.set(text,p.name+' / '+r.name)
  delete r.memory.boss
  delete r.model
  delete r.boss
 }
 state.manager={boss,model,note:[...notes].map(([text,label])=>notes.size===1?text:label+'\n'+text).join('\n\n')}
}

import {createSearch} from './search.mjs'
export function recall(state,current,topic){
 const index=createSearch()
 try{
  index.sync(state,[])
  const skip=new Set(current.history.map((m,i)=>m.mode==='live'&&m.who!=='system'?i:null).filter(i=>i!==null).slice(-30))
  return index.context(topic,'boss',current.id,skip).text
 }finally{index.close()}
}

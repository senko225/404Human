import {DatabaseSync} from 'node:sqlite'
export const BUDGET=6400
const clean=s=>s.normalize('NFKC').toLowerCase()
function tokens(s,query=false){
 const words=new Set()
 for(const part of clean(s).match(/\p{Script=Han}+|[a-z0-9]+/gu)||[]){
  if(!/^\p{Script=Han}/u.test(part)){words.add(part.slice(0,80));continue}
  const a=Array.from(part)
  for(let i=0;i<a.length;i++){
   if(!query||a.length===1)words.add(a[i])
   if(i)words.add(a[i-1]+a[i])
  }
 }
 return [...words]
}
function windowOf(text,terms,query){
 const normalized=clean(text)
 const exact=normalized.indexOf(clean(query))
 const hits=terms.map(t=>normalized.indexOf(t)).filter(i=>i>=0)
 const index=exact>=0?exact:hits.length?Math.min(...hits):0
 const start=Math.min(Math.max(0,index-110),Math.max(0,text.length-400))
 return {start,excerpt:text.slice(start,start+400)}
}
export function createSearch(){
 // Local, disposable index. Never write a second copy of chat text to disk.
 const db=new DatabaseSync(':memory:')
 db.exec('CREATE VIRTUAL TABLE docs USING fts5(terms)')
 const add=db.prepare('INSERT INTO docs(terms) VALUES (?)')
 const del=db.prepare('DELETE FROM docs WHERE rowid=?')
 const find=db.prepare('SELECT rowid,rank FROM docs WHERE docs MATCH ? ORDER BY rank')
 const rows=new Map(),notes=new Map(),cursor=new Map()
 function insert(doc){
  const {lastInsertRowid:id}=add.run(tokens(doc.text+' '+doc.source).join(' '))
  rows.set(id,doc)
  return id
 }
 function sync(state,items){
  const live=new Set(items.filter(n=>!n.archived).map(n=>n.id))
  for(const [id,row] of notes)if(!live.has(id)){
   del.run(row);rows.delete(row);notes.delete(id)
  }
  for(const n of items){
   if(n.archived)continue
   const old=notes.get(n.id)
   if(old&&rows.get(old).note.version===n.version)continue
   if(old){del.run(old);rows.delete(old)}
   notes.set(n.id,insert({note:n,text:n.body,source:n.source,time:n.updated}))
  }
  for(const p of state.projects)for(const room of p.rooms){
   const source=p.name+' / '+room.name
   for(let pos=cursor.get(room.id)||0;pos<room.history.length;pos++){
    const m=room.history[pos]
    if(m.mode==='live'&&m.who!=='system')insert({room:room.id,pos,source,text:m.text,time:m.time,who:m.who})
   }
   cursor.set(room.id,room.history.length)
  }
 }
 function ranked(query,role,current,skip=new Set(),interactive=false){
  const terms=tokens(query,true).slice(0,64)
  const matches=terms.length?find.all(terms.map(t=>'"'+t+'"').join(' OR ')):[]
  const scores=new Map(matches.map(row=>[row.rowid,-row.rank]))
  const candidates=[]
  for(const [id,x] of rows){
   const n=x.note
   if(n?role!=='boss'&&!n.readers.includes(role):role!=='boss'||(x.room===current&&skip.has(x.pos)))continue
   const fixed=n&&(n.locked||n.category==='核心')
   if(!scores.has(id)&&(interactive||!(fixed||n?.category==='偏好')))continue
   const phrase=query.trim()&&clean(x.text).includes(clean(query))?50:0
   const weight=(fixed&&!interactive?10000:0)+(scores.has(id)?100:0)+phrase+Math.min(scores.get(id)||0,40)+(x.room===current?2:0)
   candidates.push({x,weight})
  }
  return candidates.sort((a,b)=>b.weight-a.weight||b.x.time-a.x.time).map(({x})=>{
   if(x.note)return {id:x.note.id,version:x.note.version,source:x.source,category:x.note.category,excerpt:x.text,time:x.time}
   const {start,excerpt}=windowOf(x.text,terms,query)
   return {room:x.room,pos:x.pos,who:x.who,time:x.time,source:x.source,start,excerpt}
  })
 }
 function search(query){return ranked(query,'boss',null,new Set(),true).slice(0,40)}
 function context(query,role,current,skip,localHistory=false){
  const refs=[],lines=[],counts=new Map()
  let used=0,history=0
  for(const hit of ranked(query,role,current,skip)){
   if(localHistory&&!hit.id&&hit.room!==current)continue
   const {excerpt,...ref}=hit
   if(!hit.id&&(history>=8||(counts.get(hit.room)||0)>=3))continue
   const line=hit.id?'['+hit.category+'] '+excerpt:'['+hit.source+' · '+new Date(hit.time).toISOString()+' · '+hit.who+'] '+excerpt
   if(used+line.length+1>BUDGET)continue
   if(!hit.id){history++;counts.set(hit.room,(counts.get(hit.room)||0)+1)}
   lines.push(line);refs.push(ref);used+=line.length+1
  }
  return {refs,text:lines.join('\n')}
 }
 return {sync,context,search,close:()=>db.close()}
}
// Replies from position "from" on belong to the current round. None of them may be lost because it came first:
// when they do not fit, the longest are shortened to the same length. The middle goes, because
// a comparison asks for the point others may miss in the last line.
export function recent(room,labels,from=room.history.length,round=13000){
 const skip=new Set(),lines=[],used=i=>{const m=room.history[i];return m.mode==='live'&&m.who!=='system'},lineOf=i=>labels[room.history[i].who]+'：'+room.history[i].text
 const now=room.history.map((_,i)=>i).slice(from).filter(used).map(i=>({i,line:lineOf(i)}))
 let space=round,n=now.length
 for(const x of now.toSorted((a,b)=>a.line.length-b.line.length)){
  const share=Math.floor(space/n--)
  if(x.line.length<=share)skip.add(x.i)
  else{const tail=Math.floor(share*.4);x.line=x.line.slice(0,share-tail-5)+' […] '+x.line.slice(-tail)}
  space-=x.line.length
 }
 let left=9500-(round-space)
 for(let i=from-1;i>=0&&lines.length+now.length<30&&left>0;i--){
  if(!used(i))continue
  const line=lineOf(i)
  if(line.length<=left)skip.add(i)
  lines.unshift(line.slice(-left));left-=line.length+1
 }
 return {skip,text:[...lines,...now.map(x=>x.line)].join('\n')}
}


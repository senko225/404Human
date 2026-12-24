// When a reply is hidden, its raw text is the only clue to why. Keep the last few on this computer; never show or send them.
import {mkdirSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const keep=5,mine=/^\d{13}-\d+\.json$/
let serial=0
export function hiddenStore(data){
 const dir=join(data,'hidden')
 const list=()=>{try{return readdirSync(dir).filter(n=>mine.test(n)).sort()}catch{return []}}
 return {
  count:()=>list().length,
  // Diagnostics must never break a round.
  save(entry){
   try{
    mkdirSync(dir,{recursive:true})
    writeFileSync(join(dir,Date.now()+'-'+String(serial++).padStart(6,'0')+'.json'),JSON.stringify({time:new Date().toISOString(),...entry},null,1))
    for(const n of list().slice(0,-keep))rmSync(join(dir,n))
    return true
   }catch{return false}
  },
  clear(){for(const n of list())rmSync(join(dir,n))}
 }
}

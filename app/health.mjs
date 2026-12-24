// Is each CLI installed and signed in? Uses their own status commands: no model call, and no account detail is kept.
import {execFile} from 'node:child_process'
import {cleanEnv,ids,locate} from './cli.mjs'
const commands={codex:['login','status'],claude:['auth','status'],agy:['login','--status']}
export function readStatus(id,code,out){
 if(id==='claude'){try{return JSON.parse(out).loggedIn===true?'ready':'login'}catch{return /not logged|log ?in/i.test(out)?'login':'unknown'}}
 if(/not (logged|signed) in|please (log|sign) in|login required|unauthenticated/i.test(out))return 'login'
 if(id==='codex')return !code&&/logged in/i.test(out)?'ready':'unknown'
 // Documented: exits 0 only when signed in. An older version rejects the flag instead.
 return !code?'ready':/flag|usage|unknown/i.test(out)?'unknown':'login'
}
const check=id=>new Promise(resolve=>{
 const exe=locate(id)
 if(!exe)return resolve('missing')
 const p=execFile(exe,commands[id],{env:cleanEnv(),windowsHide:true,timeout:20000,encoding:'utf8',maxBuffer:1e6},(error,out,err)=>resolve(error?.killed?'unknown':readStatus(id,error?.code||0,out+'\n'+err)))
 p.stdin?.end()
})
let last=null
export function health(fresh=false){
 if(!last||fresh||Date.now()-last.at>60000)last={at:Date.now(),result:Promise.all(ids.map(async id=>[id,await check(id)])).then(Object.fromEntries)}
 return last.result
}

// API connections: members that answer through a provider's HTTP API instead of a CLI.
// The connection (name, address, model) lives in the database. The key never does: it is encrypted for this
// Windows account in keys.json, tied to its address, and never sent to the page.
import {execFile} from 'node:child_process'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {publicText} from './stream.mjs'
import {cleanEnv} from './cli.mjs'

const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const modelId=/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,89}$/
export const isApi=id=>typeof id==='string'&&/^api_[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)
const loopback=base=>['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname)

export function checkBase(value){
 let url
 try{url=new URL(String(value).trim())}catch{}
 check(url&&!url.username&&!url.password&&!url.search&&!url.hash&&String(value).length<=300,'API 網址無效。')
 check(url.protocol==='https:'||url.protocol==='http:'&&loopback(url.href),'API 網址必須使用 https，只有本機服務可用 http。')
 // People often paste the full endpoint.
 return url.href.replace(/\/+$/,'').replace(/\/(?:chat\/completions|messages|models)$/,'').replace(/\/+$/,'')
}
export function checkConnection({name,kind,base,model,images},others=[]){
 check(typeof name==='string'&&/^\p{L}[\p{L}\p{N} _-]{0,23}$/u.test(name.trim()),'連線名稱請以文字開頭，最多 24 個字元，只用文字、數字、空格、底線或連字號。')
 name=name.trim()
 check(!others.some(x=>x.name.toLowerCase()===name.toLowerCase()),'已有同名的 API 連線。')
 check(['openai','anthropic'].includes(kind),'無效的 API 格式。')
 check(typeof model==='string'&&modelId.test(model.trim()),'請選擇或輸入模型 ID。')
 return {name,kind,base:checkBase(base),model:model.trim(),images:images===true}
}

// Windows DPAPI, current user. The secret goes through standard input, never the command line.
const dpapi=(verb,input)=>new Promise((resolve,reject)=>{
 const script="$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;$b=[Convert]::FromBase64String([Console]::In.ReadToEnd());[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::"+verb+"($b,$null,'CurrentUser'))"
 const p=execFile(join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{env:cleanEnv(),windowsHide:true,timeout:20000,encoding:'utf8'},(error,out)=>error||!out.trim()?reject(Error('failed')):resolve(out.trim()))
 p.stdin.on('error',()=>{})
 p.stdin.end(input)
})
export const windowsCipher={
 protect:text=>dpapi('Protect',Buffer.from(text,'utf8').toString('base64')),
 unprotect:async text=>Buffer.from(await dpapi('Unprotect',text),'base64').toString('utf8')
}
export function keyStore(data,cipher=windowsCipher){
 const file=join(data,'keys.json'),open=new Map()
 let kept={}
 try{kept=JSON.parse(readFileSync(file,'utf8'))||{}}catch{}
 const persist=next=>{writeFileSync(file+'.new',JSON.stringify(next));renameSync(file+'.new',file);kept=next}
 // A key only fits the address it was entered for, so an edited or restored connection cannot carry it elsewhere.
 const has=c=>Object.hasOwn(kept,c.id)&&kept[c.id].base===c.base
 return {
  has,
  async set(c,key){
   check(typeof key==='string'&&/^[\x21-\x7e]{1,500}$/.test(key),'API 金鑰格式不正確，請重新貼上。')
   let secret
   try{secret=await cipher.protect(key)}catch{throw Error('無法用 Windows 加密 API 金鑰，未儲存。')}
   persist({...kept,[c.id]:{base:c.base,secret}});open.set(c.id,key)
  },
  async get(c){
   if(!has(c))return ''
   if(!open.has(c.id))try{open.set(c.id,await cipher.unprotect(kept[c.id].secret))}catch{throw Error('無法讀取 API 金鑰，請重新輸入。')}
   return open.get(c.id)
  },
  remove(id){open.delete(id);if(Object.hasOwn(kept,id)){const next={...kept};delete next[id];persist(next)}}
 }
}
// A local service may work without a key. "off" marks a connection that members still refer to after it was removed.
export const usable=(c,keys)=>!!c&&!c.off&&(keys.has(c)||loopback(c.base))
export const newId=()=>'api_'+randomUUID()

const headers=(kind,key)=>({
 'Content-Type':'application/json',
 ...(kind==='anthropic'?{'anthropic-version':'2023-06-01',...(key?{'x-api-key':key}:{})}:key?{Authorization:'Bearer '+key}:{})
})
function problem(status){
 const why=status===401||status===403?'API 金鑰無效或沒有權限':status===402?'API 帳戶餘額不足':status===404?'找不到 API 網址或模型':status===429?'已達 API 用量或頻率限制':status===413?'內容超過 API 上限':status>=500?'API 服務暫時無法使用':'API 拒絕了請求，請檢查金鑰、模型和網址'
 return Error(why+'（HTTP '+status+'）')
}
// Redirects are refused: following one could hand the key to another host.
async function reach(url,options,signal,seconds){
 const limit=AbortSignal.timeout(seconds*1000)
 const explain=e=>signal?.aborted?Error('已停止'):limit.aborted?Error('等待超過 '+seconds+' 秒'):e
 try{
  const res=await fetch(url,{...options,redirect:'error',signal:signal?AbortSignal.any([signal,limit]):limit})
  if(!res.ok){res.body?.cancel().catch(()=>{});throw Object.assign(problem(res.status),{known:true})}
  return {res,explain}
 }catch(e){throw e.known?e:explain(Error('無法連線到 API，請檢查網址和網路'))}
}
export async function apiModels(c,key){
 const {res,explain}=await reach(c.base+'/models'+(c.kind==='anthropic'?'?limit=1000':''),{headers:headers(c.kind,key)},undefined,20)
 let list
 try{list=(await res.json()).data}catch(e){throw explain(Error('API 沒有提供模型清單，請直接輸入模型 ID。'))}
 const rows=(Array.isArray(list)?list:[]).filter(m=>modelId.test(m?.id)).slice(0,600).map(m=>({model:m.id,name:typeof m.display_name==='string'&&m.display_name||m.id,levels:[]}))
 check(rows.length,'API 沒有提供模型清單，請直接輸入模型 ID。')
 return rows
}

export function apiBody(c,prompt,model,files=[]){
 const images=c.images?files.filter(f=>f.type==='image/jpeg'):[]
 // Room for models that think first. The visible answer is kept short by the prompt.
 const room=16000
 if(c.kind==='anthropic')return {model,max_tokens:room,stream:true,messages:[{role:'user',content:[...images.map(f=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:f.data}})),{type:'text',text:prompt}]}]}
 const official=new URL(c.base).hostname==='api.openai.com'
 return {model,[official?'max_completion_tokens':'max_tokens']:room,stream:true,messages:[{role:'user',content:images.length?[{type:'text',text:prompt},...images.map(f=>({type:'image_url',image_url:{url:'data:image/jpeg;base64,'+f.data}}))]:prompt}]}
}
// Collects the answer. Reasoning fields are ignored, so they are neither shown nor kept.
export function apiReader(kind,onText=()=>{}){
 let text='',end=''
 const add=s=>{if(typeof s==='string'&&s){text+=s;onText(s)}}
 return {
  read(ev){
   if(ev?.error||ev?.type==='error')throw Error('API 回報錯誤，回覆未完成')
   if(kind==='anthropic'){
    if(ev?.type==='message'){for(const b of ev.content||[])if(b.type==='text')add(b.text);end=ev.stop_reason||''}
    if(ev?.type==='content_block_start'&&ev.content_block?.type==='text')add(ev.content_block.text)
    if(ev?.type==='content_block_delta'&&ev.delta?.type==='text_delta')add(ev.delta.text)
    if(ev?.type==='message_delta')end=ev.delta?.stop_reason||end
    return
   }
   const choice=ev?.choices?.[0]
   add(choice?.delta?.content??choice?.message?.content)
   end=choice?.finish_reason||end
  },
  done(){end||='stop'},
  finish(){
   if(['refusal','content_filter'].includes(end))throw Error('模型拒絕回答這個問題')
   if(['max_tokens','length'].includes(end))throw Error('回覆超過長度上限，未完成')
   if(!end)throw Error('API 連線中斷，回覆未完成')
   if(!text.trim())throw Error('API 沒有回傳內容')
   return text.trim().slice(0,10000)
  }
 }
}
export async function apiAsk(c,key,prompt,signal,model,files,onPreview,seconds=180){
 signal.throwIfAborted()
 const {res,explain}=await reach(c.base+(c.kind==='anthropic'?'/messages':'/chat/completions'),{method:'POST',headers:headers(c.kind,key),body:JSON.stringify(apiBody(c,prompt,model||c.model,files))},signal,seconds)
 const preview=onPreview&&publicText(onPreview,signal),reader=apiReader(c.kind,s=>preview?.add(s))
 try{
  if(!/event-stream/i.test(res.headers.get('content-type')||'')){
   const body=await res.text()
   let whole
   try{whole=JSON.parse(body)}catch{throw Error('API 回傳了無法辨識的內容，請檢查網址')}
   reader.read(whole)
  }else{
   const decoder=new TextDecoder()
   let rest='',size=0
   const line=s=>{
    if(!s.startsWith('data:'))return
    const data=s.slice(5).trim()
    if(data==='[DONE]')return reader.done()
    let ev
    try{ev=JSON.parse(data)}catch{return}
    reader.read(ev)
   }
   for await(const chunk of res.body){
    size+=chunk.length
    check(size<=8000000,'回覆過長')
    rest+=decoder.decode(chunk,{stream:true})
    const lines=rest.split(/\r?\n/)
    rest=lines.pop()
    lines.forEach(line)
   }
   line(rest)
  }
 }catch(e){
  res.body?.cancel().catch(()=>{})
  // Our own messages are Chinese; anything else came from the network layer.
  throw explain(/[\u4e00-\u9fff]/.test(e.message)?e:Error('API 連線中斷，回覆未完成'))
 }
 return reader.finish()
}

import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {locate,cleanEnv} from './cli.mjs'
import {chinese} from './lang.mjs'
const exec=promisify(execFile)
const valid=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,89}$/.test(s)
const order=['none','minimal','low','medium','high','xhigh','max','ultra','persistent']
const levels=list=>order.filter(e=>Array.isArray(list)&&list.includes(e))
export function parseCatalog(id,raw){
 let rows=[]
 if(id==='codex'){
  rows=JSON.parse(raw).models.filter(m=>m.visibility==='list').map(m=>({
   model:m.slug,name:m.display_name||m.slug,levels:levels(m.supported_reasoning_levels?.map(x=>x.effort)),initial:m.default_reasoning_level
  }))
 }else if(id==='claude'){
  for(const line of raw.split(/\r?\n/)){
   let msg
   try{msg=JSON.parse(line)}catch{continue}
   if(msg.type!=='control_response'||msg.response?.request_id!=='models')continue
   rows=(msg.response.response?.models||[]).filter(m=>m.value!=='default').map(m=>({
    model:m.value,name:m.displayName||m.value,levels:levels(m.supportsEffort&&m.supportedEffortLevels)
   }))
  }
 }else if(id==='agy'){
  const groups=new Map()
  for(const line of raw.split(/\r?\n/)){
   const [model,name]=line.trim().split(/\t+/)
   if(!valid(model)||!name)continue
   const match=name.match(/^(.*) \(([a-z]+)\)$/i),level=match?.[2].toLowerCase()
   if(!order.includes(level)||!model.endsWith('-'+level)){rows.push({model,name,levels:[]});continue}
   const base=model.slice(0,-1-level.length)
   if(!groups.has(base))groups.set(base,{model:base,name:match[1],variants:{},initial:level})
   groups.get(base).variants[level]=model
  }
  for(const row of groups.values())rows.push({...row,levels:levels(Object.keys(row.variants))})
 }
 return rows.filter(x=>valid(x.model)).slice(0,150)
}
const cache=new Map(),pending=new Map()
export async function catalog(id,refresh=false){
 if(!['codex','agy','claude'].includes(id))throw Error('未知 CLI')
 if(pending.has(id))return pending.get(id)
 const last=cache.get(id)
 if(!refresh&&last?.until>Date.now())return last.rows
 const task=(async()=>{
  const exe=locate(id)
  if(!exe)throw Error()
  const args={codex:['debug','models'],agy:['models'],claude:['-p','--verbose','--input-format','stream-json','--output-format','stream-json','--tools','','--strict-mcp-config','--no-session-persistence','--disable-slash-commands','--no-chrome','--setting-sources','project','--permission-mode','dontAsk']}[id]
  const run=exec(exe,args,{env:cleanEnv(),windowsHide:true,timeout:25000,maxBuffer:12*1024*1024})
  run.child.stdin.on('error',()=>{})
  run.child.stdin.end(id==='claude'?'{"type":"control_request","request_id":"models","request":{"subtype":"initialize"}}\n':'')
  const rows=parseCatalog(id,(await run).stdout)
  if(!rows.length)throw Error()
  cache.set(id,{rows,until:Date.now()+600000})
  return rows
 })().catch(()=>{cache.delete(id);throw Error('無法取得模型清單，請檢查 CLI 登入、版本及網路。')}).finally(()=>pending.delete(id))
 pending.set(id,task)
 return task
}
export function profile(rows,{model,effort='',cap=''},boss=false){
 if(model!==''&&!valid(model))throw Error('請輸入有效模型 ID')
 if(typeof effort!=='string'||typeof cap!=='string')throw Error('無效的投入設定')
 if(!effort&&!cap)return {model}
 const row=rows.find(x=>x.model===model)
 if(!row?.levels.includes(effort)||cap&&(boss||!row.levels.includes(cap)||row.levels.indexOf(cap)<row.levels.indexOf(effort)))throw Error('模型或投入等級不相容，請重新整理清單。')
 const allowed=cap?row.levels.slice(0,row.levels.indexOf(cap)+1):[]
 return {model,effort,cap,allowed}
}
export async function resolveModel(id,p={},request){
 if(!p.effort)return {model:p.model||'',effort:''}
 return choose(await catalog(id),p,request)
}
export function choose(rows,p,request){
 const row=rows.find(x=>x.model===p.model)
 profile(rows,p)
 const effort=p.allowed.includes(request)&&row.levels.includes(request)&&row.levels.indexOf(request)<=row.levels.indexOf(p.cap)?request:p.effort
 return {model:row.variants?.[effort]||p.model,effort,adjusted:effort!==p.effort}
}
export function delegation(r,lang='zh-Hant'){
 const choices=Object.fromEntries(r.players.filter(x=>r.models?.[x]?.cap).map(x=>[x,r.models[x].allowed]))
 const lookup=Object.fromEntries((r.members||[]).filter(m=>choices[m.id]).map(m=>[m.id,m.name]))
 if(!Object.keys(choices).length)return ''
 if(lang==='en')return ' After </memory>, add <effort>{}</effort>. Choose an effort level for each member you assign, low for simple work and high for complex work, and leave it out when unsure. The JSON keys and allowed values are '+JSON.stringify(choices)+'. The keys belong to these members: '+JSON.stringify(lookup)+'. Never put this part in the public text.'
 return chinese(lang)` 在 </memory> 後再附 <effort>{}</effort>。按本輪難度為派工成員選擇投入程度，簡單用低、複雜用高，不確定就省略。JSON 鍵及可選值為 ${JSON.stringify(choices)}。鍵與成員名稱對照為 ${JSON.stringify(lookup)}。禁止在公開文字中放這段。`
}
export function splitPlan(raw,players=['codex','claude','agy']){
 const match=raw.match(/<effort>([^<>]{0,500})<\/effort>\s*$/i)
 if(!match||!/<\/memory>\s*$/i.test(raw.slice(0,match.index)))return {raw,choices:{}}
 let choices={}
 try{const obj=JSON.parse(match[1]);for(const k of players)if(order.includes(obj?.[k]))choices[k]=obj[k]}catch{}
 return {raw:raw.slice(0,match.index),choices}
}

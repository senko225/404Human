import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {firstLang,localeLang,hans} from '../lang.mjs'
import {buildPrompt} from '../prompt.mjs'
import {modePolicy,collabIds,lensTask,lensSummary,assignLenses,resolveCollab} from '../modes.mjs'
import {parseReply,instructions} from '../capture.mjs'
import {namesLead,createMember,initializeMembers,demoReply,mentions} from '../members.mjs'
import {takeQuotes} from '../quotes.mjs'
import dict from '../public/en.js'
const {english,englishPatterns}=dict,here=new URL('../',import.meta.url),read=n=>readFileSync(new URL(n,here),'utf8')
const cjk=/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u
function load(lang){
 const document={documentElement:{lang},querySelectorAll:()=>[],createTreeWalker:()=>({nextNode:()=>false})},window={}
 new Function('document','window','NodeFilter','hans','english','englishPatterns',read('public/i18n.js'))(document,window,{},hans,english,englishPatterns)
 return window
}
// Every string literal in a file, with escapes read. Enough for this code style: no nested quotes of the same kind.
const literals=code=>[...code.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m=>new Function('return '+m[0])())

test('每一段介面文字與伺服器訊息都有英文',()=>{
 const missing=new Set(),{T}=load('en')
 for(const f of ['app.js','apis.js','dev.js','work.js','points.js','markdown.js']){
  const code=read('public/'+f)
  const texts=[...[...code.matchAll(/\bT\(('(?:[^'\\\n]|\\.)*')\)/g)].map(m=>new Function('return '+m[1])()),...[...code.matchAll(/\bL`/g)].flatMap(m=>{
   // Walk the template and keep only its own text, not the code inside ${}.
   let i=m.index+2,depth=0,out='';for(;i<code.length;i++){if(!depth&&code[i]==='`')break;if(code.startsWith('${',i)){depth++;i++;continue}if(depth){if(code[i]==='{')depth++;if(code[i]==='}')depth--;if(!depth)out+='"';continue}out+=code[i]}return [out]
  })]
  for(const t of texts)for(const [x] of t.matchAll(/[^<>"]+/g))if(cjk.test(x)&&!Object.hasOwn(english,x.trim()))missing.add(f+': '+x.trim())
 }
 for(const [,x] of read('public/index.html').matchAll(/(?:>|title="|label="|placeholder="|content=")([^<>"]*\p{Script=Han}[^<>"]*)/gu))if(!['繁體中文','简体中文'].includes(x)&&!Object.hasOwn(english,x))missing.add('index: '+x)
 const {tr}=load('en')
 for(const f of readdirSync(here).filter(n=>n.endsWith('.mjs')&&!['modes.mjs','prompt.mjs','modes.en.mjs','lang.mjs','capture.mjs'].includes(n)))
  for(const [,x] of read(f).matchAll(/(?:Error|check|ensure|requireValid)\([^\n]*?'([^'\n]*\p{Script=Han}[^'\n]*)'\)/gu))if(tr(x)===x&&!/[：，。]$|^，/.test(x)&&!englishPatterns.some(([p])=>p.source.includes(x.trim())))missing.add(f+': '+x)
 // 版本號由發行步驟更新。
 assert.deepEqual([...missing].filter(x=>!/測試版$/.test(x)),[])
 for(const [k,v] of Object.entries(english))assert.ok(typeof v==='string'&&!/\p{Script=Han}/u.test(v),k)
})
test('只翻譯程式自己的文字，標籤與夾帶的內容不變',()=>{
 const en=load('en'),cn=load('zh-Hans'),tw=load('zh-Hant'),name='對照<b>專案</b>'
 assert.equal(en.T('<b title="取消">對照</b>'),'<b title="Cancel">Compare</b>')
 assert.equal(en.L`<i>${name}</i> 的工作`,'<i>'+name+'</i>’s task')
 assert.equal(cn.L`<i>${name}</i>檔案`,'<i>'+name+'</i>文件')
 assert.equal(tw.T('檔案'),'檔案')
 assert.equal(en.tr('主管 · Claude Code：請在官方 CLI 重新登入（退出碼 1）'),'Lead · Claude Code: Sign in again in the official CLI (exit code 1)')
 assert.equal(en.tr('等待超過 180 秒'),'No reply within 180 seconds');assert.equal(en.tr('沒有這句'),'沒有這句')
 assert.equal(cn.tr('請先在任務看板處理中斷的工作。'),'请先在任务看板处理中断的工作。')
})
test('首次使用依系統語言，已有資料維持繁體',()=>{
 assert.deepEqual(['zh-TW','zh-HK','zh-Hant-TW','zh-CN','zh','zh-Hans-SG','en-US','ja-JP',''].map(localeLang),['zh-Hant','zh-Hant','zh-Hant','zh-Hans','zh-Hans','zh-Hans','en','en','en'])
 assert.equal(firstLang(false,undefined,'en-US'),'zh-Hant');assert.equal(firstLang(true,undefined,'en-US'),'en');assert.equal(firstLang(true,'zh-Hans','en-US'),'zh-Hans')
})
const members=[{id:'codex',name:'Codex'},{id:'claude',name:'Claude Code'}]
const ask=(lang,over={})=>buildPrompt({lang,room:{name:'頻道',players:['codex','claude'],on:true,members,history:[{text:'q'}]},project:'專案',labels:{codex:'Codex',claude:'Claude Code',boss:lang==='en'?'Lead':'主管',user:'U'},role:'codex',kind:'codex',task:modePolicy('compare',false,lang).memberTask,web:false,policy:modePolicy('compare',false,lang),note:'備註資料',duty:'',memory:'記憶資料',messages:'U：資料夾',position:0,files:[],provider:'codex',topic:'檔案',...over})
test('三種語言的提示保留相同限制，不更動使用者內容',()=>{
 const en=ask('en').replace(/備註資料|記憶資料|U：資料夾|檔案|專案 \/ 頻道/g,'')
 assert.ok(!cjk.test(en),en);assert.match(en,/only in English.*230 words[^]*Do not use tools[^]*never reveal[^]*<public>/)
 const cn=ask('zh-Hans');assert.match(cn,/只用简体中文公开发言，限 350 字。禁止操作工具/)
 for(const kept of ['備註資料','記憶資料','U：資料夾','要求：檔案'])assert.ok(cn.includes(kept),kept)
 assert.match(ask('zh-Hant'),/只用繁體中文公開發言，限 350 字/);assert.equal(ask('zh-Hant'),ask(undefined))
 // Private notes never go along when the web is on, in any language.
 for(const l of ['zh-Hant','zh-Hans','en'])assert.ok(!ask(l,{web:true,memory:''}).includes('備註資料'))
 assert.match(ask('en',{kind:'boss',role:'boss'}),/You are the Lead for all projects[^]*<memory>\[\]<\/memory>/)
})
test('各模式與視角都有英文任務，流程設定不變',()=>{
 for(const id of collabIds.filter(x=>x!=='auto'))for(const probing of [false,true]){
  const zh=modePolicy(id,probing),en=modePolicy(id,probing,'en'),cn=modePolicy(id,probing,'zh-Hans')
  for(const k of ['maxMembers','allowFollow','independent','endLimit'])assert.equal(en[k],zh[k])
  for(const k of ['promptRule','bossPlanTask','memberTask','followTask','bossEndTask']){assert.equal(!en[k],!zh[k],id+k);assert.ok(!cjk.test(en[k]||''),id+k);assert.equal(cn[k],hans(zh[k]))}
 }
 const given=assignLenses(['a','b','c','d','e'])
 for(const x of Object.values(given)){assert.match(lensTask(x,'en'),/Your viewpoint/);assert.ok(!cjk.test(lensTask(x,'en')))}
 assert.ok(!cjk.test(lensSummary(given,{a:'A',b:'B',c:'C',d:'D',e:'E'},'en')))
 assert.match(lensSummary({a:'反對者'},{a:'設計'},'zh-Hans'),/設計 是“反对者”/)
})
test('英文與簡體的記憶分類存成同一名稱',()=>{
 const items=c=>parseReply('<public>x</public><memory>[{"category":"'+c+'","body":"The project uses SQLite."}]</memory>').items
 for(const [a,b] of [['Core','核心'],['Lesson','經驗'],['项目','專案'],['專案','專案']])assert.equal(items(a)[0].category,b)
 assert.deepEqual(items('Secret'),[]);assert.match(instructions('zh-Hans'),/项目/);assert.ok(!cjk.test(instructions('en')))
})
test('@Lead 可請主管出面，成員不能再取這個名稱，舊成員不受影響',()=>{
 const r={players:[],memory:{},models:{}};initializeMembers(r)
 assert.ok(namesLead(r,'@Lead plan this')&&namesLead(r,'@主管')&&!namesLead(r,'@Leader')&&!namesLead(r,'Lead'))
 assert.throws(()=>createMember(r,{provider:'codex',name:'Lead'}))
 r.members.push({...r.members[0],id:'member_00000000-0000-4000-8000-000000000000',name:'Lead'});initializeMembers(r)
 assert.ok(!namesLead(r,'@Lead'))
})
test('自動模式認得英文與簡體',()=>{
 const how=topic=>resolveCollab({collab:'auto',topic,players:['codex','claude']}).resolved
 assert.deepEqual(['Brainstorm names for my app','Compare SQLite and Postgres','What is a cache?','帮我发想几个标题','比较两种方案的优缺点','简短说明什么是缓存','Let us discuss how to split this work between us this week'].map(how),['creative','research','quick','creative','research','quick','free'])
})
test('英文原話同樣逐字核對',()=>{
 const said=[{name:'Codex',reply:1,text:'Publish weekly. Pick one draft every Friday and post it.'}]
 const got=takeQuotes('**Shared view**\n- Publish often\n> Codex: Pick one draft every Friday and post it\n> Codex: Pick two drafts every Friday\n> Codex: weekly',said)
 assert.deepEqual(got.quotes.map(q=>q.text),['Pick one draft every Friday and post it.']);assert.ok(!got.text.includes('>'))
 const box={exports:{}};new Function('module',read('public/points.js'))(box)
 const {quotesFor}=box.exports,answers=[{name:'Codex',text:'Publish weekly. Pick one draft every Friday and post it.'},{name:'Claude Code',text:'Write each night. Feedback keeps you going.'}]
 assert.equal(quotesFor('Codex: choose a draft each Friday and post',answers)[0].text,'Pick one draft every Friday and post it.')
 assert.deepEqual(quotesFor('Cooling a quantum computer',answers),[])
})
test('英文示範可點名所有成員',()=>{
 const r={players:['codex','claude'],members:[{id:'codex',provider:'codex',name:'Codex'},{id:'claude',provider:'claude',name:'Claude Code'}]}
 const plan=demoReply(r,'boss',{},'en');assert.ok(!cjk.test(plan));assert.deepEqual(mentions(r,plan),r.players)
})

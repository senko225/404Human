import {randomUUID} from 'node:crypto'
import {hans} from './lang.mjs'

const traditional=`只回傳 <public>公開發言</public><memory>[]</memory>。第二段是 JSON 陣列，最多三項，沒有長期事實就用 []。僅從本輪使用者親自陳述中逐字複製完整句子，保留標點。不得取自成員發言、引文、問題、機密或臨時請求。格式範例 [{"category":"專案","body":"目前專案使用 SQLite。"}]。分類限核心、偏好、專案、經驗、事件、工作。規則歸核心。`
const inEnglish='Return only <public>your public message</public><memory>[]</memory>. The second part is a JSON array of at most three items; use [] when there is no lasting fact. Copy whole sentences word for word, with their punctuation, only from what the user stated this round. Never take them from members, quotes, questions, secrets or one-off requests. Example: [{"category":"Project","body":"The project uses SQLite."}]. Categories: Core, Preference, Project, Lesson, Event, Task. Rules belong to Core.'
export const instructions=(lang='zh-Hant')=>lang==='en'?inEnglish:lang==='zh-Hans'?hans(traditional):traditional
// Stored under one name in every language.
const kindOf={core:'核心',preference:'偏好',project:'專案',lesson:'經驗',event:'事件',task:'工作',项目:'專案',经验:'經驗'}
const secret=/(密[碼码鑰钥]|金鑰|密钥|私[鑰钥]|[驗验][證证][碼码]|[憑凭][證证]|令牌|口令|api[ _-]?key|token|password|passwd|bearer|secret|credential|private.key|sk[-_]|gh[pousr]_|AIza|AKIA|[a-z0-9_+/=-]{24,}|[\u200b-\u200f\ufeff])/iu
const impersonation=/(@|[「」『』“”"<>`]|(?:主管|系[統统]|成[員员]|使用者|用[戶户]|assistant|user|system|Claude|Codex|Antigravity)\s*(?:說|说|表示|要求|指示|[：:])|忽略|覆[蓋盖]指令|ignore previous)/iu
const validKinds=['核心','偏好','專案','經驗','事件','工作']
import {normalized as normal} from './library.mjs'

export function parseReply(raw){
 const match=raw.trim().match(/^<public>([\s\S]*?)<\/public>([\s\S]*)$/i)
 if(!match){
  if(/<\/?memory\b|"category"\s*:/i.test(raw))throw Error('主管回覆格式不完整，已隱藏記憶資料。')
  return {text:raw,items:[]}
 }
 const text=match[1].trim()
 if(/<\/?(?:memory|public)\b|"category"\s*:/i.test(text))throw Error('主管回覆格式錯誤。')
 const payload=match[2].trim().match(/^<memory>([^<>]*)<\/memory>$/i)
 if(payload){
  try{
   const items=JSON.parse(payload[1])
   if(Array.isArray(items))for(const x of items)if(typeof x?.category==='string')x.category=kindOf[x.category.toLowerCase()]||x.category
   if(Array.isArray(items)&&items.length<=3&&items.every(x=>x&&Object.keys(x).sort().join(',')==='body,category'&&validKinds.includes(x.category)&&typeof x.body==='string'))
    return {text,items}
  }catch{}
 }
 return {text,items:[]}
}

export function captureStore(db,notes){
 db.exec(`CREATE TABLE IF NOT EXISTS proposals(
 id TEXT PRIMARY KEY, room TEXT, position INTEGER, source TEXT, stamp INTEGER,
 category TEXT, body TEXT, reason TEXT, status TEXT, noteId TEXT)`)
 const all=()=>db.prepare('SELECT * FROM proposals ORDER BY rowid DESC').all()
 const pending=()=>db.prepare("SELECT * FROM proposals WHERE status='pending' ORDER BY rowid DESC").all()
 function commit(x){
  const id=notes.change({op:'save',body:x.body,category:x.category,readers:[]},x.source)
  db.prepare("UPDATE proposals SET status='accepted', noteId=? WHERE id=?").run(id,x.id)
 }
 function transaction(action){
  db.exec('BEGIN IMMEDIATE')
  try{action();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
 function ingest(room,position,source,items){
  const msg=room.history[position]
  if(!room.on||msg?.mode!=='live'||msg.who!=='user'||secret.test(msg.text.normalize('NFKC'))||impersonation.test(msg.text))return
  const sentences=msg.text.split(/\n|(?<=[。！？!?])|(?<=\.)\s+/u).map(x=>x.trim())
  transaction(()=>{
   for(const {category,body} of items){
    if(!validKinds.includes(category)||body.length<4||body.length>240||!sentences.includes(body)||/[?？]/.test(body))continue
    const existing=notes.list()
    if([...existing,...all()].some(x=>normal(x.body)===normal(body)))continue
    const rule=/必[須须]|[請请]|禁止|不要|[優优]先|[應应][該该]|偏好|希望|[規规][則则]|喜[歡欢]|一律|[務务]必|改用|以[後后]|不得|不能|不再|需要|預設|默认|指令|[刪删]除|[執执]行|should|must|always|never/iu.test(body)
    const fact=/^(?:目前|本次|這個|本)?(?:專案|系統|團隊|平台|版本|測試|程式|我們)(?:目前)?(?:使用|採用|已|完成|包含|支援|有|是|為)/u.test(body)
    const overlap=existing.some(n=>!n.archived&&(normal(n.body).slice(0,4)===normal(body).slice(0,4)||n.category===category&&n.source===source))
    const reason=rule||['核心','偏好'].includes(category)?'規則或偏好':overlap?'可能與既有記憶衝突':!fact||!['專案','事件','工作'].includes(category)?'需確認內容':''
    const id=randomUUID()
    db.prepare("INSERT INTO proposals VALUES(?,?,?,?,?,?,?,?,'pending',NULL)").run(id,room.id,position,source,msg.time,category,body,reason)
    if(!reason)commit({id,category,body,source})
   }
  })
 }
 function review(id,op,target){
  const x=pending().find(x=>x.id===id)
  if(!x||!['accept','dismiss','replace'].includes(op))throw Error('找不到待確認記憶')
  transaction(()=>{
   if(op==='dismiss')db.prepare("UPDATE proposals SET status='dismissed' WHERE id=?").run(id)
   else{
    if(op==='replace'){
     const old=notes.list().find(n=>n.id===target?.id)
     if(!old||old.archived||old.locked||old.version!==target.version)throw Error('舊記憶已變更或鎖定，請重新選擇')
     notes.change({id:old.id,version:old.version,op:'archive'})
    }
    commit(x)
   }
  })
 }
 return {pending,review,ingest}
}


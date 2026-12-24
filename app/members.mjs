import {randomUUID} from 'node:crypto'
import {pick} from './lang.mjs'
import {isApi} from './apis.mjs'

const defaults=[
 ['codex','Codex','#80d8bf'],
 ['claude','Claude Code','#ff9e72'],
 ['agy','Antigravity','#93b8ff']
]
const providers=defaults.map(([id])=>id),avatars=[...providers,'api']
const reserved=new Set(['boss','user','system','everyone','主管','使用者','系統','claude','agy'])
const key=value=>value.normalize('NFKC').toLowerCase()
const customId=/^member_[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/

export function defaultMembers(){
 return defaults.map(([provider,name,color])=>({id:provider,provider,name,color,avatar:provider,duty:''}))
}
function validate(member,seen,names){
 const {id,provider,name,color,avatar,duty}=member
 if(seen.has(id)||!(providers.includes(provider)||isApi(provider))||!(customId.test(id)||providers.includes(id)&&id===provider))throw Error('無效或重複的成員識別碼。')
 if(typeof name!=='string'||!/^\p{L}[\p{L}\p{N} _-]{0,23}$/u.test(name)||name!==name.trim()||names.has(key(name)))throw Error('成員名稱無效或已使用。')
 if(typeof duty!=='string'||duty.length>800||!avatars.includes(avatar)||!/^#[0-9a-f]{6}$/i.test(color))throw Error('成員外觀或職責無效。')
 seen.add(id);names.add(key(name))
}
export function initializeMembers(room){
 room.members??=defaultMembers()
 const seen=new Set(),names=new Set(reserved)
 for(const member of room.members)validate(member,seen,names)
 if(!providers.every(id=>seen.has(id))||!room.players.every(id=>seen.has(id))||new Set(room.players).size!==room.players.length)throw Error('對話成員清單不完整。')
 return room.members
}
// Added after some people had members, so it is only checked when a name is chosen.
const notLead=name=>{if(key(name)==='lead')throw Error('成員名稱無效或已使用。')}
// "@主管" or "@Lead" asks for the organiser, unless a member has that name.
export const namesLead=(room,text)=>/@主管/.test(text)||/@lead(?![a-z0-9_-])/i.test(text)&&!room.members.some(m=>key(m.name).startsWith('lead'))
export function createMember(room,{name,provider,avatar=isApi(provider)?'api':provider,color='#80d8bf',duty=''}){
 notLead(name.trim())
 const member={id:'member_'+randomUUID(),name:name.trim(),provider,avatar,color,duty}
 const members=[...room.members,member]
 initializeMembers({...room,members})
 room.members=members
 return member.id
}
export function identity(room,manager,id){
 if(id==='boss')return {name:'主管',provider:manager.boss,duty:'',note:manager.note,pref:manager.profile||{model:manager.model}}
 const member=room.members.find(m=>m.id===id)
 if(!member)throw Error('找不到成員。')
 return {...member,note:room.memory[id]||'',pref:room.models?.[id]}
}
export function mentions(room,text){
 const aliases=room.members.flatMap(m=>[m.name,...(m.id==='claude'?['Claude']:m.id==='agy'?['agy']:[])].map(name=>[key(name),m.id]))
 aliases.sort((a,b)=>b[0].length-a[0].length)
 const found=new Set()
 for(const fragment of key(text).split('@').slice(1)){
  const hit=aliases.find(([name])=>fragment.startsWith(name)&&!/[a-z0-9_-]/.test(fragment[name.length]||''))
  if(hit)found.add(hit[1])
 }
 return room.members.filter(m=>found.has(m.id)).map(m=>m.id)
}

// Reserve the supervisor's planning and closing turns within the advertised six calls.
export const roundLimit=6
export function selectTeam(room,players,on){
 if(!Array.isArray(players)||!players.length)throw Error('至少選一位成員。')
 const ids=room.members.map(m=>m.id).filter(id=>players.includes(id))
 if(ids.length!==players.length)throw Error('成員不存在或重複，請重新選擇。')
 const max=roundLimit-(on?2:0)
 if(ids.length>max)throw Error('每輪最多 6 次呼叫，目前最多可啟用 '+max+' 位成員。')
 return ids
}
export function checkProvider(room,manager,edit){
 if(identity(room,manager,edit.role).provider!==edit.provider)throw Error('成員或主管 CLI 已變更，請重新開啟設定。')
}

export function saveMember(room,{id,revision,profile}){
 if(room.rounds?.at(-1)?.status==='等待恢復')throw Error('請先在任務看板處理中斷的工作。')
 if(revision!==(room.memberRevision??0))throw Error('成員清單已更新，請重新開啟團隊設定。')
 if(!profile||typeof profile.name!=='string'||typeof profile.color!=='string')throw Error('請填寫成員資料。')
 const {provider,avatar,color,duty}=profile
 const name=profile.name.trim()
 if(id===undefined){
  id=createMember(room,{name,provider,avatar,color,duty})
 }else{
  const index=room.members.findIndex(m=>m.id===id)
  if(index<0||!customId.test(id))throw Error('找不到可編輯的自訂成員。')
  if(room.members[index].provider!==provider)throw Error('若要使用其他 CLI，請另建成員以隔離原有權限與記憶。')
  if(name!==room.members[index].name)notLead(name)
  const members=room.members.slice()
  members[index]={...members[index],name,avatar,color,duty}
  initializeMembers({...room,members})
  room.members=members
 }
 room.memberRevision=revision+1
 return {member:room.members.find(m=>m.id===id),revision:room.memberRevision}
}

export function reviewRecipients(room,team,revision){
 if(!Array.isArray(team)||!team.every(id=>room.players.includes(id)))throw Error('請選擇已啟用的審查成員。')
 if(revision!==(room.memberRevision??0))throw Error('成員清單已更新，請重新確認送審對象。')
 const providers=team.map(id=>room.members.find(m=>m.id===id)?.provider)
 if(providers.includes(undefined)||new Set(providers).size!==team.length)throw Error('修改者與審查者必須使用不同的 CLI。')
 return providers
}

export function demoReply(room,kind,examples,lang='zh-Hant'){
 const t=(zh,en)=>pick(lang,zh,en)
 const team=room.players.map(id=>room.members.find(m=>m.id===id))
 if(team.length===3&&team.every(m=>m.id===m.provider))return examples[kind]
 const jobs=t('檢查渲染腳本、規劃畫質比對、評估動畫風險、確認快取策略、抽查關鍵影格、核對輸出時間','check the render script、plan the quality comparison、assess the animation risk、confirm the caching plan、spot-check key frames、compare output times').split('、')
 if(kind==='boss')return team.map((m,i)=>'@'+m.name+t(' 請',' please ')+jobs[i]+t('。','.')).join(' ')
 if(kind==='follow'||kind==='end')return examples[kind]
 const index=room.players.indexOf(kind)
 const lines=[t('建議將不變的材質移到迴圈外載入。','Load materials that never change outside the loop.'),t('我會固定相機、取樣數和隨機種子，比較輸出圖。','I will fix the camera, sample count and random seed, then compare the images.'),examples.claude,t('可先快取靜態材質，逐幀更新動畫材質。','Cache static materials first and update animated ones every frame.'),t('我會抽查首幀、中間幀和最後一幀。','I will check the first, middle and last frames.'),t('我會比較相同設定下每幀的輸出時間。','I will compare the time per frame under the same settings.')]
 return lines[index]+(index===1?' @'+team[0].name+t(' 請補充檢查方式。',' please add how to check this.'):'')
}

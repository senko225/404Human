import {quoteRule} from './quotes.mjs'
import {hans} from './lang.mjs'
import {policiesEn,probeEn,lensesEn} from './modes.en.mjs'
const premise='先用一句話寫明大家共用的前提，使用者沒說明的關鍵條件要標為假設，再'
const closing='成員之間還沒有回答的提問，由你依現有資訊補答或列為待確認。'
export const collabIds=['compare','free','quick','research','creative','auto']
export const collabLabels={compare:'對照',free:'自由討論',quick:'快速回答',research:'研究',creative:'創意',auto:'自動'}

const policies={
 // Everyone answers alone at the same time, then one call lays the answers side by side.
 compare:{
  id:'compare',label:collabLabels.compare,maxMembers:null,allowFollow:false,independent:true,endLimit:600,
  promptRule:'目前為「對照」模式：每位成員各自獨立作答，彼此看不到。',
  bossPlanTask:'',
  memberTask:'對照模式：直接回答使用者，給出你自己的判斷與理由，不要點名或猜測其他成員的看法。最後另起一行，用「容易忽略：」寫出一個多數人可能沒想到的重點。',
  followTask:'',
  bossEndTask:'對照整理：讀完每位成員對本輪要求的回答後，依序使用這五個粗體小標，每項以「- 」開頭寫成短句。**共同看法**。**主要分歧**：誰主張什麼、為什麼，以及各自在什麼條件下成立。**只有一人想到**：標明是誰提出，挑最有價值的。**大家可能都漏了**：由你補充 1 至 2 點，標明是推測。**可以接著想**：1 至 2 個值得使用者自己回答的問題。不要偏袒任何成員，包含與你同一家的模型；不要把不同意見抹平。沒有內容的小標寫「無」。勿派工。'+quoteRule
 },
 free:{
  id:'free',label:collabLabels.free,maxMembers:null,allowFollow:true,promptRule:'',
  bossPlanTask:'公開分工，以 @成員名 明確點名要參與的人和工作，尊重使用者指定對象。若只需要你回答，可直接回答並且不要點名。需要分工時，'+premise+'派工。',
  memberTask:'依據需求和公開分工，提出具體成果，回應前面的成員。必要時可 @其他成員 詢問一個問題。',
  followTask:'只補充回應其他成員對你的提問或意見，勿再點名。',
  bossEndTask:'整合本輪實際收到的回覆、分歧和下一步。區分提案和已驗證結果。'+closing+'勿再派工。'
 },
 quick:{
  id:'quick',label:collabLabels.quick,maxMembers:1,allowFollow:false,
  promptRule:'目前為「快速回答」模式：先在心中檢查前提、反例、風險與取捨，只寫出結論、理由和下一步，精簡回覆。',
  bossPlanTask:'快速回答模式：若你能直接精簡回答，請直接回答且不要點名；若需要成員協助，最多只點名 1 位最適合的成員。',
  memberTask:'快速回答模式：直接提供精簡、可執行的核心答案與關鍵步驟，不要冗長鋪陳，不要再點名其他成員。',
  followTask:'',
  bossEndTask:'快速回答模式：用 3 到 5 行精簡收斂最終結論與下一步，勿再派工。'
 },
 research:{
  id:'research',label:collabLabels.research,maxMembers:null,allowFollow:true,
  promptRule:'目前為「研究」模式：請強調依據、比較優缺點、假設條件與風險。',
  bossPlanTask:'研究模式：'+premise+'將問題拆分為互補的分析面向（如證據查證、方案比較、風險與反例），以 @成員名 明確分工；若僅需你整理也可直接回答。',
  memberTask:'研究模式：從你負責的面向提供具體論點、比較依據、前提條件與潛在風險，區分已知事實與推論。必要時可 @其他成員 追問一項關鍵疑點。',
  followTask:'研究模式補充：針對提問補齊證據、反例或限制條件，勿再點名。',
  bossEndTask:'研究模式總結：統整各面向共識、關鍵分歧、證據強弱與待驗證項目，保留成員提供的關鍵來源網址。'+closing+'勿再派工。'
 },
 creative:{
  id:'creative',label:collabLabels.creative,maxMembers:null,allowFollow:true,
  promptRule:'目前為「創意」模式：鼓勵發散思維與差異化方案，避免過早收斂為單一標準答案。',
  bossPlanTask:'創意模式：'+premise+'安排不同成員從截然不同的切入點發想（如穩健改良、大膽破格、使用者體驗等），以 @成員名 明確分工。',
  memberTask:'創意模式：提出至少 2 個有差異的具體構想或草擬方向，避免重複前面已提過的套路，說明各自亮點與適用情境。必要時可 @其他成員 激盪延伸。',
  followTask:'創意模式延伸：在既有點子上做跨界結合或變體延伸，勿再點名。',
  bossEndTask:'創意模式收斂：保留 2 到 3 個風格迥異的代表方案，說明各自優勢與建議試探順序，勿再派工。'
 }
}

// A question about one point of an earlier comparison. Still answered alone, with earlier rounds in view.
const probe={
 ...policies.compare,
 promptRule:'目前為「追問」：使用者針對上次對照中的一點繼續問。每位成員各自獨立作答，彼此看不到本輪內容。',
 memberTask:'追問：只回答使用者這次追問的那一點，不重談其他部分。先用一句話表明你現在的立場，再說明理由，並回應先前與你不同的意見中最有力的一個。最後另起一行，用「什麼會讓我改變看法：」寫出具體的條件或證據。先前若有錯就直接更正，不必為了一致而堅持，也不要為了附和而改口。不要點名其他成員。',
 bossEndTask:'追問整理：依序使用這四個粗體小標，每項以「- 」開頭寫成短句。**現在的立場**：每位成員一項，標明維持還是改變。**仍然不同的地方**：說明差異來自事實、前提還是偏好。**怎麼分出高下**：哪個條件、證據或小實驗可以判斷。**你可以怎麼決定**：什麼情況適合選哪一邊。不要偏袒任何成員，包含與你同一家的模型；不要把不同意見抹平。沒有內容的小標寫「無」。勿派工。'+quoteRule
}
const simplified=policy=>Object.fromEntries(Object.entries(policy).map(([k,v])=>[k,typeof v==='string'?hans(v):v]))
export function modePolicy(resolved='free',asked=false,lang='zh-Hant'){
 const probing=asked&&resolved==='compare',policy=probing?probe:policies[resolved]||policies.free
 return lang==='en'?{...policy,...(probing?probeEn:policiesEn[policy.id])}:lang==='zh-Hans'?simplified(policy):policy
}

// Different starting points, so models that think alike do not all miss the same thing.
const lenses=[
 ['反對者','假設這個方向是錯的，找出最可能失敗的原因和被忽略的代價，並說明要滿足什麼條件你才會同意'],
 ['新手','假設你第一次接觸這件事，指出哪裡看不懂、哪一步會卡住，以及哪些被當成理所當然的前提需要說清楚'],
 ['務實的人','只看現有的時間、金錢和能力，指出最小可行的做法、可以先不做的部分，以及最先會遇到的麻煩'],
 ['受影響的人','站在會被這件事影響、但沒有參與決定的人的立場，說明他們在意什麼、可能怎麼反應'],
 ['一年後的你','假設已經過了一年，回頭說明當初哪個決定影響最大，以及什麼事最後會後悔沒做']
]
// Rotate by round, so no model keeps the same viewpoint.
export function assignLenses(cast,turn=0){
 const used=lenses.slice(0,Math.max(3,cast.length))
 return Object.fromEntries(cast.map((id,i)=>[id,used[(i+turn)%used.length][0]]))
}
// The Chinese name is the stored one in every language.
export function lensTask(name,lang='zh-Hant'){
 const found=lenses.find(x=>x[0]===name)
 if(found&&lang==='en')return ' Your viewpoint this round is "'+lensesEn[name][0]+'": '+lensesEn[name][1]+'. Stay honest and do not invent facts to fit the role. If nothing looks wrong from this viewpoint, just say so.'
 if(lang==='zh-Hans')return hans(lensTask(name))
 return found?'本輪你的視角是「'+name+'」：'+found[1]+'。仍要誠實，不要為了角色編造事實；若從這個視角看不出問題，就直接說。':''
}
export function lensSummary(given,labels,lang='zh-Hant'){
 if(lang==='en')return ' Viewpoints assigned this round: '+Object.entries(given).map(([id,name])=>labels[id]+' is "'+lensesEn[name][0]+'"').join(', ')+'. In the summary, keep differences that only come from the viewpoint apart from real differences in judgement.'
 const z=text=>lang==='zh-Hans'?hans(text):text
 return z('本輪指定的視角：')+Object.entries(given).map(([id,name])=>labels[id]+z(' 是「'+name+'」')).join('、')+z('。整理時分清楚哪些不同只是視角造成，哪些是真正的判斷不同。')
}

// Members named by the user always answer. Otherwise the mode's own cap applies.
export function memberCap(policy,named=0){
 return policy.maxMembers?Math.max(policy.maxMembers,named):null
}

const creativeRE=/[創创]意|[發发]想|[腦脑]力激[盪荡]|[頭头][腦脑][風风]暴|[點点]子|[靈灵]感|命名|[標标][題题]|文案|口[號号]|故事|[劇剧]本|[風风]格|[設设][計计]方案|brainstorm|creative|tagline|naming/i
const researchRE=/研究|分析|比[較较]|[評评]估|[調调]研|利弊|[優优]缺[點点]|[權权]衡|[風风][險险]|架[構构]|方案[對对]比|原理|深入|查[證证]|文[獻献]|benchmark|research|compar|trade-?off|analy[sz]|evaluat|pros and cons|\brisks?\b/i
const quickRE=/快速|[簡简]短|一句[話话]|只要|直接告[訴诉]|是什[麼么]|怎[麼么]念|翻[譯译]|[換换]算|多少|quick|tldr|summary|\bbrief|what(?:'s| is| does)|how (?:many|much)|translate|convert/i
const collabHintRE=/[討讨][論论]|分工|[審审]查|[規规][劃划]|[協协]作|一起|discuss|\bplan\b|together|review/i

export function resolveCollab({collab,topic='',parallel,players=[],mentioned=[],hasAttachments=false}={}){
 const requested=collab===undefined||collab===null?'free':collab
 if(!collabIds.includes(requested))throw Error('無效的協作模式。')
 let resolved=requested,reason=''
 if(requested==='auto'){
  const text=String(topic).trim()
  // English says the same in about three times as many characters.
  const size=/\p{Script=Han}/u.test(text)?text.length:text.length/3
  if(creativeRE.test(text)){
   resolved='creative';reason='偵測到發想或創意需求'
  }else if(hasAttachments||size>=160||researchRE.test(text)){
   resolved='research'
   reason=hasAttachments?'包含附件需深入分析':size>=160?'需求較長適合多角度分析':'偵測到分析或比較需求'
  }else if(!hasAttachments&&mentioned.length<=1&&size<=60&&(quickRE.test(text)||(size<=28&&!collabHintRE.test(text)))){
   resolved='quick';reason='簡短明確問題，採精簡回覆'
  }else{
   resolved='free';reason='一般團隊協作需求'
  }
 }
 // One voice cannot be compared, so a single named member simply answers.
 if(resolved==='compare'&&(mentioned.length?mentioned.length<2:players.length<2)){resolved='free';reason='只有一位成員，直接回答'}
 let concurrency=1
 if(resolved==='compare')concurrency=3
 else if(resolved==='quick')concurrency=1
 else if(parallel===true)concurrency=2
 else if(parallel===false)concurrency=1
 else if(requested==='auto'&&(resolved==='research'||resolved==='creative')&&players.length>=2)concurrency=2
 return {requested,resolved,reason,concurrency,policy:modePolicy(resolved)}
}

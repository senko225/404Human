/* The program's text is written in Traditional Chinese. This turns it into the chosen language when it is shown.
   T and L only ever see text from this program, so what people and models write is never altered. */
{
const lang=document.documentElement.lang,cjk=/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u
const locale={'zh-Hant':'zh-TW','zh-Hans':'zh-CN',en:'en-GB'}[lang]||'zh-TW'
const phrase=s=>{
 const key=s.trim()
 if(key.endsWith(' 測試版'))return s.replace('測試版','beta')
 if(!Object.hasOwn(english,key))return s
 // "~" at either end of a translation closes the gap Chinese leaves around a name or number.
 const at=s.indexOf(key),to=english[key],text=to.replace(/^~|~$/g,'')
 return (to.startsWith('~')?'':s.slice(0,at))+text+(to.endsWith('~')?'':s.slice(at+key.length))
}
// Markup around a phrase stays as it is; each phrase between tags and quotes is looked up.
const T=lang==='zh-Hans'?hans:lang==='en'?s=>s.replace(/[^<>"]+/g,x=>cjk.test(x)?phrase(x):x):s=>s
// {s} in a translation becomes a plural s unless the number before it is 1.
const L=(parts,...values)=>{
 let out=''
 parts.forEach((part,i)=>{
  out+=T(part).replaceAll('{s}',Number(values[i-1])===1?'':'s')
  if(i<values.length)out+=values[i]
 })
 return out
}
// Text the server wrote: status words, errors and system lines. Unknown text is shown unchanged.
const patterns=lang==='en'?englishPatterns:[]
function tr(text){
 if(lang==='zh-Hant'||typeof text!=='string')return text
 if(lang==='zh-Hans')return hans(text)
 if(Object.hasOwn(english,text))return english[text]
 for(const [find,put] of patterns){const m=text.match(find);if(m)return put(...m.slice(1).map(x=>x===undefined?'':tr(x)))}
 return text
}
Object.assign(window,{T,L,tr,lang,locale})
if(lang!=='zh-Hant'){
 for(const node of document.querySelectorAll('[title],[placeholder],[aria-label]'))for(const n of ['title','placeholder','aria-label'])if(node.hasAttribute(n))node.setAttribute(n,T(node.getAttribute(n)))
 const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 while(walk.nextNode())if(!walk.currentNode.parentElement.closest('#lang'))walk.currentNode.data=T(walk.currentNode.data)
}
}

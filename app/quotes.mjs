// The organiser may put "> 成員：原話" lines under a point. They never reach the page as written:
// each is looked up in that member's own answer, and only the text found there is kept.
// "- >50% 的人…" is a point, not a quote.
const quoteLine=/^\s*(?:[-*・•]\s*)?[>＞](?!\s*[\d=])/
// Same list rule as public/markdown.js, so item numbers match the bullets on the page.
const listLine=/^([-*+] |[・•] ?|\d+\. )/
export const quoteRule='在每一項的下一行附上依據的原話，每位相關成員一行，格式為「> 成員名：原話」。原話要從該成員本輪的回答逐字複製一段連續的文字，10 至 50 字，不可改寫、刪減或拼接。推測、提問、建議和「無」不用附。原話行不計入字數。'
// Letters and digits only, each with its place in the original.
function letters(text){
 const out=[],at=[]
 for(const m of text.matchAll(/[\p{L}\p{N}]/gu)){out.push(m[0].toLowerCase());at.push([m.index,m.index+m[0].length])}
 return {text:out.join(''),out,at}
}
export function verbatim(quote,answer){
 const want=letters(quote).out,have=letters(answer)
 // One English word can be six letters long, so Latin text needs more of them to count as a quote.
 if(want.length<(/\p{Script=Han}/u.test(quote)?6:15)||want.length>160)return ''
 const n=want.length
 for(let i=0;i+n<=have.out.length;i++){
  let k=0
  while(k<n&&have.out[i+k]===want[k])k++
  if(k<n)continue
  const from=have.at[i][0],to=have.at[i+n-1][1]
  // Take the marks around it too, so brackets are not left half open.
  return answer.slice(0,from).match(/[「『“"（(]*$/)[0]+answer.slice(from,to)+answer.slice(to).match(/^[」』”"）)]*(?:[。！？!?]|\.(?!\w))?/)[0]
 }
 return ''
}
export const withoutQuotes=text=>text.split('\n').filter(l=>!quoteLine.test(l)).join('\n')
export function takeQuotes(text,answers){
 const quotes=[]
 let item=-1
 for(const line of text.replace(/\r\n?/g,'\n').split('\n')){
  if(!quoteLine.test(line)){if(listLine.test(line))item++;continue}
  const body=line.replace(quoteLine,'').trim().replace(/^@/,'')
  // Longest name first, so "Claude Code 2" is not read as "Claude Code".
  const said=[...answers].sort((a,b)=>b.name.length-a.name.length).find(a=>body.startsWith(a.name)&&/^\s*(?:\*\*)?\s*[：:]/.test(body.slice(a.name.length)))
  if(!said||item<0)continue
  const found=verbatim(body.slice(said.name.length),said.text)
  if(found&&!quotes.some(q=>q.item===item&&q.reply===said.reply&&q.text===found))quotes.push({item,reply:said.reply,text:found})
 }
 return {text:withoutQuotes(text).replace(/\n{3,}/g,'\n\n').trim(),quotes}
}

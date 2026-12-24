// Interface and reply language. Chinese text is written once in Traditional; Simplified is derived from it.
import hans from './public/hans.js'
export const langs=['zh-Hant','zh-Hans','en']
export const localeLang=(locale='')=>/^zh\b/i.test(locale)?/hant|tw|hk|mo/i.test(locale)?'zh-Hant':'zh-Hans':'en'
// First start follows Windows. Anyone who already has data started in Traditional Chinese.
export const firstLang=(fresh,wanted=process.env.HUMAN_LANG,locale=Intl.DateTimeFormat().resolvedOptions().locale)=>langs.includes(wanted)?wanted:fresh?localeLang(locale):'zh-Hant'
// Tag for Chinese text: converts only what is written here, never the values put into it.
export const chinese=lang=>(parts,...values)=>parts.map((p,i)=>(lang==='zh-Hans'?hans(p):p)+(i<values.length?values[i]:'')).join('')
export const pick=(lang,zh,en)=>lang==='en'?en:lang==='zh-Hans'?hans(zh):zh
export const labelsFor=lang=>({boss:pick(lang,'主管','Lead'),user:pick(lang,'使用者','User'),system:pick(lang,'系統','System')})
export {hans}

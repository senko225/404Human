if(typeof T==='undefined')globalThis.T=s=>s
/* Small display-only subset. Never accept HTML, URLs or attributes from Markdown. */
function mentionPattern(custom=[]){
 const names=[...custom,'Claude Code','Claude','Codex','Antigravity','agy','主管','Lead','everyone']
 const safe=names.filter(x=>/^\p{L}[\p{L}\p{N} _-]{0,23}$/u.test(x)).sort((a,b)=>b.length-a.length)
 return new RegExp('@(?:'+safe.join('|')+')(?![a-z0-9_-])','giu')
}
function renderMessage(source,pattern=mentionPattern()) {
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const mention=s=>escape(s).replace(pattern,'<mark>$&</mark>')
 function inline(s){
  return s.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|(?<![\p{L}\p{N}*])\*(?![\s*])[^*\n]*[^*\s]\*(?![\p{L}\p{N}*]))/gu).map((part,i)=>{
   if(i%2===0)return mention(part)
   if(/^\*[^*]/.test(part))return '<em>'+mention(part.slice(1,-1))+'</em>'
   return part.startsWith('`')?'<code>'+escape(part.slice(1,-1))+'</code>':'<strong>'+mention(part.slice(2,-2))+'</strong>'
  }).join('')
 }
 function highlight(s,lang){
  if(!/^(js|javascript|ts|typescript|json|py|python)$/.test(lang))return escape(s)
  const tokens=/(\/\/[^\n]*|#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(\d+(?:\.\d+)?)\b|\b(const|let|var|if|else|class|def|for|while|from|import|export|return|function|async|await|true|false|null|True|False|None|in|of|new|throw|try|catch|except)\b/g
  let html='',pos=0
  for(const m of s.matchAll(tokens)){
   const kind=m[1]?'comment':m[2]?'string':m[3]?'number':'keyword'
   html+=escape(s.slice(pos,m.index))+'<span class="tok-'+kind+'">'+escape(m[0])+'</span>'
   pos=m.index+m[0].length
  }
  return html+escape(s.slice(pos))
 }
 const lines=String(source).replace(/\r\n?/g,'\n').split('\n'),out=[]
 let paragraph=[]
 function flush(){
  if(paragraph.length)out.push('<p>'+paragraph.map(inline).join('\n')+'</p>')
  paragraph=[]
 }
 for(let i=0;i<lines.length;){
  const line=lines[i++], fence=/^ {0,3}```([^`]*)$/.exec(line)
  const heading=/^(#{1,3}) +(.+)$/.exec(line)
  const list=/^([-*+] |[・•] ?|\d+\. )/.exec(line)
  if(line.trim()&&!fence&&!heading&&!list&&!/^> ?/.test(line)){paragraph.push(line);continue}
  flush()
  if(fence){
   const lang=fence[1].trim().split(/\s+/,1)[0].toLowerCase(),start=i
   while(i<lines.length&&!/^ {0,3}```\s*$/.test(lines[i]))i++
   const raw=lines.slice(start,i++).join('\n')
   out.push('<div class="snippet"><div><span>'+escape(lang||T('程式碼'))+T('</span><button type="button" data-copy-code>複製程式碼</button></div><pre tabindex="0"><code>')+highlight(raw,lang)+'</code></pre></div>')
  }else if(heading){
   const tag='h'+(heading[1].length+2)
   out.push('<'+tag+'>'+inline(heading[2])+'</'+tag+'>')
  }else if(list){
   const ordered=/^\d/.test(line),prefix=ordered?/^\d+\. /:/^(?:[-*+] |[・•] ?)/,tag=ordered?'ol':'ul'
   out.push('<'+tag+(ordered?' start="'+Number.parseInt(line,10)+'"':'')+'>')
   i--
   while(i<lines.length&&prefix.test(lines[i]))out.push('<li>'+inline(lines[i++].replace(prefix,''))+'</li>')
   out.push('</'+tag+'>')
  }else if(line.startsWith('>'))out.push('<blockquote>'+inline(line.replace(/^> ?/,''))+'</blockquote>')
 }
 flush()
 return '<div class="messageBody">'+out.join('')+'</div>'
}
if(typeof module!=='undefined')module.exports=renderMessage

import test from 'node:test'
import assert from 'node:assert/strict'
import render from '../public/markdown.js'
test('display markup stays inert even inside language and code',()=>{
 const html=render('# <img onerror=run()>\n[click](javascript:run())\n```<svg>\n</code><script>bad()</script>\n```')
 assert.doesNotMatch(html,/<(?:img|svg|script|a\s)/i)
 assert.match(html,/&lt;script&gt;/)
})
test('format lists and mentions only outside code',()=>{
 const html=render('## **@Claude Code**\n- `@Codex`\n- B\n3. test\n> quote\n```js\nconst a = "@主管"')
 for(const part of ['<h4><strong><mark>@Claude Code</mark>','<ul><li><code>@Codex</code>','<ol start="3">','<blockquote>quote','tok-keyword','tok-string'])assert.ok(html.includes(part))
 assert.equal(html.match(/<mark>/g).length,1)
})
test('unformatted message and unknown language stay readable',()=>{
 assert.ok(render('first\r\nnext').includes('<p>first\nnext</p>'))
 assert.ok(render('```custom\n **a** & b\n\n```').includes('<code> **a** &amp; b\n</code>'))
})
test('single asterisks mark emphasis, sums and file patterns stay as written',()=>{
 assert.ok(render('on the web *and* by **email**, *<b>*').includes('web <em>and</em> by <strong>email</strong>, <em>&lt;b&gt;</em>'))
 for(const s of ['2*3*4','a * b * c','*.mjs and *.js','`*x*`'])assert.ok(!render(s).includes('<em>'),s)
})

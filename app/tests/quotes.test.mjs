import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,readdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {takeQuotes,verbatim,withoutQuotes} from '../quotes.mjs'
import {hiddenStore} from '../hidden.mjs'
import render from '../public/markdown.js'
const answers=[{name:'Claude Code',reply:1,text:'我選**寫作**。每晚寫完就發布，\n靠回饋維持動力。'},{name:'Claude Code 2',reply:2,text:'先存十篇草稿再決定方向。'}]
test('原話須逐字存在，忽略標點與粗體，顯示的是回答中的原文',()=>{
 assert.equal(verbatim('「每晚寫完就發布，靠回饋維持動力」',answers[0].text),'每晚寫完就發布，\n靠回饋維持動力。')
 assert.equal(verbatim('我選寫作。每晚寫完',answers[0].text),'我選**寫作**。每晚寫完')
 assert.equal(verbatim('整理到底指什麼','先問「整理」到底指什麼？'),'「整理」到底指什麼？')
 assert.equal(verbatim('錯過就改隔天補','定好「錯過就改隔天補」，不算失敗'),'「錯過就改隔天補」')
 for(const bad of ['每晚寫完就公開發布','寫作','每晚寫完……維持動力',''])assert.equal(verbatim(bad,answers[0].text),'')
})
test('原話依項目與成員歸屬，捏造、張冠李戴或沒有項目的一律捨棄',()=>{
 const raw='> Claude Code：每晚寫完就發布\n**共同看法**\n- 甲\n> Claude Code：每晚寫完就發布\n> Claude Code 2：每晚寫完就發布\n\n**主要分歧**\n・乙\n  > **Claude Code 2**：先存十篇草稿\n> @Claude Code：完全沒有說過的話\n- > Claude Code：靠回饋維持動力\n- 丙'
 const {text,quotes}=takeQuotes(raw,answers)
 assert.equal(text,'**共同看法**\n- 甲\n\n**主要分歧**\n・乙\n- 丙')
 assert.deepEqual(quotes.map(q=>[q.item,q.reply]),[[0,1],[1,1]])
})
test('項目編號與頁面上的項目一致',()=>{
 const raw='**A**\n- 甲\n1. 乙\n・丙\n  - 不是項目\n> Claude Code：每晚寫完就發布'
 const {text,quotes}=takeQuotes(raw,answers)
 assert.equal(render(text).match(/<li>/g).length-1,quotes[0].item)
 assert.equal(withoutQuotes('- 甲\n> Cla'),'- 甲')
 assert.equal(withoutQuotes('- >50% 的人'),'- >50% 的人')
})
test('隱藏內容只留最近五份，可刪除，不碰其他檔案，寫入失敗不影響討論',()=>{
 const dir=mkdtempSync(join(tmpdir(),'hidden-')),store=hiddenStore(dir)
 try{
  assert.equal(store.count(),0)
  for(let i=0;i<7;i++)assert.ok(store.save({raw:'第'+i}))
  assert.equal(store.count(),5)
  const files=readdirSync(join(dir,'hidden')).sort()
  assert.deepEqual([files[0],files[4]].map(n=>JSON.parse(readFileSync(join(dir,'hidden',n),'utf8')).raw),['第2','第6'])
  writeFileSync(join(dir,'hidden','mine.txt'),'x');store.clear()
  assert.deepEqual(readdirSync(join(dir,'hidden')),['mine.txt'])
  writeFileSync(join(dir,'file'),'');assert.equal(hiddenStore(join(dir,'file')).save({raw:'x'}),false)
 }finally{rmSync(dir,{recursive:true,force:true})}
})

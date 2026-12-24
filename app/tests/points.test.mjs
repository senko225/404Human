import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {modePolicy,assignLenses,lensTask,lensSummary} from '../modes.mjs'
import {changeIdea} from '../ideas.mjs'
const box={exports:{}};new Function('module',readFileSync(new URL('../public/points.js',import.meta.url),'utf8'))(box)
const {quotesFor}=box.exports
const answers=[{name:'Codex',text:'我會選寫作。每週挑一篇公開，月底再回看。\nhttps://example.com/寫作'},{name:'Claude Code',text:'選寫作。每晚寫完就發布，靠回饋維持動力。'}]
test('原話只取自成員的文字，點名時只查那位，找不到就不顯示',()=>{
 const one=quotesFor('Codex：每週公開一篇，月底回看',answers)
 assert.deepEqual(one.map(q=>q.name),['Codex']);assert.ok(answers[0].text.includes(one[0].text))
 const both=quotesFor('發布頻率：Codex 每週公開一篇；Claude Code 每晚寫完就發布',answers)
 assert.deepEqual(both.map(q=>q.text),['每週挑一篇公開，月底再回看。','每晚寫完就發布，靠回饋維持動力。'])
 assert.deepEqual(quotesFor('量子電腦的散熱',answers),[])
})
test('追問沿用獨立作答，只有對照結果可以追問',()=>{
 assert.ok(modePolicy('compare',true).independent&&!modePolicy('compare',true).allowFollow)
 assert.match(modePolicy('compare',true).memberTask,/什麼會讓我改變看法/)
 assert.equal(modePolicy('research',true),modePolicy('research'))
})
test('視角不重複並逐輪輪換',()=>{
 const cast=['a','b','c'],rounds=[0,1,2].map(n=>assignLenses(cast,n))
 for(const x of rounds)assert.equal(new Set(Object.values(x)).size,3)
 assert.equal(new Set(rounds.map(x=>x.a)).size,3)
 assert.equal(new Set(Object.values(assignLenses(['a','b','c','d','e'],7))).size,5)
 assert.match(lensTask(rounds[0].a),/反對者/);assert.equal(lensTask(undefined),'')
 assert.match(lensSummary(rounds[0],{a:'甲',b:'乙',c:'丙'}),/甲 是「反對者」/)
})
test('收藏需對應真實訊息，可加備註與移除，不可重複',()=>{
 const state={},room={id:'r',members:[{id:'codex',name:'Codex'}],history:[{who:'user',text:'q',time:1},{who:'codex',text:'答案',time:2}]}
 const add=x=>changeIdea(state,room,'專案 / 對話',{op:'add',position:1,time:2,text:' 答案 ',...x}),id=add()
 assert.equal(state.ideas[0].text,'答案');assert.equal(state.ideas[0].by,'Codex')
 for(const bad of [{},{time:9},{position:0,time:1},{position:'1'},{text:''},{text:'x'.repeat(1201)},{text:5}])assert.throws(()=>add(bad))
 changeIdea(state,room,'',{op:'note',id,note:' 想 '});assert.equal(state.ideas[0].note,'想')
 assert.throws(()=>changeIdea(state,room,'',{op:'note',id,note:'x'.repeat(601)}));assert.throws(()=>changeIdea(state,room,'',{op:'clear',id}))
 changeIdea(state,room,'',{op:'remove',id});assert.equal(state.ideas.length,0)
})

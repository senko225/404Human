import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {plan} from '../setup.mjs'
import {wingetProgram} from '../cli.mjs'
const make=(id,step,lang)=>plan(id,step,lang,()=>'C:\\x y\\cli.exe',()=>'C:\\winget.exe')
test('安裝與登入只使用固定指令，不代替使用者同意條款',()=>{
 assert.equal(make('codex','install').HUMAN_ARGS,'install --exact --id OpenAI.Codex --source winget')
 assert.equal(make('claude','install').HUMAN_ARGS,'install --exact --id Anthropic.ClaudeCode --source winget')
 assert.equal(make('agy','install').HUMAN_ARGS,'install --exact --id Google.AntigravityCLI --source winget')
 assert.deepEqual(['codex','claude','agy'].map(id=>make(id,'login').HUMAN_ARGS),['login','auth login','login'])
 for(const [id,step] of [['codex & calc','install'],['api_1','login'],['codex','remove'],['__proto__','login']])assert.throws(()=>make(id,step),/無效/)
 assert.throws(()=>plan('codex','install','en',()=>'',()=>undefined),/winget/);assert.throws(()=>plan('codex','login','en',()=>undefined),/請先安裝/)
})
test('視窗文字有三種語言，不含命令列特殊字元',()=>{
 for(const lang of ['zh-Hant','zh-Hans','en'])for(const step of ['install','login']){
  const {HUMAN_TITLE:t,HUMAN_NOTE:n,HUMAN_DONE:d,HUMAN_FAIL:f}=make('codex',step,lang)
  for(const x of [t,n,d,f]){assert.ok(!/[&|<>^%()"!]/.test(x),x);if(lang==='en')assert.ok(!/\p{Script=Han}/u.test(x),x)}
 }
 assert.match(make('codex','install','zh-Hans').HUMAN_TITLE,/安装/)
})
test('可找到 winget 剛裝好的執行檔，包括保留下載名稱的 Codex',()=>{
 const base=mkdtempSync(join(tmpdir(),'winget-')),add=(folder,...names)=>{mkdirSync(join(base,folder));for(const n of names)writeFileSync(join(base,folder,n),'')}
 try{
  add('OpenAI.Codex_Microsoft.Winget.Source_8wekyb3d8bbwe','codex-command-runner.exe','codex-windows-sandbox-setup.exe','codex-x86_64-pc-windows-msvc.exe')
  add('Google.AntigravityCLI_Microsoft.Winget.Source_8wekyb3d8bbwe','agy.exe')
  add('Other.Claude_x','claude.exe')
  assert.match(wingetProgram('codex',base),/codex-x86_64-pc-windows-msvc\.exe$/);assert.match(wingetProgram('agy',base),/agy\.exe$/)
  assert.equal(wingetProgram('claude',base),undefined);assert.equal(wingetProgram('codex',join(base,'none')),undefined)
 }finally{rmSync(base,{recursive:true})}
})

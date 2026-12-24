import test from 'node:test'
import assert from 'node:assert/strict'
import {readStatus} from '../health.mjs'
test('登入狀態只分為可用、需登入與無法確認，不保留帳號資料',()=>{
 assert.equal(readStatus('claude',0,'{"loggedIn":true,"email":"x"}\n'),'ready')
 assert.equal(readStatus('claude',1,'{"loggedIn":false}'),'login')
 assert.equal(readStatus('claude',1,'boom'),'unknown')
 assert.equal(readStatus('codex',0,'\nLogged in using ChatGPT'),'ready')
 assert.equal(readStatus('codex',1,'Not logged in'),'login')
 assert.equal(readStatus('agy',0,''),'ready')
 assert.equal(readStatus('agy',2,'flags provided but not defined: -status'),'unknown')
 assert.equal(readStatus('agy',1,'Please sign in to continue'),'login')
})

import {npmProgram} from '../cli.mjs'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('可找到以 npm 安裝的執行檔，沒有時不報錯',()=>{
 const base=mkdtempSync(join(tmpdir(),'npm17-')),dir=join(base,'@openai','codex','vendor','x')
 try{mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'codex.exe'),'');assert.equal(npmProgram('codex',base),join(dir,'codex.exe'));assert.equal(npmProgram('claude',base),undefined);assert.equal(npmProgram('agy',base),undefined)}finally{rmSync(base,{recursive:true})}
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {codexLock,claudeLock,agyLock} from '../lock.mjs'
const listing='shell_tool                               stable             true\r\nunified_exec      stable     true\napps     under development  false\nplugins   stable  true\n'
test('Codex tools that exist and are on are switched off',()=>{
 const off=codexLock(listing)
 assert.deepEqual(off,['-c','web_search="disabled"','--disable','shell_tool','--disable','unified_exec','--disable','plugins'])
 assert.equal(codexLock(listing,true)[1],'web_search="live"')
 assert.throws(()=>codexLock('something else'),/無法確認/)
})
test('Claude gets search only when asked and Antigravity denies local access',()=>{
 assert.deepEqual(claudeLock(),['--tools',''])
 assert.deepEqual(claudeLock(true),['--tools','WebSearch','--allowedTools','WebSearch'])
 const {deny}=JSON.parse(agyLock()[1]).permissions
 for(const x of ['read_file','write_file','command','mcp','read_url'])assert.ok(deny.includes(x+'(*)'))
})

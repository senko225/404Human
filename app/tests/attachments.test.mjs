import test from 'node:test'
import assert from 'node:assert/strict'
import {validateFiles,attachmentText,prepareInput} from '../attachments.mjs'
import {mkdtempSync,existsSync,rmdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {startRound,recover} from '../rounds.mjs'
const image={name:'shot.jpg',type:'image/jpeg',data:Buffer.from('ffd8ff'+'00'.repeat(40)+'ffd9','hex').toString('base64')}
const file={name:'example.md',type:'text',data:'hello world'}
test('validate attachment limits and names',()=>{
 assert.deepEqual(validateFiles([file,image]),[file,image])
 for(const bad of [[...Array(5).fill(file)],[{...file,name:'../x'}],[{...file,data:'a'.repeat(6001)}],[{...file,data:'hi\0'}],[{...image,data:'notjpeg'}],[{...file,type:'binary'}]])assert.throws(()=>validateFiles(bad))
})
test('Codex image path is generated and removed on cleanup',()=>{
 const dir=mkdtempSync(join(tmpdir(),'human-test-'))
 const out=prepareInput('codex','topic',dir,[file,image])
 assert.equal(out.flags[0],'--image')
 assert.ok(existsSync(out.flags[1]))
 out.cleanup()
 assert.ok(!existsSync(out.flags[1]))
 rmdirSync(dir)
})
test('Claude stream input contains an image and a prompt',()=>{
 const out=prepareInput('claude','topic','',[image])
 assert.equal(JSON.parse(out.input).message.content[0].source.data,image.data)
 assert.equal(JSON.parse(out.input).message.content[1].text,'topic')
 assert.equal(prepareInput('claude','topic','',[file]).input,'topic')
})
test('Antigravity sees text but no raw images',()=>{
 const prompt=attachmentText([file,image],'agy')
 assert.ok(prompt.includes(file.data)&&prompt.includes('無法直接看到圖片')&&!prompt.includes(image.data))
 assert.deepEqual(prepareInput('agy',prompt,'',[image]).flags,[])
})
test('interrupted attachment round cannot silently resume without files',()=>{
 const r={history:[{text:'topic',attachments:[{name:file.name}]}],rounds:[],players:['codex'],on:true}
 const a=startRound(r,{boss:'codex'},'live')
 a.round.status='等待恢復'
 assert.throws(()=>recover(r,{boss:'codex'},a.round.id,'continue'),/附件/)
 assert.equal(recover(r,{boss:'codex'},a.round.id,'end'),null)
})
import {claudeResult} from '../cli.mjs'
test('Claude stream extracts final result and ignores initialization',()=>{
 assert.equal(claudeResult('{"type":"system"}\n{"type":"result","result":"OK"}\n',true),'OK')
 assert.equal(claudeResult('{"result":"text"}',false),'text')
 assert.equal(claudeResult('{"type":"result","is_error":true,"result":"error"}',true),'')
})

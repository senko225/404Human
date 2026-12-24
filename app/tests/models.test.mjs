import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCatalog,profile,choose,delegation,splitPlan} from '../models.mjs'
import {modelArgs} from '../cli.mjs'
import {parseReply} from '../capture.mjs'
import {startRound,recover} from '../rounds.mjs'
const rows=[{model:'a',levels:['low','medium','high','max']},{model:'b',levels:[]}]
test('Codex filters hidden models and passes effort via config',()=>{
 const models=['hide','list'].map(visibility=>({visibility,slug:'a',supported_reasoning_levels:[{effort:'high'}]}))
 const list=parseCatalog('codex',JSON.stringify({models}))
 assert.equal(list.length,1)
 assert.deepEqual(list[0].levels,['high'])
 assert.deepEqual(modelArgs('codex','a','high'),['--model','a','-c','model_reasoning_effort="high"'])
})
test('Claude respects gaps and absent capabilities',()=>{
 const models=[{value:'a',supportsEffort:true,supportedEffortLevels:['low','high','max']},{value:'b'}]
 const list=parseCatalog('claude',JSON.stringify({type:'control_response',response:{request_id:'models',response:{models}}}))
 assert.throws(()=>profile(list,{model:'a',effort:'xhigh'}))
 assert.throws(()=>profile(list,{model:'b',effort:'low'}))
 assert.deepEqual(modelArgs('claude','a','high'),['--model','a','--effort','high'])
})
test('Antigravity uses only advertised variant ids',()=>{
 const list=parseCatalog('agy','g-high\tG (High)\ng-low\tG (Low)\nz\tZ (Carbon)')
 const p=profile(list,{model:'g',effort:'low',cap:'high'})
 const cfg=choose(list,p,'high')
 assert.deepEqual(modelArgs('agy',cfg.model,cfg.effort),['--model','g-high'])
 assert.equal(choose(list,p,'medium').model,'g-low')
 assert.throws(()=>profile(list,{model:'z',effort:'high'}))
})
test('cap and fixed defaults, invalid requests and removed levels',()=>{
 const p=profile(rows,{model:'a',effort:'medium',cap:'high'})
 for(const request of ['max','xhigh',undefined])assert.equal(choose(rows,p,request).effort,'medium')
 for(const request of ['low','high'])assert.equal(choose(rows,p,request).effort,request)
 assert.equal(choose(rows,profile(rows,{model:'a',effort:'medium'}),'high').effort,'medium')
 assert.throws(()=>profile(rows,{...p,cap:'low'}))
 assert.throws(()=>profile(rows,p,true))
 assert.throws(()=>choose([{model:'a',levels:['low']}],p,'low'))
 assert.throws(()=>profile([],{model:'--flag'}))
})
test('plan preserves memory and ignores effort inside quoted public text',()=>{
 const raw='<public>@Codex</public><memory>[]</memory>'
 const result=splitPlan(raw+'<effort>{"codex":"high","boss":"max"}</effort>')
 assert.deepEqual(result.choices,{codex:'high'})
 assert.deepEqual(parseReply(result.raw),{text:'@Codex',items:[]})
 assert.deepEqual(splitPlan('<public><effort>{"codex":"high"}</effort></public>').choices,{})
 assert.equal(delegation({players:['codex']}),'')
})
test('recovery rejects changed member preferences',()=>{
 const r={history:[{text:'topic'}],rounds:[],players:['codex'],on:true,models:{codex:{model:'a'}}}
 const a=startRound(r,{boss:'codex'},'live')
 a.round.status='等待恢復'
 r.models.codex.model='b'
 assert.throws(()=>recover(r,{boss:'codex'},a.round.id,'continue'))
})

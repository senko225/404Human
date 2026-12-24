// Builds the launcher and the portable zip into dist/. Windows only. Bundles the Node.js that runs this script.
import {cpSync,mkdirSync,readdirSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const root=join(import.meta.dirname,'..'),{version}=JSON.parse(readFileSync(join(root,'package.json'),'utf8')),name='404Human-'+version,out=join(root,'dist',name)
const licence='26.15.0'
if(process.versions.node!==licence)throw Error('Use Node.js '+licence+', or update scripts/NODE-LICENSE.txt and THIRD-PARTY.md for '+process.versions.node)
if(readdirSync(join(root,'app')).includes('data'))console.log('app/data is your own data and is left out')
rmSync(out,{recursive:true,force:true});mkdirSync(join(out,'runtime'),{recursive:true})
const app=join(root,'app')
for(const n of readdirSync(app))if(n==='public'||/\.(mjs|cmd|txt)$/.test(n))cpSync(join(app,n),join(out,n),{recursive:true})
for(const n of readdirSync(root))if(n==='docs'||n==='LICENSE'||n.endsWith('.md'))cpSync(join(root,n),join(out,n),{recursive:true})
cpSync(process.execPath,join(out,'runtime/node.exe'));cpSync(join(root,'scripts/NODE-LICENSE.txt'),join(out,'runtime/LICENSE'))
execFileSync(join(process.env.WINDIR,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/target:winexe','/platform:x64','/optimize+','/out:'+join(out,'404Human.exe'),join(root,'launcher/Desktop.cs')],{stdio:'inherit'})
rmSync(out+'.zip',{force:true})
execFileSync(join(process.env.WINDIR,'System32/tar.exe'),['-a','-c','-f',name+'.zip',name],{cwd:join(root,'dist')})
const hash=createHash('sha256').update(readFileSync(out+'.zip')).digest('hex')
writeFileSync(out+'.zip.sha256',hash+'  '+name+'.zip\n')
console.log(name+'.zip '+Math.round(statSync(out+'.zip').size/1e6)+' MB, sha256 '+hash)

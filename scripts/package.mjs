// Builds the launcher, the portable zip and the installer into dist/. Windows only. Bundles the Node.js that runs this script.
import {cpSync,mkdirSync,readdirSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {buildInstaller,buildLauncher,buildUninstaller} from './build.mjs'
const root=join(import.meta.dirname,'..'),{version}=JSON.parse(readFileSync(join(root,'package.json'),'utf8')),name='404Human-'+version,out=join(root,'dist',name)
const licence='26.15.0'
if(process.versions.node!==licence)throw Error('Use Node.js '+licence+', or update scripts/NODE-LICENSE.txt and THIRD-PARTY.md for '+process.versions.node)
if(readdirSync(join(root,'app')).includes('data'))console.log('app/data is your own data and is left out')
rmSync(out,{recursive:true,force:true});mkdirSync(join(out,'runtime'),{recursive:true})
const app=join(root,'app')
for(const n of readdirSync(app))if(n==='public'||/\.(mjs|cmd|txt)$/.test(n))cpSync(join(app,n),join(out,n),{recursive:true})
for(const n of readdirSync(root))if(n==='docs'||n==='LICENSE'||n.endsWith('.md'))cpSync(join(root,n),join(out,n),{recursive:true})
cpSync(process.execPath,join(out,'runtime/node.exe'));cpSync(join(root,'scripts/NODE-LICENSE.txt'),join(out,'runtime/LICENSE'))
buildLauncher(join(root,'launcher'),join(out,'404Human.exe'))
rmSync(out+'.zip',{force:true})
execFileSync(join(process.env.WINDIR,'System32/tar.exe'),['-a','-c','-f',name+'.zip',name],{cwd:join(root,'dist')})
// The installer carries the same files and an uninstaller.
const setup='404Human-Setup-'+version+'.exe'
buildUninstaller(join(root,'launcher'),join(out,'Uninstall.exe'))
rmSync(buildInstaller(join(root,'launcher'),out,join(root,'dist',setup)));rmSync(join(out,'Uninstall.exe'))
for(const f of [name+'.zip',setup]){
 const file=join(root,'dist',f),hash=createHash('sha256').update(readFileSync(file)).digest('hex')
 writeFileSync(file+'.sha256',hash+'  '+f+'\n')
 console.log(f+' '+Math.round(statSync(file).size/1e6)+' MB, sha256 '+hash)
}

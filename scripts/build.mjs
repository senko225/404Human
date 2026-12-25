// Compiles the programs with the C# compiler that comes with Windows. No other build tool is needed.
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
const windows=process.env.SystemRoot
function compile(source,out,dir,extra=[]){
 const refs=['System.IO.Compression.dll','System.IO.Compression.FileSystem.dll','System.Drawing.dll','System.Windows.Forms.dll'].map(x=>'/reference:'+x)
 execFileSync(join(windows,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/target:winexe','/platform:x64','/optimize+','/win32icon:'+join(dir,'404Human.ico'),...refs,...extra,'/out:'+out,join(dir,source)],{stdio:'inherit'})
}
export const buildLauncher=(dir,out)=>compile('Desktop.cs',out,dir)
export const buildUninstaller=(dir,out)=>compile('Setup.cs',out,dir)
// Packs the finished program folder into one installer file.
export function buildInstaller(dir,folder,out){
 const zip=out+'.payload.zip'
 execFileSync(join(windows,'System32/tar.exe'),['-a','-c','-f',zip,'-C',folder,'.'])
 compile('Setup.cs',out,dir,['/resource:'+zip+',payload.zip'])
 return zip
}

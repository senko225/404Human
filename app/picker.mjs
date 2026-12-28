import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join} from 'node:path'

// No argument from the page is interpolated into the command or the file path.
const dialog=`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$d=New-Object System.Windows.Forms.OpenFileDialog
$d.Title='404Human - Select one local UTF-8 project file'
$d.Filter='Text and source files|*.txt;*.md;*.json;*.js;*.mjs;*.ts;*.tsx;*.jsx;*.html;*.css;*.py;*.yaml;*.yml;*.csv;*.toml'
$d.Multiselect=$false
$d.DereferenceLinks=$false
$d.CheckFileExists=$true
try {
 if($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK){
  $drive=New-Object System.IO.DriveInfo([IO.Path]::GetPathRoot($d.FileName))
  if($drive.DriveType -ne 'Fixed'){ throw 'Local drive required' }
  [Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($d.FileName)))
 }
} finally { $d.Dispose() }
`
const folderDialog=`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$d=New-Object System.Windows.Forms.FolderBrowserDialog
$d.Description='404Human - __TITLE__'
$d.ShowNewFolderButton=$false
try {
 if($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK){
  $drive=New-Object System.IO.DriveInfo([IO.Path]::GetPathRoot($d.SelectedPath))
  if($drive.DriveType -ne 'Fixed'){ throw 'Local drive required' }
  [Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($d.SelectedPath)))
 }
} finally { $d.Dispose() }
`
let busy=false
export const pick=()=>show(dialog)
// The title is one of ours, never text from the page.
export const pickFolder=(title='Select the top folder of one local Git project')=>show(folderDialog.replace('__TITLE__',title))
async function show(dialog){
 if(busy)throw Error('請先完成目前的檔案選擇。')
 busy=true
 try{
  const exe=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const {stdout}=await promisify(execFile)(exe,['-NoProfile','-STA','-Command',dialog],{windowsHide:true,timeout:180000})
  return Buffer.from(stdout.trim(),'base64').toString('utf8')
 }catch{throw Error('無法選取檔案，請使用本機固定磁碟。')}
 finally{busy=false}
}

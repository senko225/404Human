// Opens a visible window that installs a CLI with winget or starts its own sign-in. Nothing is typed or accepted for the user.
import {spawn} from 'node:child_process'
import {lstatSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {cleanEnv,ids,locate,names} from './cli.mjs'
import {pick} from './lang.mjs'
export const packages={codex:'OpenAI.Codex',claude:'Anthropic.ClaudeCode',agy:'Google.AntigravityCLI'}
export const logins={codex:'login',claude:'auth login',agy:'login'}
// The winget alias is a special link that existsSync cannot follow.
export function winget(){
 const file=join(process.env.LOCALAPPDATA||'','Microsoft','WindowsApps','winget.exe')
 try{lstatSync(file);return file}catch{}
}
// Only fixed commands: the page chooses a CLI and a step, never the text that runs.
export function plan(id,step,lang='zh-Hant',find=locate,installer=winget){
 if(!ids.includes(id)||!['install','login'].includes(step))throw Error('無效的操作')
 const say=(zh,en)=>pick(lang,zh,en),install=step==='install',exe=install?installer():find(id)
 if(!exe)throw Error(install?'這台電腦沒有 winget，請改用官方說明安裝。':'還沒有找到這個 CLI，請先安裝。')
 return {
  HUMAN_EXE:exe,
  HUMAN_ARGS:install?'install --exact --id '+packages[id]+' --source winget':logins[id],
  HUMAN_TITLE:install?say('正在安裝 ','Installing ')+names[id]:say('正在登入 ','Signing in to ')+names[id],
  HUMAN_NOTE:install?say('若詢問是否同意條款，請閱讀後自行決定。','If you are asked to accept terms, read them and decide for yourself.'):say('請在開啟的瀏覽器完成登入。404Human 不會讀取你的帳號與密碼。','Finish signing in in the browser. 404Human does not read your account or password.'),
  HUMAN_DONE:say('完成，視窗會自動關閉。','Done. This window closes by itself.'),
  HUMAN_FAIL:say('沒有完成。請查看上方訊息，再按任意鍵關閉。','Not finished. Check the message above, then press any key to close.')
 }
}
// Resolves when the window closes, whatever the result. The caller checks the real status afterwards.
export function openSetup(id,step,lang){
 const values=plan(id,step,lang),shell=join(process.env.SystemRoot,'System32','cmd.exe')
 return new Promise((resolve,reject)=>{
  // start needs its title in quotes, or it takes the title for the program.
  const p=spawn(shell,['/d','/s','/c','"start "404Human" /wait "'+shell+'" /d /c .\\cli-window.cmd"'],{windowsVerbatimArguments:true,cwd:fileURLToPath(new URL('.',import.meta.url)),env:{...cleanEnv(),...values},windowsHide:true,detached:true,stdio:'ignore'})
  p.on('error',reject);p.on('exit',resolve);p.unref()
 })
}

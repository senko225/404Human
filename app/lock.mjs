// Members must not touch files, commands or connected apps. Enforce that with CLI options, not only the prompt.
const codexTools=['shell_tool','unified_exec','apps','plugins','computer_use','browser_use','browser_use_external','browser_use_full_cdp_access','in_app_browser','image_generation','multi_agent','hooks','tool_suggest']
// Codex rejects unknown feature names, so only switch off the ones this version lists as on.
export function codexLock(listing,web=false,keep=[]){
 const on=new Map(listing.split(/\r?\n/).map(line=>line.trim().match(/^(\S+)\s{2,}.*\s(true|false)$/)).filter(Boolean).map(m=>[m[1],m[2]==='true']))
 if(!on.has('shell_tool'))throw Error('無法確認 Codex 的工具限制，已停止呼叫。請更新 Codex CLI。')
 return ['-c','web_search="'+(web?'live':'disabled')+'"',...codexTools.filter(name=>on.get(name)&&!keep.includes(name)).flatMap(name=>['--disable',name])]
}
// Search only: opening arbitrary addresses would let page text steer data into a URL.
export const claudeLock=(web=false)=>web?['--tools','WebSearch','--allowedTools','WebSearch']:['--tools','']
// Antigravity has no switch for its built-in search; everything else is denied for the session.
export const agyLock=()=>['--settings',JSON.stringify({permissions:{deny:['read_file(*)','write_file(*)','read_url(*)','execute_url(*)','command(*)','mcp(*)']}})]

using System;
using System.IO;
using System.IO.Compression;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
[assembly:AssemblyTitle("404Human Setup")]
[assembly:AssemblyProduct("404Human")]
[assembly:AssemblyVersion("1.13.0.0")]
// One source, two programs: with an embedded payload.zip it installs, without one it uninstalls.
// Installs for the current user only. No administrator rights, no network access.
class Setup {
 const string version="1.13.0",listName="installed.txt",keyName=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\404Human";
 static bool quiet;
 [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 static string say(string hant,string hans,string en){
  string c=CultureInfo.CurrentUICulture.Name;
  if(!c.StartsWith("zh"))return en;
  return c.Contains("Hant")||c.EndsWith("TW")||c.EndsWith("HK")||c.EndsWith("MO")?hant:hans;
 }
 static string title(){return "404Human "+version;}
 static string folder(Environment.SpecialFolder f){return Environment.GetFolderPath(f);}
 static string usual(){
  using(var k=Registry.CurrentUser.OpenSubKey(keyName)){
   var old=k==null?null:k.GetValue("InstallLocation") as string;
   if(!String.IsNullOrEmpty(old)&&File.Exists(Path.Combine(old,listName)))return old;
  }
  return Path.Combine(folder(Environment.SpecialFolder.LocalApplicationData),"Programs","404Human");
 }
 static string menu(){return Path.Combine(folder(Environment.SpecialFolder.Programs),"404Human");}
 static string desktopLink(){return Path.Combine(folder(Environment.SpecialFolder.DesktopDirectory),"404Human.lnk");}

 // Only names inside the program folder count, and never the user's own data.
 static bool safe(string root,string name){
  if(name.Length==0||Path.IsPathRooted(name))return false;
  string full=Path.GetFullPath(Path.Combine(root,name)),inside=root.TrimEnd('\\')+"\\";
  return full.StartsWith(inside,StringComparison.OrdinalIgnoreCase)&&!full.StartsWith(inside+"data\\",StringComparison.OrdinalIgnoreCase)&&!full.Equals(inside+"data",StringComparison.OrdinalIgnoreCase);
 }
 static List<string> listed(string dir){
  var names=new List<string>();string file=Path.Combine(dir,listName);
  if(File.Exists(file))foreach(string n in File.ReadAllLines(file,Encoding.UTF8))if(safe(dir,n))names.Add(n);
  return names;
 }
 static bool ours(string dir){
  if(!Directory.Exists(dir)||File.Exists(Path.Combine(dir,listName)))return true;
  foreach(string p in Directory.GetFileSystemEntries(dir))if(!Path.GetFileName(p).Equals("data",StringComparison.OrdinalIgnoreCase))return false;
  return true;
 }
 static bool busy(string dir){
  string node=Path.Combine(dir,"runtime","node.exe");
  if(!File.Exists(node))return false;
  try{using(File.Open(node,FileMode.Open,FileAccess.ReadWrite,FileShare.None))return false;}catch(IOException){return true;}
 }
 // Asks the copy running from this folder to stop. It refuses while a round is in progress.
 static void stop(string dir){
  if(!busy(dir))return;
  if(!quiet&&!ask(say("404Human 正在執行，要先停止嗎？對話會保留。","404Human 正在运行，要先停止吗？对话会保留。","404Human is running. Stop it first? Your conversations are kept.")))throw new OperationCanceledException();
  try{
   using(var c=new WebClient()){
    c.Proxy=null;c.Headers["Origin"]="http://127.0.0.1:40428";c.Headers["Content-Type"]="application/json";
    c.UploadString("http://127.0.0.1:40428/command","{\"action\":\"shutdown\",\"idleOnly\":true}");
   }
  }catch(WebException){}
  for(int i=0;i<40&&busy(dir);i++)Thread.Sleep(250);
  if(busy(dir))throw new Exception(say("404Human 仍在執行，可能有討論尚未完成。請等它結束，或在右上角「?」停止服務後再試。","404Human 仍在运行，可能有讨论尚未完成。请等它结束，或在右上角“?”停止服务后再试。","404Human is still running, maybe with a round in progress. Wait for it to finish, or stop the service from ? at the top right, then try again."));
 }
 static bool ask(string s){return MessageBox.Show(s,title(),MessageBoxButtons.YesNo,MessageBoxIcon.Question)==DialogResult.Yes;}
 static void link(string file,string target,string args,string note){
  Type t=Type.GetTypeFromProgID("WScript.Shell");object shell=Activator.CreateInstance(t);
  object l=t.InvokeMember("CreateShortcut",BindingFlags.InvokeMethod,null,shell,new object[]{file});
  Action<string,object> set=(n,v)=>l.GetType().InvokeMember(n,BindingFlags.SetProperty,null,l,new[]{v});
  set("TargetPath",target);set("Arguments",args);set("WorkingDirectory",Path.GetDirectoryName(target));set("Description",note);
  l.GetType().InvokeMember("Save",BindingFlags.InvokeMethod,null,l,null);
 }
 static void clean(string dir,IEnumerable<string> names){
  var parents=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
  foreach(string n in names){
   string f=Path.Combine(dir,n);if(File.Exists(f))File.Delete(f);
   for(string p=Path.GetDirectoryName(n);!String.IsNullOrEmpty(p);p=Path.GetDirectoryName(p))parents.Add(p);
  }
  var order=new List<string>(parents);order.Sort((a,b)=>b.Length-a.Length);
  foreach(string p in order){string f=Path.Combine(dir,p);if(Directory.Exists(f)&&Directory.GetFileSystemEntries(f).Length==0)Directory.Delete(f);}
 }
 static void install(string dir,bool desktop,Action<int> progress){
  dir=Path.GetFullPath(dir);
  if(!ours(dir))throw new Exception(say("這個資料夾已有其他檔案，請選擇空資料夾。","这个文件夹已有其他文件，请选择空文件夹。","This folder holds other files. Choose an empty one."));
  stop(dir);
  Directory.CreateDirectory(dir);
  // Unpack beside the old version first, so a full disk or a damaged file leaves the old version working.
  string fresh=Path.Combine(dir,".new");if(Directory.Exists(fresh))Directory.Delete(fresh,true);
  var names=new List<string>();
  try{
   using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))using(var zip=new ZipArchive(stream)){
    int done=0;
    foreach(var e in zip.Entries){
     done++;if(e.FullName.EndsWith("/")||e.FullName.EndsWith("\\"))continue;
     string n=e.FullName.Replace('/','\\');if(n.StartsWith(".\\"))n=n.Substring(2);if(!safe(dir,n))throw new InvalidDataException(n);
     string to=Path.Combine(fresh,n);Directory.CreateDirectory(Path.GetDirectoryName(to));
     using(var a=e.Open())using(var b=File.Create(to))a.CopyTo(b);
     names.Add(n);progress(done*90/zip.Entries.Count);
    }
   }
   var before=listed(dir);var all=new HashSet<string>(before,StringComparer.OrdinalIgnoreCase);all.UnionWith(names);
   // Written first: if the next step is interrupted, installing again still knows every file.
   File.WriteAllLines(Path.Combine(dir,listName),all,Encoding.UTF8);
   clean(dir,before);
   foreach(string n in names){string to=Path.Combine(dir,n);Directory.CreateDirectory(Path.GetDirectoryName(to));if(File.Exists(to))File.Delete(to);File.Move(Path.Combine(fresh,n),to);}
   File.WriteAllLines(Path.Combine(dir,listName),names,Encoding.UTF8);
  }finally{if(Directory.Exists(fresh))Directory.Delete(fresh,true);}
  string exe=Path.Combine(dir,"404Human.exe"),remove=Path.Combine(dir,"Uninstall.exe");
  Directory.CreateDirectory(menu());
  foreach(string f in Directory.GetFiles(menu(),"404Human*.lnk"))File.Delete(f);
  link(Path.Combine(menu(),"404Human.lnk"),exe,"","404Human");
  link(Path.Combine(menu(),say("404Human 資料管理","404Human 数据管理","404Human Data")+".lnk"),exe,"--manage",say("備份、還原或匯入","备份、还原或导入","Back up, restore or import"));
  if(desktop)link(desktopLink(),exe,"","404Human");
  using(var k=Registry.CurrentUser.CreateSubKey(keyName)){
   k.SetValue("DisplayName","404Human");k.SetValue("DisplayVersion",version+"-beta");k.SetValue("Publisher","404Human contributors");
   k.SetValue("DisplayIcon",exe);k.SetValue("InstallLocation",dir);k.SetValue("URLInfoAbout","https://github.com/senko225/404Human");
   k.SetValue("UninstallString","\""+remove+"\"");k.SetValue("QuietUninstallString","\""+remove+"\" /quiet");
   k.SetValue("NoModify",1,RegistryValueKind.DWord);k.SetValue("NoRepair",1,RegistryValueKind.DWord);
   long size=0;foreach(string n in names)size+=new FileInfo(Path.Combine(dir,n)).Length;
   k.SetValue("EstimatedSize",(int)(size/1024),RegistryValueKind.DWord);
  }
  progress(100);
 }
 static bool leads(string file,string dir){
  if(!File.Exists(file))return false;
  Type t=Type.GetTypeFromProgID("WScript.Shell");object shell=Activator.CreateInstance(t);
  object l=t.InvokeMember("CreateShortcut",BindingFlags.InvokeMethod,null,shell,new object[]{file});
  var target=l.GetType().InvokeMember("TargetPath",BindingFlags.GetProperty,null,l,null) as string;
  return String.Equals(target,Path.Combine(dir,"404Human.exe"),StringComparison.OrdinalIgnoreCase);
 }
 static void uninstall(string dir){
  if(!File.Exists(Path.Combine(dir,listName)))throw new Exception(say("找不到安裝紀錄，沒有移除任何檔案。","找不到安装记录，没有移除任何文件。","The list of installed files is missing. Nothing was removed."));
  string data=Path.Combine(dir,"data");bool erase=false;
  if(!quiet){
   if(Directory.Exists(data)){
    var answer=MessageBox.Show(say("要保留對話和設定嗎？\n\n是：移除程式，保留資料。重新安裝到同一位置後可繼續使用。\n否：連同資料一起刪除。\n取消：不移除。","要保留对话和设置吗？\n\n是：移除程序，保留数据。重新安装到同一位置后可继续使用。\n否：连同数据一起删除。\n取消：不移除。","Keep your conversations and settings?\n\nYes: remove the program and keep the data. Install to the same folder later to continue.\nNo: delete the data too.\nCancel: remove nothing."),title(),MessageBoxButtons.YesNoCancel,MessageBoxIcon.Question,MessageBoxDefaultButton.Button1);
    if(answer==DialogResult.Cancel)throw new OperationCanceledException();
    erase=answer==DialogResult.No;
    if(erase&&MessageBox.Show(say("所有對話、想法收藏、備份和 API 金鑰都會永久刪除，無法復原。確定嗎？","所有对话、想法收藏、备份和 API 密钥都会永久删除，无法恢复。确定吗？","All conversations, saved ideas, backups and API keys will be deleted for good. This cannot be undone. Continue?")+"\n\n"+data,title(),MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)throw new OperationCanceledException();
   }else if(!ask(say("要移除 404Human 嗎？","要移除 404Human 吗？","Remove 404Human?")))throw new OperationCanceledException();
  }
  stop(dir);
  if(leads(desktopLink(),dir))File.Delete(desktopLink());
  if(Directory.Exists(menu())){
   foreach(string f in Directory.GetFiles(menu(),"404Human*.lnk"))if(leads(f,dir))File.Delete(f);
   if(Directory.GetFileSystemEntries(menu()).Length==0)Directory.Delete(menu());
  }
  clean(dir,listed(dir));File.Delete(Path.Combine(dir,listName));
  if(erase&&Directory.Exists(data))Directory.Delete(data,true);
  if(Directory.GetFileSystemEntries(dir).Length==0)Directory.Delete(dir);
  bool mine;using(var k=Registry.CurrentUser.OpenSubKey(keyName))mine=k!=null&&String.Equals(k.GetValue("InstallLocation") as string,dir,StringComparison.OrdinalIgnoreCase);
  if(mine)Registry.CurrentUser.DeleteSubKeyTree(keyName,false);
  if(!quiet)MessageBox.Show(Directory.Exists(data)?say("已移除程式，資料保留在：","已移除程序，数据保留在：","The program was removed. Your data is still in:")+"\n"+data:say("已移除 404Human。","已移除 404Human。","404Human was removed."),title(),MessageBoxButtons.OK,MessageBoxIcon.Information);
 }
 static Form window(){
  var f=new Form{Text=say("安裝 404Human","安装 404Human","Install 404Human"),FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,StartPosition=FormStartPosition.CenterScreen,Font=new Font(SystemFonts.MessageBoxFont.FontFamily,10),AutoScaleMode=AutoScaleMode.None};
  f.Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  float s;using(var g=f.CreateGraphics())s=g.DpiX/96f;
  Func<int,int> px=n=>(int)(n*s);
  f.ClientSize=new Size(px(500),px(272));
  Func<Control,int,int,int,int,Control> put=(c,x,y,w,h)=>{c.SetBounds(px(x),px(y),px(w),px(h));f.Controls.Add(c);return c;};
  put(new Label{Text="404Human "+version+say(" 測試版"," 测试版"," beta"),Font=new Font(f.Font.FontFamily,14,FontStyle.Bold)},20,16,460,32);
  put(new Label{Text=say("只為目前的 Windows 使用者安裝，不需要系統管理員權限。","只为当前的 Windows 用户安装，不需要管理员权限。","Installs for the current Windows user. No administrator rights needed.")},20,50,460,24);
  put(new Label{Text=say("安裝位置","安装位置","Folder")},20,84,460,22);
  var where=(TextBox)put(new TextBox{Text=usual()},20,108,350,28);
  var browse=(Button)put(new Button{Text=say("變更…","更改…","Change…")},380,106,100,30);
  var desk=(CheckBox)put(new CheckBox{Text=say("在桌面建立捷徑","在桌面创建快捷方式","Create a desktop shortcut"),Checked=true},20,146,460,26);
  var open=(CheckBox)put(new CheckBox{Text=say("安裝完成後開啟 404Human","安装完成后打开 404Human","Open 404Human when finished"),Checked=true},20,172,460,26);
  var bar=(ProgressBar)put(new ProgressBar{Visible=false},20,228,240,22);
  var go=(Button)put(new Button{Text=say("安裝","安装","Install")},270,222,100,34);
  var no=(Button)put(new Button{Text=say("取消","取消","Cancel"),DialogResult=DialogResult.Cancel},380,222,100,34);
  f.AcceptButton=go;f.CancelButton=no;bool working=false;
  f.FormClosing+=(o,e)=>{if(working)e.Cancel=true;};
  browse.Click+=(o,e)=>{using(var d=new FolderBrowserDialog())if(d.ShowDialog(f)==DialogResult.OK)where.Text=Path.GetFileName(d.SelectedPath).Equals("404Human",StringComparison.OrdinalIgnoreCase)?d.SelectedPath:Path.Combine(d.SelectedPath,"404Human");};
  go.Click+=(o,e)=>{
   string dir=where.Text.Trim();
   if(dir.Length==0||!Path.IsPathRooted(dir)){fail(new Exception(say("請輸入完整的資料夾路徑。","请输入完整的文件夹路径。","Enter a full folder path.")));return;}
   working=true;bar.Visible=true;foreach(Control c in new Control[]{where,browse,desk,open,go,no})c.Enabled=false;
   bool d=desk.Checked;
   var t=new Thread(()=>{
    Exception bad=null;try{install(dir,d,n=>f.BeginInvoke((Action)(()=>bar.Value=n)));}catch(Exception x){bad=x;}
    f.BeginInvoke((Action)(()=>{
     working=false;
     if(bad!=null){if(!(bad is OperationCanceledException))fail(bad);bar.Visible=false;foreach(Control c in new Control[]{where,browse,desk,open,go,no})c.Enabled=true;return;}
     if(open.Checked)Process.Start(new ProcessStartInfo(Path.Combine(Path.GetFullPath(dir),"404Human.exe")){WorkingDirectory=Path.GetFullPath(dir),UseShellExecute=false});
     else MessageBox.Show(f,say("安裝完成，可從開始功能表開啟 404Human。","安装完成，可从开始菜单打开 404Human。","Installed. Open 404Human from the Start menu."),title(),MessageBoxButtons.OK,MessageBoxIcon.Information);
     f.Close();
    }));
   });
   t.SetApartmentState(ApartmentState.STA);t.Start();
  };
  return f;
 }
 static void fail(Exception e){
  if(quiet)Console.Error.WriteLine(e.ToString());else MessageBox.Show(e.Message,title(),MessageBoxButtons.OK,MessageBoxIcon.Error);
 }
 [STAThread] static int Main(string[] args){
  string dir=null,remove=null;bool desktop=true;
  foreach(string a in args){
   if(a=="/quiet")quiet=true;else if(a=="/nodesktop")desktop=false;
   else if(a.StartsWith("/dir="))dir=a.Substring(5);else if(a.StartsWith("/remove="))remove=a.Substring(8);
  }
  SetProcessDPIAware();Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
  try{
   if(Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip")!=null){
    if(quiet)install(dir??usual(),desktop,n=>{});else Application.Run(window());
    return 0;
   }
   if(remove==null){
    // A program cannot delete itself, so a copy in the temporary folder does the work.
    string self=Application.ExecutablePath,copy=Path.Combine(Path.GetTempPath(),"404Human-uninstall-"+Guid.NewGuid().ToString("N")+".exe");
    File.Copy(self,copy);
    var p=Process.Start(new ProcessStartInfo(copy,"\"/remove="+Path.GetDirectoryName(self)+"\""+(quiet?" /quiet":"")){WorkingDirectory=Path.GetTempPath(),UseShellExecute=false});
    return 0;
   }
   uninstall(Path.GetFullPath(remove));return 0;
  }catch(OperationCanceledException){return 2;
  }catch(Exception e){fail(e);return 1;}
 }
}

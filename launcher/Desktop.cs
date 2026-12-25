using System;
using System.IO;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Windows.Forms;
using System.Threading;
using System.Globalization;
[assembly:AssemblyTitle("404Human")]
[assembly:AssemblyVersion("1.13.0.0")]
class Desktop {
 static string app="404Human 1.13.0";
 static string here=AppDomain.CurrentDomain.BaseDirectory;
 // The launcher follows Windows. The page has its own language menu.
 static string say(string hant,string hans,string en){
  string c=CultureInfo.CurrentUICulture.Name;
  if(!c.StartsWith("zh"))return en;
  return c.Contains("Hant")||c.EndsWith("TW")||c.EndsWith("HK")||c.EndsWith("MO")?hant:hans;
 }
 static string path(params string[] parts){return Path.Combine(parts);}
 static void info(string s){MessageBox.Show(s,app,MessageBoxButtons.OK,MessageBoxIcon.Information);}
 static bool yes(string s){return MessageBox.Show(s,app,MessageBoxButtons.YesNo,MessageBoxIcon.Question)==DialogResult.Yes;}
 static string node(){
  string own=path(here,"runtime","node.exe");
  if(File.Exists(own))return own;
  string n=path(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"nodejs","node.exe");
  if(!File.Exists(n))throw new Exception(say("需要安裝 64 位元 Node.js 24 以上版本至 Program Files\\nodejs。","需要安装 64 位 Node.js 24 以上版本至 Program Files\\nodejs。","64-bit Node.js 24 or newer is needed in Program Files\\nodejs."));
  FileVersionInfo v=FileVersionInfo.GetVersionInfo(n);
  if(v.FileMajorPart<24)throw new Exception(say("Node.js 版本過舊，請先升級到 24 以上。","Node.js 版本过旧，请先升级到 24 以上。","Node.js is too old. Update it to 24 or newer."));
  return n;
 }
 static int port(){return 40428;}
 static bool occupied(){
  using(var s=new TcpClient()){try{s.Connect(IPAddress.Loopback,port());return true;}catch(SocketException){return false;}}
 }
 static string data(){
  return path(here,"data");
 }
 static Process run(string args){
  var s=new ProcessStartInfo(node(),args);
  s.WorkingDirectory=here;s.UseShellExecute=false;s.CreateNoWindow=true;
  s.EnvironmentVariables["HUMAN_DATA"]=data();s.EnvironmentVariables["HUMAN_PORT"]=port().ToString();
  return Process.Start(s);
 }
 static void manage(){
  if(occupied())throw new Exception(say("請先在 404Human 右上角「?」停止服務，再開啟資料管理。","请先在 404Human 右上角“?”停止服务，再打开数据管理。","Stop the service first: open ? at the top right of 404Human. Then open Manage again."));
  var mode=MessageBox.Show(say("是：建立本機備份\n否：從備份還原或匯入舊版資料\n取消：離開","是：建立本机备份\n否：从备份还原或导入旧版数据\n取消：离开","Yes: create a local backup\nNo: restore a backup or import data from an older version\nCancel: leave"),app,MessageBoxButtons.YesNoCancel);
  if(mode==DialogResult.Cancel)return;
  string args="maintenance.mjs backup";
  if(mode==DialogResult.No){
   using(var dlg=new OpenFileDialog()){
    dlg.Filter=say("404Human 資料庫|*.db","404Human 数据库|*.db","404Human database|*.db");
    if(dlg.ShowDialog()!=DialogResult.OK||!yes(say("確定匯入此可信任的資料庫？","确定导入此可信任的数据库？","Import this database? Only use one you trust.")+"\n"+dlg.FileName+"\n"+say("原有資料將先備份。","原有数据将先备份。","Your current data is backed up first.")))return;
    args="maintenance.mjs restore \""+dlg.FileName+"\"";
   }
  }
  var proc=run(args);proc.WaitForExit();
  if(proc.ExitCode!=0)throw new Exception(say("作業失敗。請確認服務已停止，並選擇有效的 404Human 備份。","操作失败。请确认服务已停止，并选择有效的 404Human 备份。","That did not work. Check that the service is stopped and that you chose a valid 404Human backup."));
  info(say("完成。資料夾位於 ","完成。文件夹位于 ","Done. The folder is ")+data());
  Process.Start("explorer.exe","\""+data()+"\"");
 }
 static void start(bool headless){
  var url="http://127.0.0.1:"+port();
  if(!occupied())run("server.mjs");
  bool ready=false;
  using(var client=new WebClient()){
   client.Proxy=null;
   for(int i=0;i<80;i++){
    try{var status=client.DownloadString(url+"/status");ready=status.Contains("\"app\":\"404Human\"")&&status.Contains("\"version\":\"1.13.0\"");break;}
    // The service may have been stopping when it looked occupied. Start it again once it is gone.
    catch(WebException){Thread.Sleep(150);if(i%20==10&&!occupied())run("server.mjs");}
   }
  }
  if(!ready)throw new Exception(say("服務未就緒，請檢查舊版服務或本機連接埠。","服务未就绪，请检查旧版服务或本机端口 40428。","The service did not start. Another version may be running, or local port 40428 may be in use."));
  if(headless)return;
  string edge=path(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),"Microsoft","Edge","Application","msedge.exe");
  if(File.Exists(edge))Process.Start(edge,"--app="+url);else Process.Start(url);
 }
 [STAThread] static int Main(string[] args){
  string arg=args.Length==0?"":args[0];
  try{
   if(arg=="--manage")manage();else start(arg=="--headless");
   return 0;
  }catch(Exception e){
   if(arg=="--headless")Console.Error.WriteLine(e.ToString());else MessageBox.Show(e.Message,app,MessageBoxButtons.OK,MessageBoxIcon.Error);
   return 1;
  }
 }
}


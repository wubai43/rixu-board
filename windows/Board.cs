using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

public static class StartBoard {
    public static string Root=AppDomain.CurrentDomain.BaseDirectory;
    public static string Data=Path.Combine(Root,"日序数据");
    public static string Engine=Path.Combine(Path.GetTempPath(),"RixuView-"+Fingerprint(Root));
    static string Fingerprint(string s){
        var b=System.Security.Cryptography.SHA256.Create().ComputeHash(Encoding.UTF8.GetBytes(s.ToUpperInvariant()));
        return BitConverter.ToString(b,0,12).Replace("-","");
    }
    [DllImport("user32.dll")]static extern bool SetProcessDPIAware();
    public static byte[] Bytes(string name){
        using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var output=new MemoryStream()){stream.CopyTo(output);return output.ToArray();}
    }
    static Assembly Resolve(object sender,ResolveEventArgs args){
        string name=new AssemblyName(args.Name).Name;
        if(name!="Microsoft.Web.WebView2.Core"&&name!="Microsoft.Web.WebView2.WinForms")return null;
        return Assembly.Load(Bytes(name+".dll"));
    }
    public static void Fail(string message){
#if TEST
        File.WriteAllText(Path.Combine(Root,"status.txt"),message);
#else
        MessageBox.Show(message,"日序 · 任务看板",MessageBoxButtons.OK,MessageBoxIcon.Warning);
#endif
    }
    [STAThread]static void Main(){
        AppDomain.CurrentDomain.AssemblyResolve+=Resolve;
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool first;
        using(var session=new Mutex(true,@"Local\RixuBoard-"+Fingerprint(Data),out first)){
            if(!first){Fail("看板已在运行，请切换到已打开的窗口。");return;}
            try{
                Directory.CreateDirectory(Data);
                Directory.CreateDirectory(Engine);
                var loader=Path.Combine(Engine,"WebView2Loader.dll");
                var data=Bytes("Loader");
                if(!File.Exists(loader)||!File.ReadAllBytes(loader).SequenceEqual(data)) File.WriteAllBytes(loader,data);
                foreach(string name in new[]{"LICENSE.txt","NOTICE.txt"}){
                    var path=Path.Combine(Data,"WebView2-"+name);
                    if(!File.Exists(path))File.WriteAllBytes(path,Bytes(name));
                }
                RunBoard();
            }catch(Exception x){Fail("无法打开看板。请放在可写入的文件夹，并确认电脑上有 WebView2 运行时。\n"+x.Message);}
        }
    }
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void RunBoard(){Application.Run(new BoardForm());}
}

[ComVisible(true),Guid("92D21FB9-7E01-4E4B-8A5B-CB7D225B6FD2"),InterfaceType(ComInterfaceType.InterfaceIsIDispatch)]
public interface IBoardStore {
    [DispId(1)] string Read();
    [DispId(2)] string Write(string value,bool archive);
    [DispId(3)] string History();
    [DispId(4)] string Previous(string id);
}
[ComVisible(true),ClassInterface(ClassInterfaceType.None),ComDefaultInterface(typeof(IBoardStore))]
public class BoardStore:IBoardStore {
    readonly string db=Path.Combine(StartBoard.Data,"看板.json");
    readonly string hist=Path.Combine(StartBoard.Data,"历史版本");
    readonly string last=Path.Combine(StartBoard.Data,"上次保存.json");
    readonly UTF8Encoding utf=new UTF8Encoding(false,true);
    string[] Files(){
        if(!Directory.Exists(hist))return new string[0];
        return Directory.GetFiles(hist,"snapshot-*.json").Where(x=>System.Text.RegularExpressions.Regex.IsMatch(Path.GetFileName(x),@"^snapshot-\d{17}\.json$")).OrderByDescending(x=>x,StringComparer.Ordinal).ToArray();
    }
    public string Read(){
        if(File.Exists(db)){var s=File.ReadAllText(db,utf);return s.Length>0?s:" ";}
        if(File.Exists(last)||Files().Length>0)throw new InvalidDataException("缺少主文件");
        return "";
    }
    internal void Checkpoint(){
        try{
            if(!File.Exists(db))return;
            var files=Files();
            if(files.Length>0&&File.ReadAllBytes(db).SequenceEqual(File.ReadAllBytes(files[0])))return;
            Directory.CreateDirectory(hist);
            string path=Path.Combine(hist,"snapshot-"+DateTime.Now.ToString("yyyyMMddHHmmssfff")+".json");
            File.Copy(db,path,false);File.SetLastWriteTimeUtc(path,DateTime.UtcNow);
            foreach(var old in files.Skip(59))try{File.Delete(old);}catch{}
        }catch{}
    }
    public string Write(string value,bool archive){
        try{
            if(String.IsNullOrWhiteSpace(value)||utf.GetByteCount(value)>25000000)return "文件过大";
            string tmp=db+".new";
            if(File.Exists(db)){
                Directory.CreateDirectory(hist);
                string[] files=Files();
                if(archive||files.Length==0||DateTime.UtcNow-File.GetLastWriteTimeUtc(files[0])>=TimeSpan.FromMinutes(30)){
                    string snap=Path.Combine(hist,"snapshot-"+DateTime.Now.ToString("yyyyMMddHHmmssfff")+".json");
                    File.Copy(db,snap,false);File.SetLastWriteTimeUtc(snap,DateTime.UtcNow);
                    foreach(var old in files.Skip(59))try{File.Delete(old);}catch{}
                }
            }
            byte[] contents=utf.GetBytes(value);
            using(var fs=new FileStream(tmp,FileMode.Create,FileAccess.Write,FileShare.None)){
                fs.Write(contents,0,contents.Length);fs.Flush(true);
            }
            if(File.Exists(db))File.Replace(tmp,db,last,true);
            else File.Move(tmp,db);
            return "";
        }catch(Exception e){return e.Message;}
    }
    public string History(){
        var result=new System.Collections.Generic.List<object>();
        if(File.Exists(last))result.Add(new {id="last",label="上一次保存 · "+File.GetLastWriteTime(last).ToString("MM-dd HH:mm:ss")});
        foreach(string path in Files()){
            var id=Path.GetFileName(path);
            result.Add(new {id=id,label=File.GetLastWriteTime(path).ToString("yyyy-MM-dd HH:mm:ss")});
        }
        return new JavaScriptSerializer().Serialize(result);
    }
    public string Previous(string id){
        string path=id=="last"?last:Files().First(x=>Path.GetFileName(x)==id);
        return File.ReadAllText(path,utf);
    }
}

class BoardForm:Form {
    WebView2 view=new WebView2();
    readonly BoardStore store=new BoardStore();
    const string Url="https://rixu.invalid/";
    bool ready,allowClose,closing;
    public BoardForm(){
        Text="日序 · 任务看板";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen; BackColor=Color.White;
        var area=Screen.PrimaryScreen.WorkingArea;
        ClientSize=new Size(Math.Min(area.Width-35,1450),Math.Min(area.Height-80,930));
        MinimumSize=new Size(640,450);
        view.Dock=DockStyle.Fill;Controls.Add(view);
#if TEST
        ShowInTaskbar=false;Opacity=0;
#endif
        Shown+=Boot;
        FormClosing+=OnClosingBoard;
    }
    async void Boot(object sender,EventArgs args){
        try{
            CoreWebView2Environment.SetLoaderDllFolderPath(StartBoard.Engine);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(StartBoard.Engine,"Profile"));
            await view.EnsureCoreWebView2Async(env);
            var core=view.CoreWebView2;
            var document=StartBoard.Bytes("Screen");
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsZoomControlEnabled=true;
            core.Settings.IsPasswordAutosaveEnabled=false;
            core.Settings.IsGeneralAutofillEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.AddHostObjectToScript("rixu",store);
            core.WebMessageReceived+=(s,e)=>{
                if(e.Source!=Url)return;
                string data=e.TryGetWebMessageAsString();
                if(data==null||!data.StartsWith("{\"format\":\"rixu\","))return;
                BeginInvoke((Action)(()=>{
                    try{
                        using(var picker=new SaveFileDialog()){
                            picker.Title="导出日序备份";picker.FileName="日序备份-"+DateTime.Now.ToString("yyyy-MM-dd-HHmmss")+".json";
                            picker.Filter="日序备份 (*.json)|*.json";picker.DefaultExt="json";
                            if(picker.ShowDialog(this)!=DialogResult.OK)return;
                            if(Path.GetFullPath(picker.FileName).StartsWith(StartBoard.Data+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)){
                                StartBoard.Fail("请把备份导出到「日序数据」之外，以免覆盖自动存档。");return;
                            }
                            File.WriteAllText(picker.FileName,data,new UTF8Encoding(false));
                        }
                    }catch(Exception x){StartBoard.Fail("导出失败。"+x.Message);}
                }));
            };
            core.NewWindowRequested+=(s,e)=>e.Handled=true;
            core.NavigationStarting+=(s,e)=>{if(e.Uri!=Url)e.Cancel=true;};
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(s,e)=>{
                if(e.Request.Uri==Url)
                    e.Response=env.CreateWebResourceResponse(new MemoryStream(document),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nContent-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; frame-src 'none'; base-uri 'none'; form-action 'none'");
                else if(!e.Request.Uri.StartsWith("blob:"))
                    e.Response=env.CreateWebResourceResponse(null,404,"Not found","");
            };
            core.NavigationCompleted+=async(s,e)=>{
                try{
                    if(!e.IsSuccess)throw new Exception(e.WebErrorStatus.ToString());
                    string status=await core.ExecuteScriptAsync("typeof save==='function' && !!document.querySelector('.row')");
                    if(status!="true")throw new Exception("看板页面未加载成功。");
                    ready=true;
#if TEST
                    await TestBoard();
#endif
                }catch(Exception ex){StartBoard.Fail(ex.ToString());allowClose=true;Close();}
            };
            core.Navigate(Url);
        }catch(Exception ex){StartBoard.Fail(ex.ToString());allowClose=true;Close();}
    }
    async void OnClosingBoard(object sender,FormClosingEventArgs e){
        if(!ready||allowClose)return;
        e.Cancel=true;
        if(closing)return;
        closing=true;
        bool ok=false;
        try{
            string res=await view.CoreWebView2.ExecuteScriptAsync("(function(){document.activeElement.blur();return loadError ? 'paused' : save()})()");
            ok=res=="true"||res=="\"paused\"";if(res=="true")store.Checkpoint();
        }catch{}
        if(ok||MessageBox.Show("未能确认所有修改已保存。建议先取消关闭，再导出备份。仍要关闭吗？","保存异常",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)==DialogResult.Yes){
            allowClose=true;Close();
        }
        closing=false;
    }
#if TEST
    async System.Threading.Tasks.Task TestBoard(){
        var script=File.ReadAllText(Path.Combine(StartBoard.Root,"test.js"));
        var reply=await view.CoreWebView2.ExecuteScriptAsync(script);
        File.WriteAllText(Path.Combine(StartBoard.Root,"status.txt"),reply);
        BeginInvoke((Action)(()=>Close()));
    }
#endif
}
<p align="center">
  <img src="docs/hero.png" width="100%" alt="日序 Rixu Board · 拖动安排日程，逐日记录进展">
</p>

<p align="center">
  <strong>日序是一张可拖拽的任务表。</strong>横向看日期，纵向排优先级，每天的进展直接写进格子里。<br>
  无需注册，离线可用，自动保存到本机。
</p>

<p align="center">
  <a href="https://github.com/wubai43/rixu-board/releases/download/v1.0.0/Rixu-1.0.0-win-x64.exe"><img src="docs/windows.png" alt="下载 Windows 64 位桌面版 EXE" width="148"></a>&nbsp;&nbsp;
  <a href="https://github.com/wubai43/rixu-board/releases/download/v1.0.0/Rixu-1.0.0.html"><img src="docs/offline.png" alt="下载离线网页版 HTML" width="148"></a>
</p>

<p align="center">
  <a href="https://github.com/wubai43/rixu-board/releases/latest">版本与校验值</a> ·
  <a href="docs/guide.md">使用指南</a> ·
  <a href="https://github.com/wubai43/rixu-board/issues">反馈与建议</a> ·
  <a href="LICENSE">MIT 许可</a>
</p>

![日序的一周排期示例，展示海报设计、摊位地图和市集短片等任务的逐日安排](docs/preview.png)

## 试着排一个三天的任务

双击周一的空白格，新建「海报」。把右边缘拖到周三，依次填入「选主视觉」「画初稿」「送印」。前两天做完后分别打勾，任务进度就会显示 **2 / 3**。空白日期不计入进度。

![操作演示，用鼠标将海报任务从一天拉到三天，填写每日安排并完成其中两项](docs/demo.gif)

| 想做什么 | 在看板里这样操作 |
| --- | --- |
| 调整排期 | 拖标题整体平移，拖两端改变起止日期。缩短时如果会删掉记录，看板会先请你确认。 |
| 把急事排到前面 | 拖到目标行中间，预览哪些任务会向下挪。拖到行间可以单独插入一行。 |
| 让一屏放下更多任务 | 日期不冲突的任务可以共用一行。开启「自动向上补空」，有空位时任务会自动上移。 |
| 记一条随时能看到的提醒 | 直接写在顶部「注意事项」里。切换日期后依然可见，长文可以展开编辑。 |

拖动时按 <kbd>Esc</kbd> 取消。松手后想改回来，按 <kbd>Ctrl</kbd> + <kbd>Z</kbd> 即可撤销整次移动。

## 选择适合你的版本

| 版本 | 打开方式 | 数据存在哪里 |
| --- | --- | --- |
| **Windows x64** | 将 EXE 放在可写入的文件夹内，双击运行。需要 Microsoft Edge WebView2 运行时。 | 程序旁的 `日序数据` 文件夹，最多保留 60 份历史快照。 |
| **离线网页版** | 下载 HTML 文件，用浏览器直接打开。 | 当前浏览器的本地存储。请用同一浏览器打开原文件。 |

**换电脑或切换版本前，先导出备份。** 两个版本不会自动同步。点击左上角的保存状态，选择「导出备份」，再到新看板「导入备份」。导入会替换当前看板的任务、注意事项和设置。

Windows v1.0.0 尚未签名，系统可能提示发布者未知。可在[发布页](https://github.com/wubai43/rixu-board/releases/tag/v1.0.0)核对 SHA-256。

## 隐私与移除

日序不会主动上传任务、注意事项或备份，也没有广告或使用统计。浏览器、系统和 [Microsoft Edge WebView2](https://privacy.microsoft.com/zh-cn/privacystatement) 的更新与诊断由各自的设置控制。

移除前先导出需要保留的记录。桌面版关闭后可直接删除 EXE，保留「日序数据」即可保留任务和历史备份。网页版可删除 HTML 文件，并按需清理浏览器中对应的本地存储。

## 开发与反馈

欢迎在 [Issues](https://github.com/wubai43/rixu-board/issues) 提交建议或报告问题。请注明使用的版本和复现步骤，截图时记得遮住个人记录。

[本地构建](docs/guide.md#构建桌面版) · [浏览器测试](docs/guide.md#运行浏览器测试) · [自动构建记录](https://github.com/wubai43/rixu-board/actions/workflows/windows.yml)

项目自有代码采用 [MIT 许可证](LICENSE)。桌面版随附 WebView2 SDK 组件的许可和声明。

## Code signing policy

当前发行版未使用 SignPath 签名。若后续版本获批并使用该服务，将在发布说明中注明 “Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/)”。

- **作者、代码审查和签名审批**　[@wubai43](https://github.com/wubai43) 维护项目，审查外部贡献并逐次批准正式签名请求。参与者须在 GitHub 和 SignPath 上开启多因素认证。
- **构建与核验**　GitHub Actions 从 main 分支测试和构建。仅对日序的 Windows EXE 请求签名，签名后校验发布者、产品名和版本，发布前核对提交和文件哈希。详见[签名配置](docs/signing.md)。

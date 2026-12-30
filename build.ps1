# Build with the .NET Framework compiler included on Windows 10/11 x64.
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $version = '1.0.2903.40'
    $digest = 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'
    $url = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg"
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (!(Test-Path -LiteralPath $compiler)) { throw 'Missing .NET Framework x64 compiler.' }
    New-Item -ItemType Directory -Force -Path 'build','dist' | Out-Null
    $appVersion = (Get-Content -Raw -Encoding UTF8 -LiteralPath 'package.json' | ConvertFrom-Json).version
    if ($appVersion -notmatch '^\d+\.\d+\.\d+$') { throw 'Expected a numeric major.minor.patch version.' }
    $fileVersion = "$appVersion.0"
    @"
using System.Reflection;
[assembly: AssemblyTitle("日序任务看板")]
[assembly: AssemblyProduct("Rixu Board")]
[assembly: AssemblyCompany("wubai43")]
[assembly: AssemblyVersion("$fileVersion")]
[assembly: AssemblyFileVersion("$fileVersion")]
[assembly: AssemblyInformationalVersion("$fileVersion")]
"@ | Set-Content -Encoding UTF8 -LiteralPath 'build\Version.cs'
    $archive = "build\WebView2-$version.zip"
    if (!(Test-Path -LiteralPath $archive) -or (Get-FileHash $archive).Hash -ne $digest) {
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $archive
    }
    if ((Get-FileHash $archive).Hash -ne $digest) { throw 'WebView2 package checksum mismatch.' }
    Expand-Archive -LiteralPath $archive -DestinationPath 'build\wv' -Force
    $lib = 'build\wv\lib\net462\Microsoft.Web.WebView2'
    $options = @(
        '/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001',
        '/win32icon:windows\rixu.ico','/out:dist\日序看板.exe',
        '/r:System.Web.Extensions.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll',
        "/r:$lib.Core.dll","/r:$lib.WinForms.dll",
        "/resource:$lib.Core.dll,Microsoft.Web.WebView2.Core.dll",
        "/resource:$lib.WinForms.dll,Microsoft.Web.WebView2.WinForms.dll",
        '/resource:build\wv\runtimes\win-x64\native\WebView2Loader.dll,Loader',
        '/resource:build\wv\LICENSE.txt,LICENSE.txt',
        '/resource:build\wv\NOTICE.txt,NOTICE.txt',
        '/resource:LICENSE,Rixu-LICENSE.txt',
        '/resource:index.html,Screen'
    )
    & $compiler @options 'windows\Board.cs' 'build\Version.cs'
    if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
    $info = (Get-Item -LiteralPath 'dist\日序看板.exe').VersionInfo
    if ($info.ProductName -cne 'Rixu Board' -or $info.ProductVersion -cne $fileVersion -or $info.FileVersion -cne $fileVersion) {
        throw 'Unexpected product or version metadata.'
    }
    Write-Output (Resolve-Path -LiteralPath 'dist\日序看板.exe').Path
} finally {
    Pop-Location
}

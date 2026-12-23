param([switch]$StartAtSignIn)

$ErrorActionPreference = 'Stop'
$app = Join-Path $env:LOCALAPPDATA 'PillKnows\App'
$exe = Join-Path $app 'PillKnows.exe'
$menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'PillKnows.lnk'
$startup = Join-Path ([Environment]::GetFolderPath('Startup')) 'PillKnows alarms.lnk'
$shell = New-Object -ComObject WScript.Shell
function Set-PillKnowsShortcut([string]$Path, [string]$Options) {
    $shortcut = $shell.CreateShortcut($Path)
    if ((Test-Path -LiteralPath $Path) -and $shortcut.TargetPath -ne $exe) {
        throw "Existing shortcut belongs to another application: $Path"
    }
    $shortcut.TargetPath = $exe
    $shortcut.Arguments = $Options
    $shortcut.WorkingDirectory = $app
    $shortcut.Description = 'PillKnows for Windows'
    $shortcut.Save()
    $check = $shell.CreateShortcut($Path)
    if ($check.TargetPath -ne $exe -or $check.Arguments -ne $Options) { throw "Check failed: $Path" }
    Write-Output "Checked $Path"
}

if (Get-Process -Name PillKnows -ErrorAction SilentlyContinue) {
    throw 'Exit PillKnows from the Windows tray before installing or updating.'
}
dotnet publish (Join-Path $PSScriptRoot 'PillKnows.csproj') -c Release -o $app --nologo
if ($LASTEXITCODE -ne 0) { throw 'Could not publish the Windows app.' }
$check = Start-Process -FilePath $exe -ArgumentList '--check' -WindowStyle Hidden -Wait -PassThru
if ($check.ExitCode -ne 0) { throw 'Installed alarm logic checks failed.' }
Set-PillKnowsShortcut $menu ''
if ($StartAtSignIn) { Set-PillKnowsShortcut $startup '--tray' }
$helper = Start-Process -FilePath $exe -ArgumentList '--tray' -WindowStyle Hidden -PassThru
for ($i = 0; $i -lt 20; $i++) {
    if ($helper.HasExited) { throw 'PillKnows stopped during startup.' }
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:18787/' -TimeoutSec 2
        if ($response.Content.Contains('pillknows-windows')) {
            Write-Output "PillKnows running on this PC, process $($helper.Id)"
            return
        }
    } catch { Start-Sleep -Milliseconds 500 }
}
throw 'The installed app is not responding.'

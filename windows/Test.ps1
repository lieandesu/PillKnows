$ErrorActionPreference = 'Stop'
$build = Join-Path $PSScriptRoot 'bin\Release\net10.0-windows'
$exe = Join-Path $build 'PillKnows.exe'
$check = Start-Process -FilePath $exe -ArgumentList '--check' -WindowStyle Hidden -Wait -PassThru
if ($check.ExitCode -ne 0) { throw 'Alarm logic checks failed' }
Write-Output 'Alarm logic and persistence checks passed'
$data = Join-Path $build 'test-data'
if (Test-Path -LiteralPath $data) {
    foreach ($name in @('rang.txt','alarms.json')) {
        $file = Join-Path $data $name
        if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
    }
}
$instance = Start-Process -FilePath $exe -ArgumentList '--test' -WindowStyle Hidden -PassThru
try {
    for ($i = 0; $i -lt 60; $i++) {
        if ($instance.HasExited) { throw 'Test helper failed to start' }
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:18788/' -TimeoutSec 2
            if ($response.Content.Contains('pillknows-windows')) { break }
        } catch { Start-Sleep -Milliseconds 400 }
    }
    if ($i -eq 60) { throw 'Test page unavailable' }
    node (Join-Path $PSScriptRoot '..\frontend\windows.test.mjs') $data
    if ($LASTEXITCODE -ne 0) { throw 'Windows browser test failed' }
} finally {
    if (!$instance.HasExited) { Stop-Process -InputObject $instance }
}

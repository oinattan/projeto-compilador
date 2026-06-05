$logs = Join-Path $PSScriptRoot 'logs'
if (-not (Test-Path $logs)) { New-Item -ItemType Directory -Path $logs | Out-Null }

$tests = @("tests\programa.src","tests\erro_semantico.src","tests\erro_sintatico.src","tests\erro_lexico.src")
foreach ($t in $tests) {
    Write-Output "Running $t"
    $name = [System.IO.Path]::GetFileNameWithoutExtension($t)
    $out = Join-Path $logs ("$name.log")
    & "$PSScriptRoot\compilador.exe" $t *> $out
    Write-Output "Saved $out"
}

Write-Output "All tests complete. Logs: $logs"
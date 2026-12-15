param(
  [ValidateSet('auto', 'chrome', 'edge')]
  [string]$Browser = 'auto',
  [int]$Port = 5179,
  [string]$YowaspDir = '',
  [string]$PyodideDir = '',
  [string]$JavaDir = ''
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $nodeCommand) { throw 'Node.js is not on PATH. This script does not install software.' }

$browserCandidates = @()
if ($Browser -eq 'auto' -or $Browser -eq 'chrome') {
  $chromeCommand = Get-Command chrome.exe -ErrorAction SilentlyContinue
  if ($chromeCommand) { $browserCandidates += $chromeCommand.Source }
  $browserCandidates += @(
    (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
    (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
  )
}
if ($Browser -eq 'auto' -or $Browser -eq 'edge') {
  $edgeCommand = Get-Command msedge.exe -ErrorAction SilentlyContinue
  if ($edgeCommand) { $browserCandidates += $edgeCommand.Source }
  $browserCandidates += @(
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe')
  )
}
$browserPath = $null
foreach ($candidate in $browserCandidates) {
  if ($candidate -and (Test-Path -LiteralPath $candidate -PathType Leaf)) { $browserPath = $candidate; break }
}
if (-not $browserPath) { throw 'No installed Chrome or Edge executable was found. No browser was installed.' }

$harness = Join-Path $repoRoot 'scripts\runtime-browser-acceptance.mjs'
if (-not (Test-Path -LiteralPath $harness -PathType Leaf)) { throw "Browser harness not found: $harness" }
$harnessArgs = @($harness, '--browser-path', $browserPath, '--port', "$Port")
if ($YowaspDir) {
  $harnessArgs += @('--yowasp-dir', $YowaspDir)
}
if ($PyodideDir) {
  $harnessArgs += @('--pyodide-dir', $PyodideDir)
}
if ($JavaDir) {
  $harnessArgs += @('--java-dir', $JavaDir)
}
& $nodeCommand.Source @harnessArgs
exit $LASTEXITCODE

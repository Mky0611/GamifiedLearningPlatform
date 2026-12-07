param(
  [int]$Port = 18090
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path ".").Path
$OutRoot = Join-Path $RepoRoot "qa-reports/p5-christmas-pixel-festival/2026-12-05"
$LogDir = Join-Path $OutRoot "logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
$sqlDllDir = "$env:APPDATA\JetBrains\IntelliJIdea2025.2\jdbc-drivers\SQL Server\13.2.1\com\microsoft\sqlserver\mssql-jdbc_auth\13.2.1.x64"
$env:PATH = "C:\Program Files\Java\jdk-21\bin;$sqlDllDir;$env:PATH"
$env:SPRING_PROFILES_ACTIVE = 'dev'
$env:SPRING_DATASOURCE_URL = 'jdbc:sqlserver://localhost:1433;databaseName=GamifiedLearningPlatform_P6_Test;integratedSecurity=true;encrypt=false;trustServerCertificate=true'
$env:APP_ALLOW_NON_TEST_DB = 'false'
$env:APP_JWT_SECRET = ([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N'))

$mvnCmd = 'C:\Program Files\JetBrains\IntelliJ IDEA 2025.2.1\plugins\maven\lib\maven3\bin\mvn.cmd'
$stdoutLog = Join-Path $LogDir "boot_p5_stdout.log"
$stderrLog = Join-Path $LogDir "boot_p5_stderr.log"

$boot = Start-Process -FilePath $mvnCmd `
  -ArgumentList @("-o", "spring-boot:run", "-Dspring-boot.run.arguments=--server.port=$Port") `
  -WorkingDirectory $RepoRoot `
  -RedirectStandardOutput $stdoutLog `
  -RedirectStandardError $stderrLog `
  -PassThru -NoNewWindow

$env:QA_BASE_URL = "http://127.0.0.1:$Port"
$env:QA_STATE_FILE = Join-Path $env:TEMP "glp_p5_qa_state.json"

try {
  $deadline = (Get-Date).AddSeconds(75)
  $ready = $false
  while ((Get-Date) -lt $deadline) {
    if ($boot.HasExited) { throw "Spring Boot exited prematurely ($($boot.ExitCode))" }
    try {
      $resp = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 2
      if ($resp.success -eq $true -or $resp.status -eq 'UP' -or $resp.data) { $ready = $true; break }
    } catch {}
    Start-Sleep -Milliseconds 800
  }
  if (-not $ready) { throw "Spring Boot timed out on port $Port" }

  $logText = Get-Content $stdoutLog -Raw -ErrorAction SilentlyContinue
  if ($logText -notmatch "GamifiedLearningPlatform_P6_Test") {
    throw "ABORT: Boot log did not confirm GamifiedLearningPlatform_P6_Test!"
  }
  Write-Host "Spring Boot PID=$($boot.Id) ready on port $Port -> GamifiedLearningPlatform_P6_Test confirmed."

  & node (Join-Path $OutRoot "verify_p5_browser.mjs")
  $qaExit = $LASTEXITCODE

  if (Test-Path $env:QA_STATE_FILE) {
    $state = Get-Content $env:QA_STATE_FILE -Raw | ConvertFrom-Json
    $uId = [int64]$state.userId
    Write-Host "=== SQL DB VERIFICATION ON GamifiedLearningPlatform_P6_Test (user_id=$uId) ==="
    & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT DB_NAME() AS active_db" -b
    & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT user_id, username, status, xp_total, level_current, coins FROM dbo.users WHERE user_id = $uId" -b
    & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT TOP 5 reward_transaction_id, source_type, xp_delta, coin_delta FROM dbo.reward_transactions WHERE user_id = $uId ORDER BY reward_transaction_id DESC" -b
    & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT TOP 5 r.raid_session_id, r.stage_id, r.play_mode, r.hero_code, r.mana_value FROM dbo.raid_sessions r JOIN dbo.game_sessions g ON r.game_session_id = g.game_session_id WHERE g.user_id = $uId ORDER BY r.raid_session_id DESC" -b
    & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT COUNT(*) AS p6_active_stages FROM dbo.stages WHERE status = 'ACTIVE'" -b
    & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT COUNT(*) AS orig_active_stages FROM GamifiedLearningPlatform.dbo.stages WHERE status = 'ACTIVE'" -b
  }

  if ($qaExit -ne 0) { throw "verify_p5_browser.mjs exited with code $qaExit" }
}
finally {
  if ($boot -and -not $boot.HasExited) {
    & taskkill /PID $boot.Id /T /F | Out-Null
  }
  Remove-Item -Path $env:QA_STATE_FILE -Force -ErrorAction SilentlyContinue
}

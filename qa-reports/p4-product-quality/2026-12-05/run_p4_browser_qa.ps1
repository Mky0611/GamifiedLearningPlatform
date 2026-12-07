param(
  [int]$Port = 18090
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path ".").Path
$OutRoot = Join-Path $RepoRoot "qa-reports/p4-product-quality/2026-12-05"
$LogDir = Join-Path $OutRoot "logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
$sqlDllDir = "$env:APPDATA\JetBrains\IntelliJIdea2025.2\jdbc-drivers\SQL Server\13.2.1\com\microsoft\sqlserver\mssql-jdbc_auth\13.2.1.x64"
$env:PATH = "C:\Program Files\Java\jdk-21\bin;$sqlDllDir;$env:PATH"
$env:SPRING_PROFILES_ACTIVE = 'dev'
$env:SPRING_DATASOURCE_URL = 'jdbc:sqlserver://localhost:1433;databaseName=GamifiedLearningPlatform_P6_Test;integratedSecurity=true;encrypt=false;trustServerCertificate=true'
$env:APP_ALLOW_NON_TEST_DB = 'false'
# Shared ephemeral secret across Boot #1 and Boot #2 so DB revocation persistence is genuinely verified
$env:APP_JWT_SECRET = ([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N'))

$mvnCmd = 'C:\Program Files\JetBrains\IntelliJ IDEA 2025.2.1\plugins\maven\lib\maven3\bin\mvn.cmd'

function Start-Boot([string]$InstanceLabel) {
  $stdoutLog = Join-Path $LogDir "boot_${InstanceLabel}_stdout.log"
  $stderrLog = Join-Path $LogDir "boot_${InstanceLabel}_stderr.log"
  $p = Start-Process -FilePath $mvnCmd `
    -ArgumentList @("-o", "spring-boot:run", "-Dspring-boot.run.arguments=--server.port=$Port") `
    -WorkingDirectory $RepoRoot `
    -RedirectStandardOutput $stdoutLog `
    -RedirectStandardError $stderrLog `
    -PassThru -NoNewWindow
  $deadline = (Get-Date).AddSeconds(75)
  $ready = $false
  while ((Get-Date) -lt $deadline) {
    if ($p.HasExited) { throw "Boot $InstanceLabel exited prematurely ($($p.ExitCode))" }
    try {
      $resp = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 2
      if ($resp.success -eq $true -or $resp.status -eq 'UP' -or $resp.data) { $ready = $true; break }
    } catch {}
    Start-Sleep -Milliseconds 800
  }
  if (-not $ready) { throw "Boot $InstanceLabel timed out" }
  $logText = Get-Content $stdoutLog -Raw -ErrorAction SilentlyContinue
  if ($logText -notmatch "GamifiedLearningPlatform_P6_Test") {
    & taskkill /PID $p.Id /T /F | Out-Null
    throw "ABORT: Boot $InstanceLabel did not confirm GamifiedLearningPlatform_P6_Test!"
  }
  Write-Host "Spring Boot [$InstanceLabel] PID=$($p.Id) ready on port $Port -> GamifiedLearningPlatform_P6_Test confirmed."
  return $p
}

$env:QA_BASE_URL = "http://127.0.0.1:$Port"
$env:QA_STATE_FILE = Join-Path $env:TEMP "glp_p4_qa_state.json"
$boot1 = $null
$boot2 = $null

try {
  $boot1 = Start-Boot "run1"
  & node (Join-Path $OutRoot "verify_p4_browser.mjs") --phase=1
  if ($LASTEXITCODE -ne 0) { throw "P4 Browser Phase 1 failed with exit code $LASTEXITCODE" }
}
finally {
  if ($boot1 -and -not $boot1.HasExited) {
    & taskkill /PID $boot1.Id /T /F | Out-Null
    Start-Sleep -Seconds 2
  }
}

$state = Get-Content $env:QA_STATE_FILE -Raw | ConvertFrom-Json
$banId = [int64]$state.user2Ban.userId
$u1Id = [int64]$state.user1.userId

# Set user2 to BANNED in P6_Test & verify persisted revoked JWT row for user1
& sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "UPDATE dbo.users SET status = 'BANNED' WHERE user_id = $banId" -b | Out-Null
& sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT user_id, reason FROM dbo.revoked_jwt_tokens WHERE user_id = $u1Id" -b

try {
  $boot2 = Start-Boot "run2"
  & node (Join-Path $OutRoot "verify_p4_browser.mjs") --phase=2
  $phase2Exit = $LASTEXITCODE

  Write-Host "=== SQL DB VERIFICATION ON GamifiedLearningPlatform_P6_Test ==="
  & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT DB_NAME() AS active_db" -b
  & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT user_id, username, status, xp_total, level_current, coins FROM dbo.users WHERE user_id IN ($u1Id, $banId)" -b
  & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT COUNT(*) AS revoked_rows FROM dbo.revoked_jwt_tokens WHERE user_id = $u1Id" -b
  & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT TOP 10 reward_transaction_id, user_id, source_type, source_id, xp_delta, coin_delta, description FROM dbo.reward_transactions WHERE user_id = $u1Id ORDER BY reward_transaction_id DESC" -b
  & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT TOP 5 r.raid_session_id, r.stage_id, r.play_mode, r.hero_code, r.mana_value, r.boss_hp_remaining, r.boss_shield_remaining FROM dbo.raid_sessions r JOIN dbo.game_sessions g ON r.game_session_id = g.game_session_id WHERE g.user_id = $u1Id ORDER BY r.raid_session_id DESC" -b
  & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT TOP 10 s.skill_cast_event_id, s.skill_code, s.mana_cost, s.damage_dealt, s.heal_value FROM dbo.skill_cast_events s JOIN dbo.raid_sessions r ON s.raid_session_id = r.raid_session_id JOIN dbo.game_sessions g ON r.game_session_id = g.game_session_id WHERE g.user_id = $u1Id ORDER BY s.skill_cast_event_id DESC" -b
  & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT COUNT(*) AS active_stages FROM dbo.stages WHERE status = 'ACTIVE'" -b
  & sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test -f 65001 -Q "SELECT COUNT(*) AS orig_active_stages FROM GamifiedLearningPlatform.dbo.stages WHERE status = 'ACTIVE'" -b

  if ($phase2Exit -ne 0) { throw "P4 Browser Phase 2 exited with code $phase2Exit" }
}
finally {
  if ($boot2 -and -not $boot2.HasExited) {
    & taskkill /PID $boot2.Id /T /F | Out-Null
  }
  Remove-Item -Path $env:QA_STATE_FILE -Force -ErrorAction SilentlyContinue
}

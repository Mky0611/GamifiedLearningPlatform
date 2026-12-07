param(
  [string]$ScriptPath = "qa-reports/full-product-audit/2026-12-04/run_full_audit.mjs",
  [int]$Port = 18090
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path ".").Path
$LogDir = Join-Path $RepoRoot "qa-reports/full-product-audit/2026-12-04/console-logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
$sqlDllDir = "$env:APPDATA\JetBrains\IntelliJIdea2025.2\jdbc-drivers\SQL Server\13.2.1\com\microsoft\sqlserver\mssql-jdbc_auth\13.2.1.x64"
$env:PATH = "C:\Program Files\Java\jdk-21\bin;$sqlDllDir;$env:PATH"
$env:SPRING_PROFILES_ACTIVE = 'dev'
$env:SPRING_DATASOURCE_URL = 'jdbc:sqlserver://localhost:1433;databaseName=GamifiedLearningPlatform_P6_Test;integratedSecurity=true;encrypt=false;trustServerCertificate=true'
$env:APP_ALLOW_NON_TEST_DB = 'false'
$env:APP_SECURITY_JWT_SECRET = ([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N'))

$mvnCmd = 'C:\Program Files\JetBrains\IntelliJ IDEA 2025.2.1\plugins\maven\lib\maven3\bin\mvn.cmd'
$stdoutLog = Join-Path $LogDir "backend_stdout.log"
$stderrLog = Join-Path $LogDir "backend_stderr.log"

$proc = Start-Process -FilePath $mvnCmd `
  -ArgumentList @("-o", "spring-boot:run", "-Dspring-boot.run.arguments=--server.port=$Port") `
  -WorkingDirectory $RepoRoot `
  -RedirectStandardOutput $stdoutLog `
  -RedirectStandardError $stderrLog `
  -PassThru -NoNewWindow

Write-Host "Started Spring Boot launcher PID=$($proc.Id) on port $Port -> verifying P6_Test..."
try {
  $ready = $false
  $deadline = (Get-Date).AddSeconds(65)
  while ((Get-Date) -lt $deadline) {
    if ($proc.HasExited) {
      throw "Spring Boot exited prematurely with code $($proc.ExitCode). Check $stdoutLog / $stderrLog"
    }
    try {
      $resp = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 2
      if ($resp.success -eq $true -or $resp.status -eq 'UP' -or $resp.data) {
        $ready = $true
        break
      }
    } catch {}
    Start-Sleep -Milliseconds 800
  }
  if (-not $ready) { throw "Timed out waiting for Spring Boot health on port $Port" }

  # Verify DB_NAME in stdout log
  $logText = Get-Content $stdoutLog -Raw -ErrorAction SilentlyContinue
  if ($logText -notmatch "GamifiedLearningPlatform_P6_Test") {
    throw "ABORT: Spring Boot startup log did not confirm GamifiedLearningPlatform_P6_Test!"
  }
  Write-Host "Spring Boot ready on http://127.0.0.1:$Port (confirmed GamifiedLearningPlatform_P6_Test). Running $ScriptPath..."

  $env:QA_BASE_URL = "http://127.0.0.1:$Port"
  & node $ScriptPath
  $nodeExit = $LASTEXITCODE
  Write-Host "Audit runner exited with code $nodeExit"
  exit $nodeExit
}
finally {
  Write-Host "Stopping Spring Boot PID=$($proc.Id)..."
  try {
    & taskkill /PID $proc.Id /T /F | Out-Null
  } catch {}
}

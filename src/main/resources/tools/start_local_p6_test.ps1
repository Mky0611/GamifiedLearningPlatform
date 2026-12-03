param(
    [int]$Port = 8080
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")
Set-Location $RepoRoot

if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
    if (Test-Path "C:\Program Files\Java\jdk-21\bin\java.exe") {
        $env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
    }
}

$env:SERVER_PORT = "$Port"
$env:SPRING_PROFILES_ACTIVE = "dev"

if (-not $env:SPRING_DATASOURCE_URL) {
    if ($env:SPRING_DATASOURCE_PASSWORD) {
        $env:SPRING_DATASOURCE_URL = "jdbc:sqlserver://localhost:1433;databaseName=GamifiedLearningPlatform_P6_Test;encrypt=false;trustServerCertificate=true"
    } else {
        $env:SPRING_DATASOURCE_URL = "jdbc:sqlserver://localhost:1433;databaseName=GamifiedLearningPlatform_P6_Test;integratedSecurity=true;encrypt=false;trustServerCertificate=true"
    }
}

$NativeDllDir = Join-Path $env:APPDATA "JetBrains\IntelliJIdea2025.2\jdbc-drivers\SQL Server\13.2.1\com\microsoft\sqlserver\mssql-jdbc_auth\13.2.1.x64"
if (Test-Path (Join-Path $NativeDllDir "mssql-jdbc_auth-13.2.1.x64.dll")) {
    $env:PATH = "$NativeDllDir;$env:PATH"
}

$MvnCmd = "mvn.cmd"
$IdeaMvn = "C:\Program Files\JetBrains\IntelliJ IDEA 2025.2.1\plugins\maven\lib\maven3\bin\mvn.cmd"
if (Test-Path $IdeaMvn) {
    $MvnCmd = $IdeaMvn
}

Write-Host "[Lex Raid] Starting Spring Boot on http://localhost:$Port (DB: GamifiedLearningPlatform_P6_Test)..."
& $MvnCmd -o spring-boot:run

# One-click first run for Aurelia Commerce (Windows).
#
# What this script does, in order:
#   1. Checks that the .NET SDK and Node.js are installed.
#   2. Generates the two signing secrets the API needs and stores them in
#      user-secrets, outside the repository. It only fills in what's missing,
#      and it never prints the values.
#   3. Starts the API in Development. The API creates and seeds its database,
#      installs the frontend packages if this is a fresh clone, and then
#      starts the Next.js storefront for you.
#
# Nothing here writes a secret into the code or into any file in this repo.

$ErrorActionPreference = 'Stop'

$RepoRoot = $PSScriptRoot
$Project  = Join-Path $RepoRoot 'src\Store.API\Store.API.csproj'
$ApiUrl   = 'http://localhost:5050'
$ShopUrl  = 'http://localhost:3000'

function Stop-WithMessage {
    param([string]$Message)
    Write-Host ''
    Write-Host $Message -ForegroundColor Red
    exit 1
}

# A random string from the operating system's cryptographic random generator.
# The alphabet has exactly 64 characters and 256 divides evenly by 64, so
# taking the remainder doesn't favour any character over the others.
function New-RandomString {
    param([int]$Length = 48)
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    -join ($bytes | ForEach-Object { $alphabet[$_ % 64] })
}

# Reads the project's user-secrets into a hashtable so the script can tell
# what's already configured. The values stay in memory and aren't printed.
function Get-UserSecrets {
    $secrets = @{}
    $output = & dotnet user-secrets list --project $Project 2>&1
    if ($LASTEXITCODE -ne 0) {
        Stop-WithMessage "Could not read user-secrets for Store.API.`n$output"
    }
    foreach ($line in $output) {
        $parts = "$line" -split ' = ', 2
        if ($parts.Count -eq 2) { $secrets[$parts[0].Trim()] = $parts[1] }
    }
    $secrets
}

# --- 1. Prerequisites -------------------------------------------------------

if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
    Stop-WithMessage @'
The .NET SDK isn't installed, or it isn't on your PATH.
Install the .NET 10 SDK from https://dotnet.microsoft.com/download
and run this again. Visual Studio 2026 already includes it.
'@
}

$sdkMajors = & dotnet --list-sdks | ForEach-Object {
    if ("$_" -match '^(\d+)\.') { [int]$Matches[1] }
}
if (-not ($sdkMajors | Where-Object { $_ -ge 10 })) {
    Stop-WithMessage @'
This project targets .NET 10, and no .NET 10 or newer SDK was found.
Install it from https://dotnet.microsoft.com/download and run this again.
'@
}

if (-not (Get-Command node -ErrorAction SilentlyContinue) -or
    -not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Stop-WithMessage @'
Node.js isn't installed, or it isn't on your PATH. The storefront needs it.
Install Node.js 20 or newer from https://nodejs.org/ and run this again.
'@
}

$nodeVersion = & node -v
if ("$nodeVersion" -match '^v(\d+)\.' -and [int]$Matches[1] -lt 20) {
    Stop-WithMessage "Node.js 20 or newer is required, and this machine has $nodeVersion. Update it from https://nodejs.org/ and run this again."
}

# --- 2. Signing secrets -----------------------------------------------------
# The API refuses to start without these rather than falling back to a key
# baked into the code. Each one is generated on your machine and kept in
# user-secrets, so no two clones ever share a secret. A value that's present
# but too short would also stop the API, so it gets replaced the same way.

$secrets = Get-UserSecrets

foreach ($key in 'Jwt:SecretKey', 'Payments:MockGatewaySecret') {
    if ([string]::IsNullOrWhiteSpace($secrets[$key]) -or $secrets[$key].Length -lt 32) {
        # Out-Null matters here: `dotnet user-secrets set` echoes the value
        # back, and a signing secret shouldn't land in the console or a log.
        & dotnet user-secrets set $key (New-RandomString -Length 48) --project $Project | Out-Null
        if ($LASTEXITCODE -ne 0) { Stop-WithMessage "Could not save $key to user-secrets." }
        Write-Host "Generated $key and saved it to user-secrets."
    } else {
        Write-Host "$key is already configured; leaving it as it is."
    }
}

# --- 3. Run -----------------------------------------------------------------
# Development is what turns on user-secrets, the automatic database creation
# and seeding, and the frontend auto-start. A background job waits for the
# storefront to answer and then opens the browser. On a fresh clone that can
# take a few minutes, because the frontend packages download first.

$env:ASPNETCORE_ENVIRONMENT = 'Development'

$browserJob = Start-Job -ScriptBlock {
    param($Url)
    for ($i = 0; $i -lt 450; $i++) {
        try {
            Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2 | Out-Null
            Start-Process $Url
            return
        } catch {
            # Any HTTP response means the storefront is up, even an error page.
            if ($_.Exception.Response) { Start-Process $Url; return }
            Start-Sleep -Seconds 2
        }
    }
} -ArgumentList $ShopUrl

Write-Host ''
Write-Host "Starting Aurelia Commerce. API: $ApiUrl/swagger   Storefront: $ShopUrl"
Write-Host 'The first run restores packages, creates the database and installs the'
Write-Host 'frontend, so the storefront can take a few minutes to appear. Watch for'
Write-Host 'the [Store.Web] lines in the log; the browser opens by itself.'
Write-Host 'Press Ctrl+C to stop everything.'
Write-Host ''

try {
    & dotnet run --project $Project --no-launch-profile --urls $ApiUrl
    $exitCode = $LASTEXITCODE
} finally {
    Stop-Job $browserJob -ErrorAction SilentlyContinue
    Remove-Job $browserJob -Force -ErrorAction SilentlyContinue
}

exit $exitCode

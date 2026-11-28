# Start the meeting frontend (meet/) and the multilingual caption agent (agent/) together.
# Each one runs in its own window so you can read its log.
# Run .\stop.ps1 to stop both and close the windows.
#
# The agent uses its own Python env: agent\.venv
# (rebuild it with: uv venv --python 3.11 .venv
#                   uv pip install --python .venv\Scripts\python.exe -r requirements-lock.txt)

$root     = $PSScriptRoot
$agentDir = "$root\agent"
$pidFile  = "$root\.run-pids.txt"
$shell    = if (Get-Command pwsh -ErrorAction SilentlyContinue) { 'pwsh' } else { 'powershell' }

# Do not start twice: if the windows from the last start are still open, stop here.
if (Test-Path $pidFile) {
    $alive = Get-Content $pidFile | Where-Object { $_ -and (Get-Process -Id $_ -ErrorAction SilentlyContinue) }
    if ($alive) {
        Write-Host 'Already running. Run .\stop.ps1 first.'
        exit 1
    }
}

# Port 3000 is also used by the other meeting and Gemini projects. If it is
# taken, Next.js would move to 3001 and the browser would open the other
# project, so stop here.
if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) {
    Write-Host 'Port 3000 is already in use (another project may be running). Stop it first.'
    exit 1
}

if (-not (Test-Path "$agentDir\.venv\Scripts\python.exe")) {
    Write-Host "Agent env not found: $agentDir\.venv"
    exit 1
}

# Check that the ASR and translation services chosen in agent\.env are reachable.
# Only warn here: the meeting itself still works without them, just no captions.
$envVars = @{}
Get-Content "$agentDir\.env" -Encoding UTF8 | ForEach-Object {
    if ($_ -match '^\s*([A-Z_]+)\s*=\s*(.*?)\s*$') { $envVars[$Matches[1]] = $Matches[2] }
}
$hosts = @{
    school = 'https://www.iai.nkust.edu.tw'
    groq   = 'https://api.groq.com'
    gemini = 'https://generativelanguage.googleapis.com'
}
function Test-Url([string]$url) {
    $u = [uri]$url
    $c = New-Object System.Net.Sockets.TcpClient
    try { return $c.ConnectAsync($u.Host, $u.Port).Wait(3000) } catch { return $false } finally { $c.Dispose() }
}
foreach ($kind in 'ASR', 'LLM') {
    $provider = "$($envVars["${kind}_PROVIDER"])".ToLower()
    if (-not $provider) { $provider = 'school' }
    $url = if ($provider -eq 'local') { $envVars["LOCAL_${kind}_URL"] } else { $hosts[$provider] }
    if (-not $url) {
        Write-Host "WARNING: ${kind}_PROVIDER=$provider but LOCAL_${kind}_URL is empty in agent\.env."
    } elseif (-not (Test-Url $url)) {
        Write-Host "WARNING: $kind service ($provider, $url) is not reachable. Captions will not appear."
    } else {
        Write-Host "$kind service: $provider ($url) OK"
    }
}

# 1. Multilingual caption agent
$agent = Start-Process $shell -PassThru -WorkingDirectory $agentDir -ArgumentList @(
    '-NoExit', '-Command',
    "`$Host.UI.RawUI.WindowTitle = 'Multilang Caption Agent'; & '.\.venv\Scripts\python.exe' 'agent.py' dev"
)

# 2. Meeting frontend (Next.js)
$front = Start-Process $shell -PassThru -WorkingDirectory "$root\meet" -ArgumentList @(
    '-NoExit', '-Command',
    "`$Host.UI.RawUI.WindowTitle = 'Meet Frontend'; pnpm dev"
)

# Remember the two windows so stop.ps1 can close them.
@($agent.Id, $front.Id) | Set-Content $pidFile

# 3. Wait for the web server, then open the browser
Write-Host 'Waiting for http://localhost:3000 ...'
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
    try {
        Invoke-WebRequest 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2 | Out-Null
        $ready = $true
        break
    } catch {
        Start-Sleep -Seconds 2
    }
}

if ($ready) {
    Start-Process 'http://localhost:3000'
    Write-Host 'Opened http://localhost:3000'
} else {
    Write-Host 'Frontend is not ready yet. Check the Meet Frontend window, then open http://localhost:3000 yourself.'
}

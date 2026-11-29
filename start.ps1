# Start the meeting frontend (meet/), the multilingual caption agent (agent/)
# and a public tunnel together. Each one runs in its own window so you can
# read its log. Run .\stop.ps1 to stop them all and close the windows.
#
# The tunnel (Cloudflare quick tunnel, no account needed) gives a public
# https://xxxx.trycloudflare.com address, so people on other machines can
# join. HTTPS is required: browsers only allow the microphone and camera on
# https:// pages or on localhost. The address changes on every start.
#
#   start.bat          frontend + agent + public tunnel
#   start.bat -Local   frontend + agent only (http://localhost:3000)
#
# The agent uses its own Python env: agent\.venv
# (rebuild it with: uv venv --python 3.11 .venv
#                   uv pip install --python .venv\Scripts\python.exe -r requirements-lock.txt)

param([switch]$Local)

$root     = $PSScriptRoot
$tunnelLog = "$root\.tunnel.log"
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

$useTunnel = -not $Local
if ($useTunnel -and -not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
    Write-Host 'cloudflared is not installed, so there is no public address this time.'
    Write-Host 'Install it with: winget install Cloudflare.cloudflared'
    $useTunnel = $false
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

# 3. Public tunnel to localhost:3000. Its log also goes to .tunnel.log so this
#    script can read the public address from it.
$pids = @($agent.Id, $front.Id)
if ($useTunnel) {
    Remove-Item $tunnelLog -ErrorAction SilentlyContinue
    $tunnel = Start-Process $shell -PassThru -WorkingDirectory $root -ArgumentList @(
        '-NoExit', '-Command',
        "`$Host.UI.RawUI.WindowTitle = 'Caption Tunnel'; cloudflared tunnel --no-autoupdate --url http://localhost:3000 --logfile '$tunnelLog'"
    )
    $pids += $tunnel.Id
}

# Remember the windows so stop.ps1 can close them.
$pids | Set-Content $pidFile

# 4. Wait for the web server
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
if (-not $ready) {
    Write-Host 'Frontend is not ready yet. Check the Meet Frontend window, then open http://localhost:3000 yourself.'
    exit 1
}

if (-not $useTunnel) {
    Start-Process 'http://localhost:3000'
    Write-Host 'Opened http://localhost:3000'
    exit 0
}

# 5. Read the public address from the tunnel log, then wait until it answers.
Write-Host 'Waiting for the public address ...'
$publicUrl = $null
for ($i = 0; $i -lt 30 -and -not $publicUrl; $i++) {
    if (Test-Path $tunnelLog) {
        $m = Select-String -Path $tunnelLog -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' |
            Select-Object -First 1
        if ($m) { $publicUrl = $m.Matches[0].Value }
    }
    if (-not $publicUrl) { Start-Sleep -Seconds 1 }
}
if (-not $publicUrl) {
    Write-Host 'Could not get a public address. Check the Caption Tunnel window.'
    Start-Process 'http://localhost:3000'
    Write-Host 'Opened http://localhost:3000 (this machine only)'
    exit 1
}

# A new address can take a few seconds before it works.
for ($i = 0; $i -lt 20; $i++) {
    try {
        Invoke-WebRequest $publicUrl -UseBasicParsing -TimeoutSec 5 | Out-Null
        break
    } catch {
        Start-Sleep -Seconds 2
    }
}

# Open the PUBLIC address (not localhost), so the invite link in the app is
# the public one too.
Set-Clipboard -Value $publicUrl
Start-Process $publicUrl
Write-Host ''
Write-Host '============================================================'
Write-Host " Public address: $publicUrl"
Write-Host ' (copied to the clipboard; anyone with it can join)'
Write-Host '============================================================'
Write-Host ''
Write-Host 'Run stop.bat to close the meeting and the public address.'

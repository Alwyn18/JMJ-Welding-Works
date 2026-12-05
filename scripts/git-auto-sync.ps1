param(
    [int]$DebounceSeconds = 10,
    [int]$PollSeconds = 5
)

$ErrorActionPreference = 'Continue'
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

$LogFile = Join-Path $RepoRoot '.git-auto-sync.log'
$LockFile = Join-Path $RepoRoot '.git-auto-sync.lock'

function Write-SyncLog {
    param([string]$Message)
    $ts = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    Add-Content -Path $LogFile -Value "[$ts] $Message"
    # Keep log trimmed under ~500 lines
    try {
        $lines = Get-Content -Path $LogFile -Tail 400
        if ($lines.Count -ge 400) {
            Set-Content -Path $LogFile -Value $lines
        }
    } catch {}
}

# Prevent duplicate watcher instances for the same repo
if (Test-Path $LockFile) {
    $oldPid = (Get-Content -Path $LockFile -ErrorAction SilentlyContinue | Select-Object -First 1) -as [int]
    if ($oldPid -and $oldPid -ne $PID) {
        $existing = Get-Process -Id $oldPid -ErrorAction SilentlyContinue
        if ($existing) {
            Write-Output "Auto-sync watcher already running (PID $oldPid)."
            exit 0
        }
    }
}
Set-Content -Path $LockFile -Value $PID

Write-SyncLog "Started JMJ Welding Works GitHub auto-sync watcher (PID $PID, debounce=${DebounceSeconds}s)."

$lastSignature = ''
$lastChangeTime = $null

try {
    while ($true) {
        Start-Sleep -Seconds $PollSeconds

        $statusLines = git status --porcelain 2>$null
        if ($LASTEXITCODE -ne 0) { continue }

        $signature = ($statusLines -join "`n").Trim()
        if ([string]::IsNullOrWhiteSpace($signature)) {
            $lastSignature = ''
            $lastChangeTime = $null
            continue
        }

        if ($signature -ne $lastSignature) {
            $lastSignature = $signature
            $lastChangeTime = Get-Date
            continue
        }

        if ($null -eq $lastChangeTime) {
            $lastChangeTime = Get-Date
            continue
        }

        $elapsed = ((Get-Date) - $lastChangeTime).TotalSeconds
        if ($elapsed -lt $DebounceSeconds) {
            continue
        }

        # Stage all non-ignored changes
        git add -A 2>$null
        $staged = git diff --cached --name-only 2>$null
        if (-not $staged) {
            $lastSignature = ''
            $lastChangeTime = $null
            continue
        }

        $changedNames = ($staged | Select-Object -First 3 | ForEach-Object { Split-Path $_ -Leaf }) -join ', '
        $moreCount = [Math]::Max($staged.Count - 3, 0)
        $summary = if ($moreCount -gt 0) { "$changedNames +$moreCount more" } else { $changedNames }
        $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
        $commitMsg = "Auto-sync: $summary ($timestamp)"

        $env:JMJ_AUTOSYNC = '1'
        git commit -m "$commitMsg" --no-verify 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            $pushOut = git push origin main 2>&1
            if ($LASTEXITCODE -ne 0) {
                Write-SyncLog "Push retry after rebase ($commitMsg)..."
                git pull --rebase origin main 2>&1 | Out-Null
                $pushOut = git push origin main 2>&1
            }
            if ($LASTEXITCODE -eq 0) {
                Write-SyncLog "Synced to GitHub: $commitMsg"
            } else {
                Write-SyncLog "ERROR pushing to GitHub: $($pushOut -join ' ')"
            }
        }

        $lastSignature = ''
        $lastChangeTime = $null
    }
} finally {
    if ((Get-Content -Path $LockFile -ErrorAction SilentlyContinue | Select-Object -First 1) -eq "$PID") {
        Remove-Item -Path $LockFile -Force -ErrorAction SilentlyContinue
    }
}

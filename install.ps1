$ErrorActionPreference = "Stop"

$RepoUrl = "https://github.com/nhathoagn/my-hasness.git"
$LabDir = if ($env:MYKIT_HOME) {
  $env:MYKIT_HOME
} elseif ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot "install.mjs"))) {
  $PSScriptRoot
} else {
  Join-Path $HOME "my-hasness"
}

foreach ($cmd in @("git", "node", "npm")) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    throw "Missing required command: $cmd"
  }
}

if (-not (Test-Path $LabDir)) {
  git clone $RepoUrl $LabDir
} elseif (Test-Path (Join-Path $LabDir ".git")) {
  $status = git -C $LabDir status --porcelain
  if ([string]::IsNullOrWhiteSpace($status)) {
    git -C $LabDir pull --ff-only
  } else {
    Write-Host "Skipping git pull (local uncommitted changes in $LabDir)"
  }
} else {
  throw "$LabDir exists and is not a git repo; leaving it untouched."
}

& node (Join-Path $LabDir "install.mjs") @args
if ($LASTEXITCODE -ne 0) {
  exit $LASTEXITCODE
}

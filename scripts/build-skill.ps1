# Build dist/reprompt.skill: a zip of the committed skills/reprompt folder,
# for Claude Desktop and claude.ai (Settings > Capabilities > Skills).
# Uses git archive, so only committed files are packed.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
New-Item -ItemType Directory -Force dist | Out-Null
git archive --format=zip -o dist/reprompt.skill HEAD:skills reprompt
if ($LASTEXITCODE -ne 0) { throw "git archive failed ($LASTEXITCODE)" }
Write-Output 'Built dist/reprompt.skill'

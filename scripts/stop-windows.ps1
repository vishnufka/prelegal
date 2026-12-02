# Stop and remove the Prelegal container
docker rm -f prelegal *> $null
if ($LASTEXITCODE -eq 0) { Write-Host "Prelegal stopped" } else { Write-Host "Prelegal was not running" }

# Build and start Prelegal in Docker at http://localhost:8000
Set-Location (Join-Path $PSScriptRoot "..")

$Image = "prelegal"
$Container = "prelegal"

docker build -t $Image .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
# Remove any previous container; "No such container" on first run is expected.
docker rm -f $Container *> $null

$envArgs = @()
if (Test-Path ".env") { $envArgs = @("--env-file", ".env") }

docker run -d --name $Container -p 8000:8000 @envArgs $Image | Out-Null
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Prelegal is running at http://localhost:8000"

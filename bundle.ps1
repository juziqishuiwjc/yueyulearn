# YueLearn Deployment Bundle Script
# Packs source code into deploy.zip for server deployment
# IMPORTANT: Does NOT include data folder to preserve server production data

$ErrorActionPreference = "Stop"

# Project root directory
$ProjectRoot = $PSScriptRoot
# Temp directory for packaging
$TempDir = Join-Path $env:TEMP "yueyuzhan-deploy"
# Output file
$OutputZip = Join-Path $ProjectRoot "deploy.zip"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  YueLearn Deployment Bundle Tool" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "NOTE: Local data folder is NOT included" -ForegroundColor Yellow
Write-Host "      Server production data will be preserved" -ForegroundColor Yellow
Write-Host ""

# Clean old temp directory
if (Test-Path $TempDir) {
    Write-Host "Cleaning old temp directory..." -ForegroundColor Yellow
    Remove-Item -Path $TempDir -Recurse -Force
}

# Create temp directory structure
New-Item -Path $TempDir -ItemType Directory -Force | Out-Null
New-Item -Path (Join-Path $TempDir "src") -ItemType Directory -Force | Out-Null
New-Item -Path (Join-Path $TempDir "prisma") -ItemType Directory -Force | Out-Null
New-Item -Path (Join-Path $TempDir "public") -ItemType Directory -Force | Out-Null
New-Item -Path (Join-Path $TempDir "data") -ItemType Directory -Force | Out-Null

Write-Host "Copying project files..." -ForegroundColor Green

# Copy src directory (contains app, components, lib)
Copy-Item -Path (Join-Path $ProjectRoot "src\*") -Destination (Join-Path $TempDir "src") -Recurse -Force

# Copy public directory
if (Test-Path (Join-Path $ProjectRoot "public")) {
    Copy-Item -Path (Join-Path $ProjectRoot "public\*") -Destination (Join-Path $TempDir "public") -Recurse -Force
}

# Copy Prisma schema only (NOT dev.db - server has its own data)
Copy-Item -Path (Join-Path $ProjectRoot "prisma\schema.prisma") -Destination (Join-Path $TempDir "prisma") -Force

# Create README in data folder explaining it will be mounted from server
@"
The 'data' folder is mounted as a Docker volume in production.
- Local: ./data (not included in deploy.zip)
- Container: /app/data
- Database: /app/data/dev.db

Server data is preserved between deployments.
"@ | Out-File -FilePath (Join-Path $TempDir "data\README.txt") -Encoding UTF8

Write-Host "  - data folder (placeholder only, no DB included)" -ForegroundColor Gray

# Copy config files
$ConfigFiles = @(
    "package.json",
    "package-lock.json",
    "next.config.ts",
    "tailwind.config.ts",
    "tsconfig.json",
    "Dockerfile",
    "docker-compose.prod.yml",
    "prisma.config.ts",
    "next-env.d.ts",
    "postcss.config.mjs",
    "eslint.config.mjs",
    "components.json"
)

foreach ($File in $ConfigFiles) {
    $FilePath = Join-Path $ProjectRoot $File
    if (Test-Path $FilePath) {
        Copy-Item -Path $FilePath -Destination $TempDir -Force
        Write-Host "  - $File" -ForegroundColor Gray
    }
}

# Create .env template (without actual values if it contains secrets)
if (Test-Path (Join-Path $ProjectRoot ".env")) {
    $EnvContent = Get-Content (Join-Path $ProjectRoot ".env") -Raw
    # For production, DATABASE_URL should be file:/app/data/dev.db
    $ProdEnvContent = "DATABASE_URL=`"file:/app/data/dev.db`"`nNODE_ENV=production"
    $ProdEnvContent | Out-File -FilePath (Join-Path $TempDir ".env.example") -Encoding UTF8
    Write-Host "  - .env.example (use docker-compose env vars)" -ForegroundColor Gray
}

# Create ZIP file
Write-Host ""
Write-Host "Creating deploy.zip..." -ForegroundColor Green

# Delete old ZIP
if (Test-Path $OutputZip) {
    Remove-Item -Path $OutputZip -Force
}

# Use Compress-Archive
Compress-Archive -Path "$TempDir\*" -DestinationPath $OutputZip -CompressionLevel Optimal

# Clean temp directory
Remove-Item -Path $TempDir -Recurse -Force

# Show result
$ZipSize = (Get-Item $OutputZip).Length / 1MB
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Bundle Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Output: $OutputZip" -ForegroundColor White
Write-Host "  Size: $([math]::Round($ZipSize, 2)) MB" -ForegroundColor White
Write-Host ""
Write-Host "IMPORTANT:" -ForegroundColor Yellow
Write-Host "  - data folder NOT included (server data preserved)" -ForegroundColor White
Write-Host "  - Ensure server has ./data/dev.db before first run" -ForegroundColor White
Write-Host ""
Write-Host "Deploy Steps:" -ForegroundColor Yellow
Write-Host "  1. Upload deploy.zip to server" -ForegroundColor White
Write-Host "  2. Extract: unzip deploy.zip" -ForegroundColor White
Write-Host "  3. Ensure ./data folder exists with dev.db" -ForegroundColor White
Write-Host "  4. Run: docker compose -f docker-compose.prod.yml up -d --build" -ForegroundColor White
Write-Host ""

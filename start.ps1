param(
    [switch]$Flash
)

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "     MOTOR CONTROL SYSTEM IGNITION       " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

if ($Flash) {
    Write-Host "⚡ FLASH MODE ACTIVATED ⚡" -ForegroundColor Yellow
    Write-Host "Killing old backend processes to free COM4..." -ForegroundColor Gray
    
    Get-Process | Where-Object { $_.Name -match "python" } | ForEach-Object {
        Stop-Process -Id $_.Id -Force
    }

    Start-Sleep -Milliseconds 500
    Write-Host "COM4 is FREE. Go to Arduino IDE and click Upload." -ForegroundColor Green
    Write-Host "Press ENTER here when Arduino IDE says 'Done uploading'..." -ForegroundColor Gray
    Read-Host
}

Write-Host "🚀 Launching Full Stack..." -ForegroundColor Green

Start-Process powershell -ArgumentList "-NoExit -Command `"cd c:\Projects\Etsa\backend; pip install -r requirements.txt; python -m uvicorn main:app --host 0.0.0.0 --port 8000`""
Start-Process powershell -ArgumentList "-NoExit -Command `"cd c:\Projects\Etsa\frontend; npm run dev`""
Start-Process powershell -ArgumentList "-NoExit -Command `"cd c:\Projects\Etsa\simulation; python simulate.py`""

Write-Host "✅ All services started!" -ForegroundColor Green

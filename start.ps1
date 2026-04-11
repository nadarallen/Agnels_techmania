Start-Process powershell -ArgumentList "-NoExit -Command `"cd c:\Projects\Etsa\backend; pip install -r requirements.txt; python -m uvicorn main:app --host 0.0.0.0 --port 8000`""
Start-Process powershell -ArgumentList "-NoExit -Command `"cd c:\Projects\Etsa\frontend; npm run dev`""
Start-Process powershell -ArgumentList "-NoExit -Command `"cd c:\Projects\Etsa\simulation; pip install requests; sleep 5; python simulate.py`""

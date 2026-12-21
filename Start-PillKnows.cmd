@echo off
setlocal
cd /d "%~dp0"
title PillKnows - Judge access
if not exist "frontend\dist\index.html" (
    echo Build the frontend first. See README.md.
    pause
    exit /b 1
)
cd backend
.venv\Scripts\python.exe present.py
if errorlevel 1 pause

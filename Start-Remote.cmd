@echo off
setlocal
title PillKnows - Public HTTPS demo
cd /d "%~dp0backend"
.venv\Scripts\python.exe -u remote.py
if errorlevel 1 pause

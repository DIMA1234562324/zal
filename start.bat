@echo off
start "" http://localhost:8771/
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"

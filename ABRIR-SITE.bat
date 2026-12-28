@echo off
title SANTOS VIP ONLINE
if not exist "%~dp0index_arquivos\abrir\servidor.ps1" (
  echo Extraia o ZIP inteiro antes de abrir o site.
  pause
  exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0index_arquivos\abrir\servidor.ps1"
if errorlevel 1 pause

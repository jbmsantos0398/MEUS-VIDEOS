@echo off
title Meus filmes - deixe esta janela aberta
if not exist "%~dp0index_arquivos\servidor.ps1" (
  echo Extraia o ZIP primeiro: botao direito no arquivo, Extrair tudo.
  pause
  exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0index_arquivos\servidor.ps1"
pause

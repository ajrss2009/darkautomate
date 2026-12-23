@echo off
rem Instalador do Dark Automate: app + biblioteca + skills numa pasta destino (modo portatil). Uso: Instalar.cmd [pasta]
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar.ps1" %*
pause

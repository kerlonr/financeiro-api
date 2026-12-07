@echo off
chcp 65001 >nul
"%ProgramFiles%\Git\bin\bash.exe" "%~dp0scripts\lastro.sh" publicar
pause

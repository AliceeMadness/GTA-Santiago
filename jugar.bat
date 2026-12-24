@echo off
cd /d "%~dp0"
title GTA Santiago - no cierres esta ventana
echo.
echo   GTA Santiago se abre en el navegador.
echo   NO CIERRES ESTA VENTANA MIENTRAS JUEGAS: es la que sirve el juego.
echo.
where py >nul 2>nul && (py servidor.py) || (python servidor.py)
pause

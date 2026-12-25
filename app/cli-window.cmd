@echo off
rem Opened by 404Human to install a CLI or sign in to it. Not meant to be started by hand.
if not defined HUMAN_EXE exit /b 1
title %HUMAN_TITLE%
echo %HUMAN_TITLE%
echo %HUMAN_NOTE%
echo.
"%HUMAN_EXE%" %HUMAN_ARGS% && goto done
echo.
echo %HUMAN_FAIL%
pause >nul
exit /b 1
:done
echo.
echo %HUMAN_DONE%
ping -n 4 127.0.0.1 >nul
exit /b 0

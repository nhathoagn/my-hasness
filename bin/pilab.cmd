@echo off
setlocal
if "%MYKIT_HOME%"=="" set "MYKIT_HOME=%USERPROFILE%\omp-to-pi-lab"
where sh >nul 2>nul
if errorlevel 1 (
  echo pilab requires Git Bash or WSL on Windows ^(sh not found in PATH^).
  echo Native cross-platform plugin management works via: mykit
  exit /b 1
)
sh "%MYKIT_HOME%\pi-lab" %*

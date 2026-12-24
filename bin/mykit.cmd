@echo off
setlocal
if "%MYKIT_HOME%"=="" set "MYKIT_HOME=%USERPROFILE%\omp-to-pi-lab"
node "%MYKIT_HOME%\manager\cli.mjs" %*

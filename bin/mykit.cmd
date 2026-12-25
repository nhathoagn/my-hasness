@echo off
setlocal
if "%MYKIT_HOME%"=="" set "MYKIT_HOME=%USERPROFILE%\my-hasness"
node "%MYKIT_HOME%\manager\cli.mjs" %*

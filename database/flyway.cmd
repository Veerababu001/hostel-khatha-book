@echo off
setlocal

if defined JAVA_HOME (
  if not exist "%JAVA_HOME%\bin\java.exe" (
    echo JAVA_HOME does not point to a JDK with bin\java.exe.
    exit /b 1
  )
  set "PATH=%JAVA_HOME%\bin;%PATH%"
) else (
  where java >nul 2>nul
  if errorlevel 1 (
    echo Set JAVA_HOME to an installed JDK or add java.exe to PATH.
    exit /b 1
  )
)

set "FLYWAY_JAVA_CMD=java"
pushd "%~dp0.." || exit /b 1
if not exist ".tools\flyway-13.11.1\flyway.cmd" (
  echo Flyway CLI was not found at .tools\flyway-13.11.1\flyway.cmd.
  echo Download and extract the Flyway CLI 13.11.1 distribution into .tools\flyway-13.11.1.
  popd
  exit /b 1
)
".tools\flyway-13.11.1\flyway.cmd" -configFiles="database/flyway.conf" %*
set "flywayExitCode=%ERRORLEVEL%"
popd
exit /b %flywayExitCode%

@echo off
setlocal enabledelayedexpansion

echo ================================================================
echo        HIFY NEXUS DEV1 WORKTREE AND EXTENSION HEALTH CHECK
echo ================================================================
echo.

set DEV1_DIR=D:\AI Projects\hify-nexus\dev1
set EXT_DIR=%DEV1_DIR%\tools\tradingview\extension

:: 1. Check directory
if exist "%DEV1_DIR%" (
    echo [PASS] Worktree folder exists: %DEV1_DIR%
) else (
    echo [FAIL] Worktree folder missing: %DEV1_DIR%
    goto :end
)

:: 2. Check Git Branch & Status
cd /d "%DEV1_DIR%"
for /f "tokens=*" %%b in ('git rev-parse --abbrev-ref HEAD 2^>nul') do set CURRENT_BRANCH=%%b
for /f "tokens=*" %%c in ('git rev-parse --short HEAD 2^>nul') do set CURRENT_COMMIT=%%c
for /f "tokens=*" %%m in ('git rev-parse --short origin/main 2^>nul') do set ORIGIN_COMMIT=%%m

if "%CURRENT_BRANCH%"=="dev1" (
    echo [PASS] Git Branch: dev1 ^(HEAD: %CURRENT_COMMIT%^)
) else (
    echo [WARN] Unexpected branch: %CURRENT_BRANCH% ^(Expected: dev1^)
)

if "%CURRENT_COMMIT%"=="%ORIGIN_COMMIT%" (
    echo [PASS] Branch is 1:1 in sync with origin/main ^(%ORIGIN_COMMIT%^)
) else (
    echo [INFO] dev1 is at %CURRENT_COMMIT%, origin/main is at %ORIGIN_COMMIT%
)

:: 3. Check Extension Core Files
echo.
echo Checking Extension Core Files:
set ALL_FILES_OK=1

for %%f in (manifest.json config.js content.js background.js screener_content.js popup.html popup.js) do (
    if exist "%EXT_DIR%\%%f" (
        echo   [PASS] %%f found
    ) else (
        echo   [FAIL] %%f MISSING!
        set ALL_FILES_OK=0
    )
)

:: 4. Check Launch Scripts
echo.
echo Checking Launch Scripts:
if exist "%DEV1_DIR%\tools\tradingview\launch_tradingview_chrome.bat" (
    echo   [PASS] launch_tradingview_chrome.bat ready
) else (
    echo   [FAIL] launch_tradingview_chrome.bat missing!
)

:: 5. Display Config Target
echo.
echo Environment Configuration:
findstr /i "HIFY_PORTAL_URL" "%EXT_DIR%\config.js"

echo.
if "%ALL_FILES_OK%"=="1" (
    echo ================================================================
    echo  STATUS: ALL CHECKS PASSED! dev1 is 100%% ready for local testing.
    echo ================================================================
) else (
    echo ================================================================
    echo  STATUS: ISSUES DETECTED. Please review the failed items above.
    echo ================================================================
)

:end
echo.
pause

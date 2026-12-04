@echo off
echo ========================================================
echo Restoring HIFY TradingView Extension v1.0.0 Baseline...
echo ========================================================

copy /Y "%~dp0..\archive\versions\v1.0.0-lightning-baseline\content.js" "%~dp0..\extension\content.js"
copy /Y "%~dp0..\archive\versions\v1.0.0-lightning-baseline\manifest.json" "%~dp0..\extension\manifest.json"

echo.
echo [SUCCESS] v1.0.0 Lightning-Fast Baseline Restored!
echo.
echo Please go to chrome://extensions and click REFRESH on
echo 'HIFY TradingView Watchlist Pro'.
echo ========================================================
pause

@echo off
echo ===================================================
echo Launching TradingView with HIFY Watchlist Extension
echo ===================================================

set EXT_PATH=%~dp0..\extension
start "" chrome.exe --load-extension="%EXT_PATH%" "https://www.tradingview.com/chart/"

exit

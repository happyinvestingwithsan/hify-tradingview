@echo off
echo ===================================================
echo Launching TradingView with HIFY Watchlist Extension (Edge)
echo ===================================================

set EXT_PATH=%~dp0..\extension
start "" msedge.exe --load-extension="%EXT_PATH%" "https://www.tradingview.com/chart/"

exit

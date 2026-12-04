@echo off
echo =========================================================
echo Launching Chrome with UNZIPPED Web Store Package (v1.8.3)
echo Folder: %~dp0..\archive\test_unzipped_v1.8.3
echo =========================================================

set EXT_PATH=%~dp0..\archive\test_unzipped_v1.8.3
start "" chrome.exe --load-extension="%EXT_PATH%" "https://www.tradingview.com/chart/"

exit

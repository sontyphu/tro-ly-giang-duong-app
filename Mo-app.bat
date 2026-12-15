@echo off
chcp 65001 >nul
title Tro ly giang duong - giu cua so nay mo trong buoi hoc
cd /d "%~dp0"
if not exist node_modules\qrcode (
  echo Lan dau mo app: dang cai them phan ve ma QR...
  call npm install --no-audit --no-fund
)
start "" /min cmd /c "timeout /t 2 >nul & (start chrome http://localhost:4321 || start http://localhost:4321)"
node server.js
pause

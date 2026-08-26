@echo off
chcp 65001 >nul
echo ========================================
echo   Restaurant Booking System
echo ========================================
echo.

cd backend
echo [1/3] Starting backend service...
start "Backend Service" cmd /c "npx tsx src/index.ts"
timeout /t 3 /nobreak >nul

cd ../frontend
echo [2/3] Starting frontend service...
start "Frontend Service" cmd /c "npm run dev"
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo   System Started Successfully!
echo ========================================
echo Frontend: http://localhost:5173
echo Backend: http://localhost:3001
echo.
echo Default Login:
echo   Username: admin
echo   Password: 1221
echo.
echo Press any key to open browser...
pause >nul
start http://localhost:5173
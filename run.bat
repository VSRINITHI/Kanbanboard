@echo off
echo ===================================================
echo   Simple Kanban Board - Setup and Launch Utility
echo ===================================================

:: Check Python Venv
if not exist "backend\venv" (
    echo [1/3] Creating Python virtual environment...
    python -m venv backend\venv
) else (
    echo [1/3] Python virtual environment already exists.
)

:: Check Node Modules in Root
if not exist "node_modules" (
    echo [2/3] Installing root node packages...
    call npm install
) else (
    echo [2/3] Root node packages already installed.
)

:: Check Node Modules in Frontend
if not exist "frontend\node_modules" (
    echo [3/3] Installing frontend node packages...
    call npm install --prefix frontend --legacy-peer-deps
) else (
    echo [3/3] Frontend node packages already installed.
)

:: Verify/Install Python packages
echo Installing/Verifying backend Python dependencies...
call backend\venv\Scripts\pip install -r backend\requirements.txt

echo ===================================================
echo   Starting Backend (port 8000) & Frontend (port 5173)
echo ===================================================
call npm start

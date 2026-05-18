@echo off
REM DreamForge 3D Print - Setup Script for Windows

echo.
echo 🚀 DreamForge 3D Print Setup
echo ====================
echo.

REM Check Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo ✅ Node.js %NODE_VERSION%

REM Check npm
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ npm is not installed.
    exit /b 1
)
for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo ✅ npm %NPM_VERSION%

REM Install dependencies
echo.
echo 📦 Installing dependencies...
call npm install

REM Check for .env.local
echo.
if exist ".env.local" (
    echo ✅ .env.local exists
) else (
    echo ⚠️  .env.local not found. Copying from .env.example...
    copy .env.example .env.local
    echo 📝 Please update .env.local with your Supabase credentials
)

REM Check Wrangler
echo.
where wrangler >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo 📦 Installing Wrangler...
    call npm install -g wrangler
)
echo ✅ Wrangler is ready

echo.
echo ✨ Setup complete!
echo.
echo Next steps:
echo 1. Update .env.local with your Supabase credentials
echo 2. Run: npm run dev
echo 3. For deployment, see DEPLOYMENT_GUIDE.md
echo.

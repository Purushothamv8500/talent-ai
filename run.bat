@echo off
echo ===================================================
echo   TalentAI - Setup and Run Script
echo ===================================================

echo [1/4] Installing root workspace dependencies...
call npm install

echo [2/4] Installing backend dependencies...
call npm install --prefix backend

echo [3/4] Installing frontend dependencies...
call npm install --prefix frontend

echo [4/4] Generating Prisma client...
call npm run prisma:generate

echo ===================================================
echo   Setup complete! Starting development environment...
echo ===================================================
call npm run dev

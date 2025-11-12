@echo off
echo 🚀 Iniciando Sistema Híbrido - Backend Local + Frontend Público
echo.

echo 📦 Iniciando Backend Principal (con Arduino)...
cd server
start "Backend Principal" cmd /k "npm start"

timeout /t 3 /nobreak >nul

echo 🌐 Iniciando API Pública (para frontend en la nube)...
start "API Pública" cmd /k "node public-api.js"

timeout /t 3 /nobreak >nul

echo 🔗 Creando túnel Ngrok para API Pública...
start "Ngrok Tunnel" cmd /k "ngrok http 3002"

echo.
echo ✅ Sistema iniciado!
echo.
echo 📍 URLs Locales:
echo    - Backend Admin: http://localhost:3001
echo    - API Pública: http://localhost:3002
echo.
echo 🌐 Espera a que Ngrok inicie y copia la URL pública
echo    - Configura VITE_API_URL en Render con la URL de Ngrok
echo.
echo Presiona cualquier tecla para salir...
pause >nul

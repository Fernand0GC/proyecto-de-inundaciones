@echo off
echo 🚀 Iniciando Sistema de Control de Inundaciones...
echo.

cd server

echo 📦 Verificando dependencias...
if not exist node_modules (
    echo Instalando dependencias del servidor...
    npm install
)

echo 🔧 Verificando variables de entorno...
if not exist .env (
    echo Creando archivo de configuracion...
    copy .env.example .env
    echo ⚠️  Por favor edita server\.env con tu configuracion
    pause
)

echo 🌐 Construyendo frontend...
cd ..
if not exist dist (
    npm install
    npm run build
)

echo 🚀 Iniciando servidor en modo produccion...
cd server
set NODE_ENV=production
npm start

pause

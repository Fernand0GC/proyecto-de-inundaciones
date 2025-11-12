#!/bin/bash

echo "🚀 Iniciando Sistema de Control de Inundaciones..."
echo

cd server

echo "📦 Verificando dependencias..."
if [ ! -d "node_modules" ]; then
    echo "Instalando dependencias del servidor..."
    npm install
fi

echo "🔧 Verificando variables de entorno..."
if [ ! -f ".env" ]; then
    echo "Creando archivo de configuración..."
    cp .env.example .env
    echo "⚠️  Por favor edita server/.env con tu configuración"
    read -p "Presiona Enter cuando hayas terminado..."
fi

echo "🌐 Construyendo frontend..."
cd ..
if [ ! -d "dist" ]; then
    npm install
    npm run build
fi

echo "🚀 Iniciando servidor en modo producción..."
cd server
export NODE_ENV=production
npm start

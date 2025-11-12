#!/bin/bash

echo "🚀 Iniciando Sistema Híbrido - Backend Local + Frontend Público"
echo

echo "📦 Iniciando Backend Principal (con Arduino)..."
cd server
npm start &
BACKEND_PID=$!

sleep 3

echo "🌐 Iniciando API Pública (para frontend en la nube)..."
node public-api.js &
PUBLIC_PID=$!

sleep 3

echo "🔗 Creando túnel Ngrok para API Pública..."
ngrok http 3002 &
NGROK_PID=$!

echo
echo "✅ Sistema iniciado!"
echo
echo "📍 URLs Locales:"
echo "   - Backend Admin: http://localhost:3001"
echo "   - API Pública: http://localhost:3002"
echo
echo "🌐 Espera a que Ngrok inicie y copia la URL pública"
echo "   - Configura VITE_API_URL en Render con la URL de Ngrok"
echo
echo "Para detener el sistema:"
echo "   kill $BACKEND_PID $PUBLIC_PID $NGROK_PID"
echo

# Wait for user input to stop
read -p "Presiona Enter para detener todos los servicios..."

kill $BACKEND_PID $PUBLIC_PID $NGROK_PID 2>/dev/null
echo "🛑 Servicios detenidos"

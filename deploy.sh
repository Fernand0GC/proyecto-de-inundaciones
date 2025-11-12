#!/bin/bash

# Script de Despliegue Rápido - Sistema de Control de Inundaciones

echo "🚀 Iniciando despliegue del Sistema de Control de Inundaciones..."

# Verificar Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker no está instalado. Por favor, instala Docker primero."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose no está instalado. Por favor, instala Docker Compose primero."
    exit 1
fi

# Verificar Arduino
echo "🔍 Verificando conexión Arduino..."
if [ -e "/dev/ttyUSB0" ]; then
    echo "✅ Arduino detectado en /dev/ttyUSB0"
    SERIAL_PORT="/dev/ttyUSB0"
elif [ -e "/dev/ttyACM0" ]; then
    echo "✅ Arduino detectado en /dev/ttyACM0"
    SERIAL_PORT="/dev/ttyACM0"
else
    echo "⚠️  Arduino no detectado. Por favor, conecta el dispositivo."
    read -p "Presiona Enter para continuar de todos modos..."
fi

# Configurar variables de entorno
echo "⚙️  Configurando variables de entorno..."
if [ ! -f "server/.env" ]; then
    cp server/.env.example server/.env
    echo "📝 Por favor, edita server/.env con tu configuración específica."
    read -p "Presiona Enter cuando hayas terminado de configurar..."
fi

# Construir y ejecutar contenedores
echo "🔨 Construyendo contenedores Docker..."
docker-compose down
docker-compose build

echo "🚀 Iniciando servicios..."
docker-compose up -d

# Verificar estado
echo "📊 Verificando estado de los servicios..."
sleep 10

if docker-compose ps | grep -q "Up"; then
    echo "✅ Servicios iniciados correctamente"
    echo ""
    echo "🌐 Acceso a la aplicación:"
    echo "   - Frontend: http://localhost"
    echo "   - Backend API: http://localhost/api"
    echo "   - Admin: http://localhost/admin"
    echo ""
    echo "📋 Comandos útiles:"
    echo "   - Ver logs: docker-compose logs -f"
    echo "   - Detener: docker-compose down"
    echo "   - Reiniciar: docker-compose restart"
else
    echo "❌ Error al iniciar los servicios"
    echo "📋 Verificando logs:"
    docker-compose logs
    exit 1
fi

echo "🎉 Despliegue completado!"

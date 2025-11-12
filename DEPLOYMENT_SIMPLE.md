# 🚀 Despliegue Simple - Sin Docker

## 📋 Requisitos Mínimos

- Servidor (Linux/Windows/Mac)
- Node.js 18+ instalado
- Arduino conectado al servidor
- Acceso a terminal/consola

## 🏗️ Arquitectura Simple

```
Internet → Backend Node.js (sirve frontend también) → Arduino
```

## ⚡ Despliegue Rápido (5 minutos)

### 1. Preparar Servidor Backend

```bash
# Entrar a carpeta del servidor
cd server

# Instalar dependencias
npm install --production

# Configurar variables de entorno
cp .env.example .env
```

### 2. Configurar Variables de Entorno

Edita `server/.env`:
```bash
NODE_ENV=production
PORT=3001
SERIAL_PORT=COM3          # Windows: COM3, COM4, etc.
# SERIAL_PORT=/dev/ttyUSB0 # Linux: /dev/ttyUSB0
BAUD_RATE=9600
FRONTEND_URL=http://localhost:3001
```

### 3. Preparar Frontend

```bash
# Volver a la raíz
cd ..

# Instalar dependencias del frontend
npm install

# Construir frontend para producción
npm run build
```

### 4. Configurar Backend para servir Frontend

Edita `server/server.js` - agregar al final:
```javascript
// Servir archivos estáticos del frontend
app.use(express.static('../dist'))

// Para cualquier otra ruta, servir index.html (React Router)
app.get('*', (req, res) => {
  res.sendFile(path.resolve('../dist/index.html'))
})
```

### 5. Iniciar Servidor

```bash
# Iniciar servidor (producción)
cd server
npm start
```

### 6. Acceder a la Aplicación

Abre tu navegador y ve a: `http://localhost:3001`

## 🔧 Scripts Automáticos

### Script de Inicio (start.sh)

```bash
#!/bin/bash
echo "🚀 Iniciando Sistema de Control de Inundaciones..."

# Iniciar backend
cd server
npm start
```

### Script de Inicio Windows (start.bat)

```batch
@echo off
echo 🚀 Iniciando Sistema de Control de Inundaciones...
cd server
npm start
```

## 📱 Acceso

- **Dashboard público**: `http://localhost:3001/`
- **Panel admin**: `http://localhost:3001/admin`
- **API endpoints**: `http://localhost:3001/api/`

## 🔥 Si no funciona

### Problemas Comunes

1. **Arduino no conecta**
   ```bash
   # Windows: Revisa Administrador de Dispositivos
   # Linux: ls -la /dev/ttyUSB*
   ```

2. **Puerto en uso**
   ```bash
   # Matar proceso en puerto 3001
   # Windows: netstat -ano | findstr :3001
   # Linux: sudo lsof -i :3001
   ```

3. **Permisos Arduino (Linux)**
   ```bash
   sudo chmod 666 /dev/ttyUSB0
   sudo usermod -a -G dialout $USER
   ```

## 🌐 Acceso desde otros dispositivos

Para acceder desde otros dispositivos en la misma red:

1. **Obtener IP del servidor**:
   ```bash
   # Windows: ipconfig
   # Linux: ip addr show
   ```

2. **Actualizar FRONTEND_URL** en `.env`:
   ```bash
   FRONTEND_URL=http://192.168.1.100:3001  # Tu IP local
   ```

3. **Acceder desde otros dispositivos**: `http://192.168.1.100:3001`

## 📈 Monitoreo Básico

```bash
# Ver logs en tiempo real
cd server
npm start

# O usar PM2 para producción
npm install -g pm2
pm2 start server.js --name flood-control
pm2 logs flood-control
```

## ✅ Checklist de Despliegue

- [ ] Node.js instalado
- [ ] Arduino conectado
- [ ] Dependencias instaladas (`npm install`)
- [ ] Frontend construido (`npm run build`)
- [ ] Variables de entorno configuradas
- [ ] Servidor iniciado (`npm start`)
- [ ] Acceso vía navegador funcionando

## 🎯 ¡Listo!

Con estos pasos tienes tu aplicación corriendo en producción de forma simple y rápida.

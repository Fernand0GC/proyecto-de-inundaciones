# 🌐 Despliegue Híbrido - Backend Local + Frontend en la Nube

## 🏗️ Arquitectura

```
Público → Frontend (Render/Vercel) → Backend Local (Tu PC) → Arduino
         ↓
    Solo visualización     Datos y control
```

## ⚡ Opción 1: Ngrok (Más Simple)

### Backend Local con Ngrok

1. **Ejecutar backend local**:
   ```bash
   cd server
   npm start
   ```

2. **Exponer con Ngrok**:
   ```bash
   # Instalar ngrok
   npm install -g ngrok
   
   # Crear túnel para tu backend
   ngrok http 3001
   ```

3. **Obtener URL pública**:
   ```
   https://random-string.ngrok.io → http://localhost:3001
   ```

### Frontend en Render

1. **Variables de entorno en Render**:
   ```
   VITE_API_URL=https://random-string.ngrok.io
   ```

2. **Desplegar frontend**:
   - Build: `npm install && npm run build`
   - Static Site en Render

### Ventajas
- ✅ Arduino permanece local
- ✅ Solo frontend en la nube (gratis)
- ✅ Configuración mínima
- ✅ Control total del hardware

### Desventajas
- ❌ Tu PC debe estar siempre encendida
- ❌ Ngrok gratuito tiene límites
- ❌ Latencia por túnel

## 🚀 Opción 2: API Gateway + WebSockets (Recomendado)

### Modificar Backend para Streaming

```javascript
// server/streaming.js - Nuevo archivo
import express from 'express'
import { Server } from 'socket.io'
import { createProxyMiddleware } from 'http-proxy-middleware'

const app = express()
const io = new Server(app, {
  cors: { origin: "*" }
})

// Endpoint para que el frontend obtenga datos
app.get('/api/public-data', (req, res)X=> {
  // Enviar datos actuales sin exponer configuración
  res.json({
    currentData: getCurrentSensorData(),
    dailyRecords: getPublicDailyRecords(),
    isConnected: isArduinoConnected()
  })
})

// WebSocket para tiempo real
io.on('connection', (socket) => {
  console.log('Public client connected')
  
  // Enviar datos cada segundo
  const interval = setInterval(() => {
    socket.emit('sensorData', getCurrentSensorData())
  }, 1000)
  
  socket.on('disconnect', () => {
    clearInterval(interval)
  })
})

app.listen(3002, () => {
  console.log('Public API running on port 3002')
})
```

### Frontend Modificado

```typescript
// src/config/api.ts
const getApiUrl = () => {
  // Para público: usar tu IP/túnel
  if (import.meta.env.PROD) {
    return import.meta.env.VITE_PUBLIC_API_URL || 'https://tu-ip:3002'
  }
  // Para desarrollo local: backend completo
  return 'http://localhost:3001'
}

export const API_URL = getApiUrl()
```

### Despliegue

1. **Backend local**: `npm start` (puerto 3001)
2. **API pública local**: `node streaming.js` (puerto 3002)
3. **Ngrok para puerto 3002**: `ngrok http 3002`
4. **Frontend en Render**: URL de ngrok en `VITE_PUBLIC_API_URL`

## 🔧 Opción 3: Raspberry Pi (Más Robusta)

### Hardware

- **Raspberry Pi 4**: ~$75
- **Arduino conectado a Pi**
- **Pi en tu red local con IP fija**

### Backend en Raspberry Pi

```bash
# En Raspberry Pi
git clone tu-repositorio
cd flood-control-riberalta/server
npm install

# Configurar para iniciar automáticamente
pm2 start server.js --name flood-control
pm2 startup
pm2 save
```

### Exponer API Pública

```bash
# Opción A: Ngrok desde Pi
ngrok http 3001

# Opción B: Túnel SSH
ssh -R 80:localhost:3001 tu-servidor.com

# Opción C: Cloudflare Tunnel
cloudflared tunnel --url http://localhost:3001
```

## 📱 Flujo Completo (Opción Ngrok)

### 1. Preparar Backend Local
```bash
# Tu PC principal
cd server
npm start
# Backend corriendo en http://localhost:3001
```

### 2. Crear Túnel Ngrok
```bash
ngrok http 3001
# Copiar URL: https://abc123.ngrok.io
```

### 3. Configurar Frontend
```bash
# .env.production
VITE_API_URL=https://abc123.ngrok.io
```

### 4. Desplegar Frontend
```bash
npm run build
# Subir a Render/Vercel
```

### 5. Acceso Público
- **Público**: `https://tu-app.onrender.com` (solo visualización)
- **Admin**: `http://localhost:5173/admin` (control local)

## 🛡️ Seguridad

### Separar APIs

```javascript
// server/server.js - Backend completo (local)
app.use('/api/admin', adminRoutes)    // Solo local
app.use('/api/serial', serialRoutes)  // Solo local

// server/public.js - API pública (expuesta)
app.use('/api/public', publicRoutes)  // Solo lectura
app.use('/api/data', dataRoutes)      // Solo lectura
```

### Firewall

```bash
# Solo permitir frontend en la nube
ufw allow from RENDER_IP_RANGE to any port 3001
```

## 📊 Monitoreo

### Health Check

```javascript
// Endpoint público para monitoreo
app.get('/health', (req, res) => {
  res.json({
    status: 'online',
    lastUpdate: new Date().toISOString(),
    arduinoConnected: isSerialConnected
  })
})
```

### Dashboard de Estado

```typescript
// Componente para mostrar estado del backend local
const BackendStatus = () => {
  const [status, setStatus] = useState('checking')
  
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const response = await fetch(`${API_URL}/health`)
        const data = await response.json()
        setStatus(data.arduinoConnected ? 'online' : 'offline')
      } catch {
        setStatus('offline')
      }
    }
    
    checkStatus()
    const interval = setInterval(checkStatus, 30000)
    return () => clearInterval(interval)
  }, [])
  
  return (
    <div className={`status ${status}`}>
      Backend Local: {status}
    </div>
  )
}
```

## ✅ Ventajas del Despliegue Híbrido

- ✅ **Hardware local**: Arduino y backend seguro en tu red
- ✅ **Frontend global**: Acceso público desde cualquier lugar
- ✅ **Control total**: Tú controlas el hardware y datos
- ✅ **Económico**: Solo frontend en la nube (gratis)
- ✅ **Seguro**: Configuración de Arduino no expuesta

## 🎯 Recomendación

**Para empezar**: Usa **Ngrok + Frontend en Render**
- Configuración en 15 minutos
- Sin costo inicial
- Funciona inmediatamente

**Para producción**: Considera **Raspberry Pi + Cloudflare Tunnel**
- Más robusto
- Siempre disponible
- Dominio personalizado

¿Quieres que te ayude a configurar alguna de estas opciones?

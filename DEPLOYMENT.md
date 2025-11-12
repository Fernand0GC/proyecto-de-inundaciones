# 🚀 Guía de Despliegue - Sistema de Control de Inundaciones

## 📋 Requisitos Previos

- Servidor con acceso físico al Arduino
- Node.js 18+ instalado
- Docker y Docker Compose (opcional)
- Nombre de dominio (opcional)

## 🏗️ Arquitectura de Despliegue

```
Internet → Nginx (Proxy) → Backend (Node.js) → Arduino
                    ↓
              Frontend (React Build)
```

## 🐳 Opción 1: Docker + Docker Compose (Recomendado)

### 1. Preparar el Servidor

```bash
# Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Instalar Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 2. Configurar Arduino

```bash
# Verificar puerto del Arduino
ls -la /dev/ttyUSB* /dev/ttyACM*

# Dar permisos al puerto (Linux)
sudo usermod -a -G dialout $USER
sudo chmod 666 /dev/ttyUSB0  # o el puerto correspondiente
```

### 3. Desplegar la Aplicación

```bash
# Clonar el repositorio
git clone <tu-repositorio>
cd flood-control-riberalta

# Construir y ejecutar
docker-compose up -d

# Ver logs
docker-compose logs -f
```

### 4. Configurar Dominio (Opcional)

```bash
# Editar nginx.conf
server_name tu-dominio.com;

# Reconstruir nginx
docker-compose restart nginx
```

## 🖥️ Opción 2: Despliegue Manual

### 1. Preparar Backend

```bash
# En el servidor
cd server
npm ci --only=production

# Configurar variables de entorno
export NODE_ENV=production
export PORT=3001

# Iniciar con PM2
npm install -g pm2
pm2 start server.js --name flood-control-backend
pm2 startup
pm2 save
```

### 2. Preparar Frontend

```bash
# En el servidor (desde raíz)
npm ci
npm run build

# Servir archivos estáticos con nginx
sudo apt install nginx
sudo cp -r dist/* /var/www/html/
```

### 3. Configurar Nginx

```bash
# Crear configuración
sudo nano /etc/nginx/sites-available/flood-control

# Contenido:
server {
    listen 80;
    server_name tu-dominio.com;

    root /var/www/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:3001/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}

# Activar sitio
sudo ln -s /etc/nginx/sites-available/flood-control /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## ☁️ Opción 3: Cloud (Vercel + Render)

### Frontend en Vercel

```bash
# Instalar Vercel CLI
npm i -g vercel

# Desplegar
vercel --prod
```

### Backend en Render

1. Subir código a GitHub
2. Crear cuenta en [render.com](https://render.com)
3. Conectar repositorio
4. Configurar:
   - **Build Command**: `cd server && npm install`
   - **Start Command**: `cd server && npm start`
   - **Port**: 3001

### Actualizar Frontend

```typescript
// src/services/socket.ts - Cambiar URL
const socket = io('https://tu-backend.onrender.com', {
  transports: ['websocket']
})
```

## 🔧 Configuración Específica

### Arduino en Producción

```javascript
// server/server.js - Actualizar configuración
const serialConfig = {
  port: process.env.SERIAL_PORT || '/dev/ttyUSB0',  // Linux
  baudRate: 9600
}
```

### Variables de Entorno

```bash
# .env (backend)
NODE_ENV=production
PORT=3001
SERIAL_PORT=/dev/ttyUSB0
SENSOR_HEIGHT=500
```

### SSL/HTTPS (Opcional)

```bash
# Usar Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d tu-dominio.com
```

## 📊 Monitoreo

### PM2 Monitoring

```bash
# Ver estado
pm2 status

# Ver logs
pm2 logs flood-control-backend

# Reiniciar
pm2 restart flood-control-backend
```

### Docker Monitoring

```bash
# Ver contenedores
docker ps

# Ver logs
docker-compose logs -f backend

# Reiniciar
docker-compose restart backend
```

## 🔥 Solución de Problemas

### Arduino no se conecta

```bash
# Ver puertos disponibles
dmesg | grep tty

# Verificar permisos
sudo chmod 666 /dev/ttyUSB0

# Probar conexión
screen /dev/ttyUSB0 9600
```

### Socket.io no funciona

```bash
# Verificar firewall
sudo ufw status
sudo ufw allow 3001

# Verificar nginx
sudo nginx -t
sudo systemctl status nginx
```

### Frontend no carga

```bash
# Verificar build
npm run build

# Verificar nginx
sudo tail -f /var/log/nginx/error.log
```

## 📱 Acceso a la Aplicación

- **Público**: `http://tu-dominio.com/`
- **Admin**: `http://tu-dominio.com/admin`
- **API**: `http://tu-dominio.com/api/`

## 🔐 Seguridad

```bash
# Configurar firewall
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443

# Actualizar sistema
sudo apt update && sudo apt upgrade
```

## 📈 Escalabilidad

Para múltiples dispositivos Arduino:

```javascript
// server/server.js - Soporte múltiples puertos
const activePorts = new Map()

// Conectar a múltiples dispositivos
async function connectToMultiplePorts(ports) {
  for (const portInfo of ports) {
    const port = new SerialPort({
      path: portInfo.path,
      baudRate: 9600
    })
    activePorts.set(portInfo.path, port)
  }
}
```

## 🆘 Soporte

Si encuentras problemas:

1. Revisa los logs del sistema
2. Verifica la conexión física del Arduino
3. Confirma la configuración de red
4. Contacta al administrador del sistema

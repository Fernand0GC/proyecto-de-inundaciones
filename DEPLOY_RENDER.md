# 🚀 Despliegue en Render - Guía Paso a Paso

## 📋 Requisitos

- Cuenta en [Render.com](https://render.com)
- Código en GitHub
- Arduino (opcional para producción inicial)

## 🏗️ Arquitectura en Render

```
Frontend (Static Site) → Backend (Web Service) → Arduino (local)
```

## ⚡ Pasos para Despliegue

### 1. Preparar Repositorio

```bash
# Asegurar que todo está commiteado
git add .
git commit -m "Ready for Render deployment"
git push origin main
```

### 2. Crear Backend en Render

1. **Ir a [Render.com](https://render.com)**
2. **Dashboard → New → Web Service**
3. **Conectar tu repositorio de GitHub**
4. **Configurar:**
   - **Name**: `flood-control-backend`
   - **Environment**: `Node`
   - **Build Command**: `cd server && npm install`
   - **Start Command**: `cd server && npm start`
   - **Instance Type**: `Free`
   - **Auto-Deploy**: ✅

5. **Environment Variables:**
   ```
   NODE_ENV=production
   PORT=3001
   BAUD_RATE=9600
   FRONTEND_URL=https://flood-control-backend.onrender.com
   ```

6. **Click "Create Web Service"**

### 3. Crear Frontend en Render

1. **Dashboard → New → Static Site**
2. **Conectar el mismo repositorio**
3. **Configurar:**
   - **Name**: `flood-control-frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
   - **Auto-Deploy**: ✅

4. **Advanced Settings → Custom Rewrites:**
   ```
   /api/*    https://flood-control-backend.onrender.com/api/*
   /socket.io/*    https://flood-control-backend.onrender.com/socket.io/*
   /*    /index.html
   ```

5. **Click "Create Static Site"**

### 4. Esperar Despliegue

- Render construirá ambos servicios
- Tarda ~5-10 minutos
- Verás los logs en tiempo real

## 🔧 Configuración Post-Despliegue

### Obtener URLs

Una vez desplegado, anota tus URLs:
- **Backend**: `https://flood-control-backend.onrender.com`
- **Frontend**: `https://flood-control-frontend.onrender.com`

### Actualizar Configuración

Si tus URLs son diferentes, actualiza:

1. **Backend Environment Variables**:
   ```
   FRONTEND_URL=https://tu-frontend.onrender.com
   ```

2. **Frontend Environment Variables** (en Render dashboard):
   ```
   VITE_API_URL=https://tu-backend.onrender.com
   ```

3. **Re-deploy ambos servicios** para aplicar cambios

## 🌐 Acceso a la Aplicación

- **URL Pública**: `https://flood-control-frontend.onrender.com`
- **Panel Admin**: `https://flood-control-frontend.onrender.com/admin`
- **API Docs**: `https://flood-control-backend.onrender.com`

## ⚠️ Limitaciones Importantes

### Arduino en la Nube

**Render no puede acceder a tu Arduino local**. Opciones:

#### Opción A: Modo Demo (Recomendado inicialmente)
El backend funcionará sin Arduino, mostrando datos de prueba.

#### Opción B: Arduino Local + VPN
Para conectar Arduino real:

1. **Servidor local con Arduino**:
   ```bash
   # Ejecutar backend localmente
   cd server
   npm start
   ```

2. **Tunel SSH/VPN** para exponer local a Render

3. **O usar ngrok**:
   ```bash
   # En tu máquina local con Arduino
   ngrok http 3001
   ```

4. **Actualizar FRONTEND_URL** en Render con URL de ngrok

#### Opción C: Mover Arduino a la Nube
- Usar Raspberry Pi con Arduino
- Conectar Raspberry Pi a internet
- Ejecutar backend en la Pi

## 📊 Monitoreo en Render

### Ver Logs
1. **Dashboard → Tu servicio → Logs**
2. **Logs en tiempo real**

### Métricas
- **Dashboard → Metrics**
- CPU, memoria, solicitudes

### Auto-Deploy
- **Push a GitHub → Auto-deploy**
- **Desactivar si necesitas control manual**

## 🔥 Troubleshooting

### Build Fallido
```bash
# Verificar build localmente
npm run build

# Verificar server
cd server && npm install && npm start
```

### Frontend no carga Backend
1. **Verificar CORS** en backend
2. **Verificar URLs** en environment variables
3. **Verificar rewrites** en frontend

### WebSocket no conecta
1. **Verificar FRONTEND_URL** en backend
2. **Revisar logs** de WebSocket
3. **Probar con curl**:
   ```bash
   curl https://tu-backend.onrender.com/api/serial/status
   ```

## 🚀 Despliegue Automatizado (Opcional)

### Usar render.yaml (ya incluido)
El archivo `render.yaml` configura todo automáticamente:

1. **Crear cuenta Render**
2. **Conectar GitHub**
3. **Create from YAML**
4. **Seleccionar render.yaml**
5. **Deploy**

## 📱 Dominio Personalizado (Opcional)

1. **Dashboard → Service → Custom Domains**
2. **Agregar dominio**: `inundaciones.tudominio.com`
3. **Configurar DNS** según instrucciones de Render
4. **HTTPS automático**

## ✅ Checklist Final

- [ ] Código en GitHub
- [ ] Backend creado en Render
- [ ] Frontend creado en Render  
- [ ] Environment variables configuradas
- [ ] Custom rewrites agregados
- [ ] Ambos servicios desplegados
- [ ] URLs funcionando
- [ ] WebSocket conectando
- [ ] Panel admin accesible

## 🎉 ¡Listo!

Tu aplicación está ahora en producción en Render, accesible globalmente.

**URLs de ejemplo:**
- Frontend: `https://flood-control-frontend.onrender.com`
- Backend: `https://flood-control-backend.onrender.com`

**Para desarrollo local**, sigue usando `npm run dev` y `cd server && npm dev`.

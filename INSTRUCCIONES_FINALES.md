# ✅ Archivos Creados - Instrucciones Finales

He creado los siguientes archivos para integrar Supabase:

## 📁 Archivos Creados/Modificados:

1. ✅ `src/lib/supabase.ts` - Cliente de Supabase
2. ✅ `src/services/autoSave.ts` - Servicio de guardado automático cada 10 min
3. ✅ `src/App.tsx` - Actualizado con el guardado automático
4. ✅ `src/hooks/useWebSocket.ts` - Escucha evento `dailyStatsUpdate`
5. ✅ `src/store/useFloodStore.ts` - Evita duplicados en `dailyRecords`
6. ✅ `server/server.js` - **Emite estadísticas cada 10 minutos**
7. ✅ `.env.example` - Plantilla para variables de entorno

---

## 🚨 PASOS QUE DEBES HACER AHORA:

### 1️⃣ Instalar Supabase (OBLIGATORIO)

```bash
npm install @supabase/supabase-js
```

### 2️⃣ Crear el archivo `.env.local`

Crea un archivo llamado `.env.local` en la raíz del proyecto con:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_clave_anonima
```

**¿Dónde obtener estas credenciales?**
1. Ve a [supabase.com](https://supabase.com)
2. Crea/abre tu proyecto
3. Ve a **Settings** → **API**
4. Copia:
   - **Project URL** → pégala en `VITE_SUPABASE_URL`
   - **anon/public key** → pégala en `VITE_SUPABASE_ANON_KEY`

### 3️⃣ Crear la Tabla en Supabase

1. Ve a tu proyecto en Supabase
2. Abre el **SQL Editor**
3. Pega y ejecuta este código:

```sql
-- Crear tabla
CREATE TABLE daily_records (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL UNIQUE,
  final_distance DECIMAL(10,2) NOT NULL,
  avg_distance DECIMAL(10,2) NOT NULL,
  min_distance DECIMAL(10,2) NOT NULL,
  max_distance DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Habilitar Realtime
ALTER TABLE daily_records REPLICA IDENTITY FULL;

-- Permitir acceso público
ALTER TABLE daily_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON daily_records FOR ALL USING (true);
```

4. Ve a **Database** → **Replication** 
5. Activa **Realtime** para la tabla `daily_records`

### 4️⃣ Reiniciar la Aplicación

```bash
npm run dev
```

---

## 🔍 Cómo Verificar que Funciona:

1. **Abre la consola del navegador** (F12)
2. Deberías ver estos mensajes:
   ```
   🚀 Iniciando guardado automático...
   📊 Calculando registro diario desde realtimeHistory...
   ✅ Datos guardados en Supabase:
      📅 Fecha: 2025-11-11
      📏 Final: 123.45 cm
      📊 Promedio: 120.50 cm
      ...
   ```

3. **Ve a Supabase** → **Table Editor** → `daily_records`
   - Deberías ver los registros guardados

4. **Cada 10 minutos** verás en la consola:
   ```
   ⏰ Ejecutando guardado automático...
   ```

---

## 💡 Cómo Funciona:

### Flujo de Datos (Mejorado):

```
Arduino → Serial → Backend (server.js)
                        ↓
                  Calcula estadísticas cada 10 min
                        ↓
                  Emite 'dailyStatsUpdate' → Frontend
                                                  ↓
                                          useWebSocket captura
                                                  ↓
                                          Guarda en dailyRecords
                                                  ↓
                                          autoSave.ts detecta
                                                  ↓
                                             Supabase
                                                  ↓
                                        DailyHistoryTable (realtime)
```

### Backend (`server.js`):
- ✅ **Cada 10 minutos** calcula: promedio, mínimo, máximo, distancia final
- ✅ **Emite evento** `dailyStatsUpdate` con los datos calculados
- ✅ **Mantiene todos los datos** del día (no los borra hasta medianoche)
- ✅ **Más preciso** porque usa TODOS los datos del día, no solo los últimos 100

### El servicio `autoSave.ts`:

1. **Recibe datos del backend** cada 10 minutos (evento `dailyStatsUpdate`)
2. **Datos ya calculados incluyen**:
   - Distancia final (última medición)
   - Promedio de distancias
   - Distancia mínima  
   - Distancia máxima
3. **Fallback**: Si no hay datos del backend, calcula desde `realtimeHistory`
4. **Guarda en Supabase** usando `upsert` (no duplica registros)
5. **Se sincroniza automáticamente** cada 10 minutos

### La tabla `DailyHistoryTable`:

- Se conecta a Supabase con **Realtime**
- Se actualiza automáticamente cuando hay nuevos datos
- Muestra los últimos 30 registros diarios

---

## ⚠️ Solución de Problemas:

### ❌ "Cannot find module '@supabase/supabase-js'"
**Solución:** Ejecuta `npm install @supabase/supabase-js`

### ❌ "No hay datos en realtimeHistory" o "No hay datos del backend"
**Solución:** 
- Asegúrate de que el servidor WebSocket esté corriendo: `node server/server.js`
- Conecta el Arduino/sensor al puerto serial
- Verifica que estés recibiendo datos en la consola del backend
- **IMPORTANTE**: Reinicia el servidor backend después de los cambios
- Espera 10 minutos para que el backend emita las primeras estadísticas

### ❌ "Error al guardar en Supabase"
**Solución:**
- Verifica que las credenciales en `.env.local` sean correctas
- Asegúrate de haber creado la tabla `daily_records`
- Verifica que las políticas RLS permitan escritura

### ❌ La tabla no se actualiza en tiempo real
**Solución:**
- Ve a Supabase → Database → Replication
- Activa Realtime para `daily_records`

---

## 🎯 Resumen:

✅ Archivos creados/modificados y listos  
✅ **Backend modificado** - ahora emite estadísticas cada 10 min  
⏳ Falta instalar: `npm install @supabase/supabase-js`  
⏳ Falta crear: `.env.local` con credenciales  
⏳ Falta crear tabla en Supabase  
⏳ **Reiniciar servidor backend**: `node server/server.js`

**Una vez completes estos pasos, todo funcionará automáticamente.**

### 🔄 Reinicia el Backend:

Después de modificar `server.js`, reinicia el servidor:
```bash
# Detén el servidor actual (Ctrl+C)
# Luego inicia de nuevo:
node server/server.js
```

Verás en la consola del backend cada 10 minutos:
```
📊 Estadísticas emitidas (cada 10 min): { fecha: '2025-11-11', datos: 45, promedio: '120.50' }
```

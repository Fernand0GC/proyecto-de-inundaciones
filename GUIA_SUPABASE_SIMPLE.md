# Guía Simple: Supabase + DailyHistoryTable

## 🎯 Objetivo
Conectar Supabase, guardar datos cada 10 minutos y mostrarlos en `DailyHistoryTable.tsx`

---

## Paso 1: Instalar Supabase

```bash
npm install @supabase/supabase-js
```

---

## Paso 2: Configurar Variables de Entorno

Crea el archivo `.env.local` en la raíz del proyecto:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_clave_anonima
```

> **¿Dónde obtengo estas credenciales?**
> 1. Ve a [supabase.com](https://supabase.com)
> 2. Crea un proyecto o selecciona uno existente
> 3. Ve a **Settings** → **API**
> 4. Copia la **URL** y la **anon/public key**

---

## Paso 3: Crear Cliente de Supabase

Crea el archivo `src/lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)
```

---

## Paso 4: Crear Tabla en Supabase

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

-- Permitir acceso público (puedes ajustar después)
ALTER TABLE daily_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON daily_records FOR ALL USING (true);
```

4. Ve a **Database** → **Replication** y activa **Realtime** para `daily_records`

---

## Paso 5: Modificar DailyHistoryTable.tsx

Reemplaza todo el contenido de `src/components/DailyHistoryTable.tsx`:

```typescript
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { supabase } from "@/lib/supabase"

interface DailyRecord {
  date: string
  final_distance: number
  avg_distance: number
  min_distance: number
  max_distance: number
}

export function DailyHistoryTable() {
  const [records, setRecords] = useState<DailyRecord[]>([])
  const [loading, setLoading] = useState(true)

  // Cargar datos de Supabase
  const loadData = async () => {
    try {
      const { data, error } = await supabase
        .from('daily_records')
        .select('*')
        .order('date', { ascending: false })
        .limit(30)

      if (error) throw error
      setRecords(data || [])
    } catch (error) {
      console.error('Error al cargar datos:', error)
    } finally {
      setLoading(false)
    }
  }

  // Suscribirse a cambios en tiempo real
  useEffect(() => {
    loadData()

    const channel = supabase
      .channel('daily_records_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'daily_records' },
        () => loadData()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Historial Diario</CardTitle>
        <CardDescription>
          {loading ? "Cargando..." : "Registro de distancias finales por día"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Distancia Final</TableHead>
              <TableHead>Promedio</TableHead>
              <TableHead>Mínima</TableHead>
              <TableHead>Máxima</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  {loading ? "Cargando..." : "No hay datos disponibles"}
                </TableCell>
              </TableRow>
            ) : (
              records.map((record) => (
                <TableRow key={record.date}>
                  <TableCell className="font-medium">
                    {new Date(record.date).toLocaleDateString('es-ES')}
                  </TableCell>
                  <TableCell>{record.final_distance.toFixed(2)} cm</TableCell>
                  <TableCell>{record.avg_distance.toFixed(2)} cm</TableCell>
                  <TableCell>{record.min_distance.toFixed(2)} cm</TableCell>
                  <TableCell>{record.max_distance.toFixed(2)} cm</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
```

---

## Paso 6: Crear Servicio de Guardado Automático

Crea el archivo `src/services/autoSave.ts`:

```typescript
import { supabase } from '@/lib/supabase'
import { useFloodStore } from '@/store/useFloodStore'

let intervalId: number | null = null

// Calcular registro diario desde realtimeHistory
function calculateDailyRecord() {
  const { realtimeHistory } = useFloodStore.getState()
  
  if (realtimeHistory.length === 0) {
    console.log('⚠️ No hay datos en realtimeHistory para calcular')
    return null
  }

  // Filtrar solo datos de hoy
  const today = new Date().toISOString().split('T')[0]
  const todayData = realtimeHistory.filter(record => {
    const recordDate = new Date(record.timestamp).toISOString().split('T')[0]
    return recordDate === today
  })

  if (todayData.length === 0) {
    console.log('⚠️ No hay datos del día de hoy en realtimeHistory')
    return null
  }

  // Calcular estadísticas
  const distances = todayData.map(d => d.distance)
  const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length
  const minDistance = Math.min(...distances)
  const maxDistance = Math.max(...distances)
  const finalDistance = distances[distances.length - 1] // Última medición

  return {
    date: today,
    finalDistance,
    avgDistance,
    minDistance,
    maxDistance
  }
}

// Guardar datos en Supabase
async function saveToSupabase() {
  // Intentar primero desde dailyRecords (si existe)
  const { dailyRecords } = useFloodStore.getState()
  const today = new Date().toISOString().split('T')[0]
  let todayRecord = dailyRecords.find(r => r.date === today)

  // Si no hay en dailyRecords, calcularlo desde realtimeHistory
  if (!todayRecord) {
    console.log('📊 Calculando registro diario desde realtimeHistory...')
    const calculatedRecord = calculateDailyRecord()
    if (!calculatedRecord) {
      console.log('⚠️ No hay datos para guardar')
      return
    }
    todayRecord = calculatedRecord
  }

  try {
    const { error } = await supabase
      .from('daily_records')
      .upsert({
        date: todayRecord.date,
        final_distance: todayRecord.finalDistance,
        avg_distance: todayRecord.avgDistance,
        min_distance: todayRecord.minDistance,
        max_distance: todayRecord.maxDistance
      }, { onConflict: 'date' })

    if (error) throw error
    
    console.log('✅ Datos guardados en Supabase:')
    console.log(`   📅 Fecha: ${todayRecord.date}`)
    console.log(`   📏 Final: ${todayRecord.finalDistance.toFixed(2)} cm`)
    console.log(`   📊 Promedio: ${todayRecord.avgDistance.toFixed(2)} cm`)
    console.log(`   ⬇️ Mínimo: ${todayRecord.minDistance.toFixed(2)} cm`)
    console.log(`   ⬆️ Máximo: ${todayRecord.maxDistance.toFixed(2)} cm`)
  } catch (error) {
    console.error('❌ Error al guardar en Supabase:', error)
  }
}

// Iniciar guardado automático cada 10 minutos
export function startAutoSave() {
  if (intervalId) {
    console.log('⚠️ El guardado automático ya está iniciado')
    return
  }

  // Guardar inmediatamente al iniciar
  console.log('🚀 Iniciando guardado automático...')
  saveToSupabase()
  
  // Configurar intervalo cada 10 minutos
  intervalId = setInterval(() => {
    console.log('⏰ Ejecutando guardado automático...')
    saveToSupabase()
  }, 600000) // 10 minutos = 600,000 ms

  console.log('✅ Guardado automático configurado (cada 10 minutos)')
}

// Detener guardado automático
export function stopAutoSave() {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
    console.log('⏹️ Guardado automático detenido')
  }
}
```

**💡 Cómo funciona:**
- Si `dailyRecords` tiene datos (del servidor a medianoche) → usa esos
- Si `dailyRecords` está vacío → calcula desde `realtimeHistory` (últimos 100 datos)
- Filtra solo datos de hoy y calcula: promedio, mínimo, máximo y distancia final

---

## Paso 7: Activar el Guardado Automático

Modifica tu archivo `src/App.tsx`:

```typescript
import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Dashboard } from './pages/Dashboard'
import { Login } from './pages/Login'
import { Admin } from './pages/Admin'
import { useWebSocket } from './hooks/useWebSocket'
import { startAutoSave, stopAutoSave } from './services/autoSave'

function App() {
  useWebSocket()
  
  useEffect(() => {
    // Iniciar guardado automático a Supabase
    startAutoSave()
    
    // Limpiar al desmontar
    return () => stopAutoSave()
  }, [])
  
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </Router>
  )
}

export default App
```

---

## 🎉 ¡Listo!

Ahora tu aplicación:

✅ Se conecta a Supabase  
✅ Guarda datos cada 10 minutos automáticamente  
✅ Muestra datos en tiempo real en `DailyHistoryTable`  
✅ Actualiza la tabla cuando hay cambios en Supabase  

---

## 🧪 Probar que Funciona

1. **Inicia tu app**: `npm run dev`
2. **Abre la consola del navegador** (F12)
3. Deberías ver: "🚀 Guardado automático iniciado"
4. Cada 10 minutos verás: "✅ Datos guardados en Supabase"
5. Ve a Supabase → **Table Editor** → `daily_records` para ver los datos

---

## 📝 Notas

- Los datos se guardan usando `upsert`, por lo que si ya existe un registro para la fecha, se actualiza
- Para probar más rápido, cambia `600000` a `60000` (1 minuto) en `autoSave.ts`
- La tabla se actualiza automáticamente gracias a Realtime de Supabase
- Si quieres ajustar la seguridad, modifica las políticas RLS en Supabase

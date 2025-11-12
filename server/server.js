import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { SerialPort } from 'serialport'
import { ReadlineParser } from '@serialport/parser-readline'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Función para actualizar API pública
async function updatePublicAPI(currentData, isConnected, dailyRecords) {
  try {
    const response = await fetch('http://localhost:3002/update-data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentData,
        isConnected,
        dailyRecords
      })
    })
    return await response.json()
  } catch (error) {
    // Silencioso - la API pública puede no estar corriendo
    console.log('📡 Public API not available')
  }
}

const app = express()
const httpServer = createServer(app)

// Configuración de CORS para producción
const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'https://tu-dominio.com'  // Reemplazar con tu dominio
]

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"]
  }
})

app.use(cors({
  origin: allowedOrigins
}))
app.use(express.json())

// Configuration
const PORT = process.env.PORT || 3001
let serialPortInstance = null
let isSerialConnected = false
let serialConfig = {
  port: process.env.SERIAL_PORT || (process.platform === 'win32' ? 'COM3' : '/dev/ttyUSB0'),
  baudRate: parseInt(process.env.BAUD_RATE) || 9600
}

// Store daily data
let dailyData = []
let lastDayDistance = null

// Function to list available COM ports
async function listSerialPorts() {
  try {
    const ports = await SerialPort.list()
    return ports.map(port => ({
      path: port.path,
      manufacturer: port.manufacturer,
      serialNumber: port.serialNumber,
      productId: port.productId,
      vendorId: port.vendorId
    }))
  } catch (error) {
    console.error('Error listing ports:', error)
    return []
  }
}

// Calculate risk level based on distance
function calculateRiskLevel(distance) {
  // Adjust these thresholds based on actual sensor installation
  // Lower distance = higher water level = higher risk
  if (distance < 50) {
    return 'danger'
  } else if (distance < 100) {
    return 'warning'
  } else {
    return 'safe'
  }
}

// Calculate water depth
// Assuming sensor is at a fixed height above the riverbed
// You need to configure this based on your actual installation
function calculateDepth(distance) {
  const sensorHeightAboveRiverbed = 500 // cm (5 meters) - ADJUST THIS
  const waterDepth = (sensorHeightAboveRiverbed - distance) / 100 // convert to meters
  return Math.max(0, waterDepth)
}

// Connect to serial port
function connectSerial() {
  if (serialPortInstance && serialPortInstance.isOpen) {
    console.log('Serial port already open')
    return
  }

  try {
    serialPortInstance = new SerialPort({
      path: serialConfig.port,
      baudRate: serialConfig.baudRate,
    })

    const parser = serialPortInstance.pipe(new ReadlineParser({ delimiter: '\n' }))

    serialPortInstance.on('open', () => {
      console.log(`Serial port ${serialConfig.port} opened successfully`)
      isSerialConnected = true
      io.emit('status', { connected: true, message: 'Serial port connected', port: serialConfig.port })
      updatePublicAPI(null, isSerialConnected, dailyData)
    })

    parser.on('data', (data) => {
      try {
        // Parse simple number format from Arduino (e.g., "123.45")
        const trimmedData = data.trim()
        const distance = parseFloat(trimmedData)
        
        // Validate that it's a valid number and in reasonable range
        if (!isNaN(distance) && distance > 0 && distance < 500) {
          const timestamp = new Date()
          const depth = calculateDepth(distance)
          const riskLevel = calculateRiskLevel(distance)

          const sensorData = {
            distance,
            timestamp,
            depth,
            riskLevel
          }

          // Store data
          dailyData.push(sensorData)

          // Keep only last 24 hours of data
          const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
          dailyData = dailyData.filter(d => new Date(d.timestamp) > oneDayAgo)

          // Emit to all connected clients
          io.emit('sensorData', sensorData)
          
          // Update public API
          updatePublicAPI(sensorData, isSerialConnected, dailyData)

          console.log(`Distance: ${distance.toFixed(2)} cm, Depth: ${depth.toFixed(2)} m, Risk: ${riskLevel}`)
        } else {
          console.log(`Invalid data received: ${trimmedData}`)
        }
      } catch (error) {
        console.error('Error parsing serial data:', error)
      }
    })

    serialPortInstance.on('error', (err) => {
      console.error('Serial port error:', err.message)
      isSerialConnected = false
      io.emit('status', { connected: false, error: err.message })
      updatePublicAPI(null, isSerialConnected, dailyData)
    })

    serialPortInstance.on('close', () => {
      console.log('Serial port closed')
      isSerialConnected = false
      io.emit('status', { connected: false, message: 'Serial port closed' })
      updatePublicAPI(null, isSerialConnected, dailyData)
    })

  } catch (error) {
    console.error('Error connecting to serial port:', error.message)
    isSerialConnected = false
    io.emit('status', { connected: false, error: error.message })
    updatePublicAPI(null, isSerialConnected, dailyData)
  }
}

// API Endpoints
// Get available serial ports
app.get('/api/serial/ports', async (req, res) => {
  try {
    const ports = await listSerialPorts()
    res.json({ success: true, ports })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

app.post('/api/serial/connect', async (req, res) => {
  const { port, baudRate } = req.body
  
  if (port) serialConfig.port = port
  if (baudRate) serialConfig.baudRate = parseInt(baudRate)
  
  try {
    // Close existing connection
    if (serialPortInstance && serialPortInstance.isOpen) {
      await new Promise((resolve) => {
        serialPortInstance.close(() => {
          isSerialConnected = false
          resolve()
        })
      })
    }
    
    // Connect to new port
    connectSerial()
    
    // Wait a bit to check if connection was successful
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    res.json({ 
      success: isSerialConnected, 
      connected: isSerialConnected,
      config: serialConfig,
      message: isSerialConnected ? 'Conectado exitosamente' : 'Esperando conexión...'
    })
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      connected: false,
      error: error.message 
    })
  }
})

app.post('/api/serial/disconnect', (req, res) => {
  if (serialPortInstance && serialPortInstance.isOpen) {
    serialPortInstance.close()
    res.json({ success: true, message: 'Serial port disconnected' })
  } else {
    res.json({ success: false, message: 'Serial port not open' })
  }
})

app.get('/api/serial/status', (req, res) => {
  res.json({
    connected: isSerialConnected,
    config: serialConfig,
    port: serialConfig.port
  })
})

app.get('/api/data/daily', (req, res) => {
  res.json({ data: dailyData })
})

// WebSocket connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)
  
  // Send current status
  socket.emit('status', {
    connected: serialPortInstance && serialPortInstance.isOpen
  })
  
  // Send previous day distance if available
  if (lastDayDistance !== null) {
    socket.emit('previousDay', lastDayDistance)
  }
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

// Calculate current daily statistics (sin borrar datos)
function calculateCurrentDailyStats() {
  if (dailyData.length === 0) {
    console.log('No hay datos para calcular estadísticas')
    return null
  }

  const distances = dailyData.map(d => d.distance)
  const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length
  const minDistance = Math.min(...distances)
  const maxDistance = Math.max(...distances)
  const finalDistance = distances[distances.length - 1]
  
  const record = {
    date: new Date().toISOString().split('T')[0],
    finalDistance,
    avgDistance,
    minDistance,
    maxDistance
  }
  
  return record
}

// Emit current daily statistics every 10 minutes
function emitDailyStats() {
  const stats = calculateCurrentDailyStats()
  if (stats) {
    io.emit('dailyStatsUpdate', stats)
    console.log('📊 Estadísticas emitidas (cada 10 min):', {
      fecha: stats.date,
      datos: dailyData.length,
      promedio: stats.avgDistance.toFixed(2)
    })
  }
}

// Save daily data at midnight
function saveDailyRecord() {
  if (dailyData.length > 0) {
    const distances = dailyData.map(d => d.distance)
    const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length
    const minDistance = Math.min(...distances)
    const maxDistance = Math.max(...distances)
    const finalDistance = distances[distances.length - 1]
    
    const record = {
      date: new Date().toISOString().split('T')[0],
      finalDistance,
      avgDistance,
      minDistance,
      maxDistance
    }
    
    lastDayDistance = finalDistance
    
    // Emit to all clients
    io.emit('dailyRecord', record)
    io.emit('previousDay', finalDistance)
    
    console.log('Daily record saved:', record)
    
    // Reset daily data
    dailyData = []
  }
}

// Emit statistics every 10 minutes
setInterval(() => {
  emitDailyStats()
}, 600000) // 10 minutos = 600,000 ms

// Check for midnight every minute
setInterval(() => {
  const now = new Date()
  if (now.getHours() === 0 && now.getMinutes() === 0) {
    saveDailyRecord()
  }
}, 60000)

// Servir archivos estáticos del frontend (producción)
if (process.env.NODE_ENV === 'production') {
  // Servir archivos estáticos desde la carpeta dist del frontend
  app.use(express.static(path.join(__dirname, '../dist')))
  
  // Para cualquier ruta que no sea API, servir index.html (React Router)
  app.get('*', (req, res) => {
    // Excluir rutas de API
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return
    }
    res.sendFile(path.join(__dirname, '../dist/index.html'))
  })
  
  console.log('📁 Serving frontend from:', path.join(__dirname, '../dist'))
}

// Start server
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  console.log(`WebSocket server ready`)
  console.log(`Waiting for serial connection configuration...`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...')
  if (serialPortInstance && serialPortInstance.isOpen) {
    serialPortInstance.close()
  }
  httpServer.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

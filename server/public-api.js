import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'

const app = express()
const httpServer = createServer(app)

// Configuración CORS para frontend público
const io = new Server(httpServer, {
  cors: {
    origin: ["https://flood-control-frontend.onrender.com", "http://localhost:5173"],
    methods: ["GET", "POST"]
  }
})

app.use(cors({
  origin: ["https://flood-control-frontend.onrender.com", "http://localhost:5173"]
}))

// Datos en memoria (se actualizarían desde el backend principal)
let publicData = {
  currentData: {
    distance: 0,
    waterDepth: 0,
    riskLevel: 'safe',
    timestamp: new Date().toISOString()
  },
  isConnected: false,
  lastUpdate: new Date().toISOString(),
  dailyRecords: []
}

// Endpoint para datos públicos
app.get('/api/public-data', (req, res) => {
  res.json({
    success: true,
    data: publicData
  })
})

// Endpoint de health check
app.get('/health', (req, res) => {
  res.json({
    status: 'online',
    lastUpdate: publicData.lastUpdate,
    arduinoConnected: publicData.isConnected,
    timestamp: new Date().toISOString()
  })
})

// WebSocket para tiempo real
io.on('connection', (socket) => {
  console.log('📱 Public client connected:', socket.id)
  
  // Enviar datos actuales inmediatamente
  socket.emit('sensorData', publicData.currentData)
  socket.emit('status', { connected: publicData.isConnected })
  
  // Enviar datos cada segundo
  const interval = setInterval(() => {
    socket.emit('sensorData', publicData.currentData)
    socket.emit('status', { connected: publicData.isConnected })
  }, 1000)
  
  socket.on('disconnect', () => {
    console.log('📱 Public client disconnected:', socket.id)
    clearInterval(interval)
  })
})

// Endpoint para que el backend principal actualice los datos
app.post('/update-data', express.json(), (req, res) => {
  const { currentData, isConnected, dailyRecords } = req.body
  
  if (currentData) {
    publicData.currentData = currentData
    publicData.lastUpdate = new Date().toISOString()
  }
  
  if (typeof isConnected === 'boolean') {
    publicData.isConnected = isConnected
  }
  
  if (dailyRecords) {
    publicData.dailyRecords = dailyRecords
  }
  
  // Emitir a todos los clientes conectados
  io.emit('sensorData', publicData.currentData)
  io.emit('status', { connected: publicData.isConnected })
  
  res.json({ success: true })
})

const PORT = process.env.PUBLIC_PORT || 3002

httpServer.listen(PORT, () => {
  console.log(`🌐 Public API running on port ${PORT}`)
  console.log(`📊 Public endpoint: http://localhost:${PORT}/api/public-data`)
  console.log(`💚 Health check: http://localhost:${PORT}/health`)
  console.log(`🔄 Ready for public connections`)
})

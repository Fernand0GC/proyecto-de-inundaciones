// Configuración de API para diferentes entornos
const getApiUrl = () => {
  // Para producción en modo híbrido: usar API pública expuesta con ngrok
  if (import.meta.env.PROD) {
    return import.meta.env.VITE_API_URL || 'https://tu-ngrok-url.ngrok.io'
  }
  // En desarrollo: backend local completo
  return 'http://localhost:3001'
}

export const API_URL = getApiUrl()
export const WS_URL = getApiUrl()

# Carpeta Public - Archivos Estáticos

## Sonido de Alarma

Para que funcione la alerta sonora cuando se detecte **PELIGRO** de inundación, debes colocar tu archivo de audio en esta carpeta con el siguiente nombre:

```
alarm.wav
```

### Instrucciones:

1. Coloca tu archivo de sonido WAV en esta carpeta (`public/`)
2. Asegúrate de que el archivo se llame exactamente: `alarm.wav`
3. El sonido se reproducirá automáticamente cuando el nivel de riesgo sea **PELIGRO**
4. El sonido se detendrá cuando el nivel de riesgo baje a **PRECAUCIÓN** o **SEGURO**

### Características del sonido de alarma:

- ✅ Se reproduce en bucle mientras haya peligro
- ✅ Se detiene automáticamente cuando ya no hay peligro
- ✅ Funciona en segundo plano mientras usas el dashboard

### Notas:

- El formato debe ser WAV para mejor compatibilidad
- Se recomienda un archivo de audio corto (3-10 segundos) ya que se reproducirá en bucle
- El volumen dependerá del volumen del sistema del usuario

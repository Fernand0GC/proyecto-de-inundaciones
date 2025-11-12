import { useEffect, useRef } from 'react'
import { useFloodStore } from '@/store/useFloodStore'

export function useAlarmSound() {
  const riskLevel = useFloodStore((state) => state.currentData?.riskLevel)
  const audioRef = useRef<HTMLAudioElement>()

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio('/alarm.wav')
      audioRef.current.loop = true
    }

    if (riskLevel === 'danger') {
      audioRef.current.play().catch(console.error)
    } else {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
  }, [riskLevel])
}

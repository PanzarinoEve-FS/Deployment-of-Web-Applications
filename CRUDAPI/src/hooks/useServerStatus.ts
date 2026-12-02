'use client'

// Asks the server "are you up?" (GET /api) when the app opens and every 30 seconds,
// for the dot in the navbar: 'checking', 'online' or 'offline'.
import { useEffect, useState } from 'react'
import api from '../api/client'
import { isCancelled } from '../api/errors'

const EVERY_MS = 30000

export type ServerStatus = 'checking' | 'online' | 'offline'

export function useServerStatus(): ServerStatus {
  const [status, setStatus] = useState<ServerStatus>('checking')

  useEffect(() => {
    const controller = new AbortController()
    const check = () => {
      api
        .get('/', { signal: controller.signal, timeout: 5000 })
        .then(() => setStatus('online'))
        .catch((error: unknown) => {
          if (!isCancelled(error)) setStatus('offline')
        })
    }

    check()
    const timer = setInterval(check, EVERY_MS)
    // Stop checking when the app closes.
    return () => {
      clearInterval(timer)
      controller.abort()
    }
  }, [])

  return status
}

'use client'

// The pallettes for the color form's dropdown and the Colors page's filter.
// status is 'loading', 'ready' or 'error'.
import { useEffect, useState } from 'react'
import { getPalletteOptions, type PalletteOption } from '../api/collections'
import { isCancelled } from '../api/errors'

export type OptionsStatus = 'loading' | 'ready' | 'error'

export function usePalletteOptions(): { status: OptionsStatus; pallettes: PalletteOption[] } {
  const [options, setOptions] = useState<{ status: OptionsStatus; pallettes: PalletteOption[] }>({ status: 'loading', pallettes: [] })

  useEffect(() => {
    const controller = new AbortController()
    getPalletteOptions(controller.signal)
      .then((pallettes) => setOptions({ status: 'ready', pallettes }))
      .catch((error: unknown) => {
        if (!isCancelled(error)) setOptions({ status: 'error', pallettes: [] })
      })
    // Cancel it if the page closes first.
    return () => controller.abort()
  }, [])

  return options
}

import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// The pages use a pretend Next.js router (helpers/router.tsx), since Next.js isn't running.
vi.mock('next/navigation', () => import('./router'))
vi.mock('next/link', () => import('./router'))

// Remove what each test rendered and saved, so the next test starts empty.
afterEach(() => {
  cleanup()
  localStorage.clear()
})

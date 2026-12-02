// localStorage keeps things between page loads. Only the browser has it, so these
// are only called by code that runs in the browser (see context/AuthProvider.tsx).
export function readJSON(key: string, fallback: unknown = null): unknown {
  try {
    const text = localStorage.getItem(key)
    return text === null ? fallback : JSON.parse(text)
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Not saved, so it won't be there after a reload. Nothing else breaks.
  }
}

export function removeItem(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Nothing to remove.
  }
}

export const STORAGE_VERSION = 1

type StoragePayload<T> = {
  version: number
  data: T
  timestamp: number
}

const getStorage = (): Storage | undefined => {
  if (typeof localStorage === 'undefined') {
    return undefined
  }

  return localStorage
}

export const saveToStorage = <T>(key: string, data: T, version: number = STORAGE_VERSION): void => {
  try {
    const storage = getStorage()

    if (!storage) {
      return
    }

    const payload: StoragePayload<T> = {
      version,
      data,
      timestamp: Date.now(),
    }

    storage.setItem(key, JSON.stringify(payload))
  } catch (error) {
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      console.warn('localStorage quota exceeded')

      if (typeof alert === 'function') {
        alert('Storage limit reached. Please clear some data.')
      }
    } else {
      console.error('Failed to save to localStorage:', error)
    }
  }
}

export function loadFromStorage<T>(key: string, version: number, defaultValue: T): T
export function loadFromStorage<T>(key: string, defaultValue: T): T
export function loadFromStorage<T>(key: string, arg2: number | T, arg3?: T): T {
  const version = typeof arg2 === 'number' ? arg2 : STORAGE_VERSION
  const defaultValue = (typeof arg2 === 'number' ? arg3 : arg2) as T

  try {
    const storage = getStorage()

    if (!storage) {
      return defaultValue
    }

    const payload = storage.getItem(key)

    if (!payload) {
      return defaultValue
    }

    const parsed = JSON.parse(payload) as Partial<StoragePayload<T>>

    if (parsed.version !== version) {
      console.warn(`Schema version mismatch for ${key}: expected ${version}, got ${parsed.version}`)
      return defaultValue
    }

    return parsed.data as T
  } catch (error) {
    console.error('Failed to load from localStorage:', error)
    return defaultValue
  }
}

export const removeFromStorage = (key: string): void => {
  try {
    const storage = getStorage()

    if (!storage) {
      return
    }

    storage.removeItem(key)
  } catch (error) {
    console.error('Failed to remove from localStorage:', error)
  }
}

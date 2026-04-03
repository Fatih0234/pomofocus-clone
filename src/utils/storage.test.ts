import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadFromStorage, removeFromStorage, saveToStorage } from './storage'

const createLocalStorageMock = () => {
  const store = new Map<string, string>()

  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value)
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key)
    }),
    clear: vi.fn(() => {
      store.clear()
    }),
  }
}

describe('storage', () => {
  const localStorageMock = createLocalStorageMock()

  beforeEach(() => {
    localStorageMock.clear()
    vi.stubGlobal('localStorage', localStorageMock)
    vi.stubGlobal('alert', vi.fn())
    vi.clearAllMocks()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('should save and load data', () => {
    const data = { foo: 'bar', num: 42 }

    saveToStorage('test', data, 1)

    const loaded = loadFromStorage('test', 1, {})

    expect(loaded).toEqual(data)
  })

  it('should handle quota exceeded errors gracefully', () => {
    const quotaError = new Error('quota exceeded')
    quotaError.name = 'QuotaExceededError'
    localStorageMock.setItem.mockImplementationOnce(() => {
      throw quotaError
    })

    expect(() => saveToStorage('test', { foo: 'bar' }, 1)).not.toThrow()
    expect(console.warn).toHaveBeenCalledWith('localStorage quota exceeded')
  })

  it('should return default value for missing key', () => {
    const defaultValue = { default: true }

    const loaded = loadFromStorage('nonexistent', 1, defaultValue)

    expect(loaded).toEqual(defaultValue)
  })

  it('should return default value for version mismatch', () => {
    const data = { foo: 'bar' }

    saveToStorage('test', data, 1)

    const loaded = loadFromStorage('test', 2, { migrated: true })

    expect(loaded).toEqual({ migrated: true })
  })

  it('should return default value for invalid JSON', () => {
    localStorage.setItem('test', '{bad json')

    const loaded = loadFromStorage('test', 1, { fallback: true })

    expect(loaded).toEqual({ fallback: true })
  })

  it('should remove data', () => {
    saveToStorage('test', { foo: 'bar' }, 1)

    removeFromStorage('test')

    const loaded = loadFromStorage('test', 1, null)

    expect(loaded).toBeNull()
  })
})

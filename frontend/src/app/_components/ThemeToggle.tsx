'use client'

import { useSyncExternalStore } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { THEME_STORAGE_KEY, type ThemePreference } from './theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'
const listeners = new Set<() => void>()

function readPreference(): ThemePreference {
  const value = document.documentElement.getAttribute('data-theme-pref')
  return value === 'light' || value === 'dark' ? value : 'system'
}

function applyTheme(pref: ThemePreference) {
  const root = document.documentElement
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia(DARK_QUERY).matches)
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
  root.setAttribute('data-theme-pref', pref)
  root.style.colorScheme = dark ? 'dark' : 'light'
  // Browser bar / PWA status bar follow the chosen theme, not only the OS setting.
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', dark ? '#030712' : '#ffffff'))
  listeners.forEach(listener => listener())
}

export function setThemePreference(pref: ThemePreference) {
  try {
    if (pref === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, pref)
  } catch {
    // Storage can be unavailable (private mode); the choice still applies to this page.
  }
  applyTheme(pref)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const media = window.matchMedia(DARK_QUERY)
  const onSystemChange = () => {
    if (readPreference() === 'system') applyTheme('system')
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return
    const value = event.newValue
    applyTheme(value === 'light' || value === 'dark' ? value : 'system')
  }
  media.addEventListener('change', onSystemChange)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    media.removeEventListener('change', onSystemChange)
    window.removeEventListener('storage', onStorage)
  }
}

const getServerSnapshot = (): ThemePreference => 'system'

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, readPreference, getServerSnapshot)
}

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Sáng', Icon: Sun },
  { value: 'dark', label: 'Tối', Icon: Moon },
  { value: 'system', label: 'Hệ thống', Icon: Monitor },
]

export function ThemeToggle({ className = '' }: { className?: string }) {
  const current = useThemePreference()

  return (
    <div role="radiogroup" aria-label="Giao diện" className={`theme-switch ${className}`}>
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={current === value}
          aria-label={label}
          title={`Giao diện: ${label}`}
          onClick={() => setThemePreference(value)}
        >
          <Icon className="h-[15px] w-[15px]" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

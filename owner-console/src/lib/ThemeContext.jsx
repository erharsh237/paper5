import React, { createContext, useContext, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

const CONSOLE_THEME_KEY = 'paper5_console_theme'

function getInitialConsoleTheme() {
  if (typeof window === 'undefined') return 'light'
  const saved = localStorage.getItem(CONSOLE_THEME_KEY) || localStorage.getItem('paper5_theme')
  return saved === 'dark' ? 'dark' : 'light'
}

const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  setTheme: () => {}
})

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialConsoleTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.body.setAttribute('data-theme', theme)
    localStorage.setItem(CONSOLE_THEME_KEY, theme)
  }, [theme])

  const applyThemeWithTransition = (nextTheme, event) => {
    const resolved = nextTheme === 'dark' ? 'dark' : 'light'
    if (resolved === theme) return

    if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function') {
      setThemeState(resolved)
      return
    }

    const root = document.documentElement
    const x = typeof event?.clientX === 'number' ? event.clientX : window.innerWidth / 2
    const y = typeof event?.clientY === 'number' ? event.clientY : window.innerHeight / 2
    root.style.setProperty('--theme-tx', `${x}px`)
    root.style.setProperty('--theme-ty', `${y}px`)
    root.classList.add('theme-transitioning')

    try {
      const transition = document.startViewTransition(() => {
        flushSync(() => {
          setThemeState(resolved)
        })
        root.setAttribute('data-theme', resolved)
        document.body.setAttribute('data-theme', resolved)
      })
      transition.finished.finally(() => {
        root.classList.remove('theme-transitioning')
      })
    } catch {
      root.classList.remove('theme-transitioning')
      setThemeState(resolved)
    }
  }

  const toggleTheme = (event) => {
    applyThemeWithTransition(theme === 'light' ? 'dark' : 'light', event)
  }

  const setTheme = (newTheme, event) => {
    if (newTheme === 'dark' || newTheme === 'light') {
      applyThemeWithTransition(newTheme, event)
    }
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}

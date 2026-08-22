import { ref, watch } from 'vue'

export type ThemeName = 'light' | 'dark'

const STORAGE_KEY = 'whiteboard:theme'

function initialTheme(): ThemeName {

  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const theme = ref<ThemeName>(initialTheme())

function applyTheme(value: ThemeName): void {

  const root = document.documentElement
  root.dataset.theme = value
  // Our own whiteboard CSS variables key off this class. The app-wide dark mode
  // is owned by Nuxt UI / `useUiLayout` (the `dark` class), so we deliberately
  // do not touch that here.
  root.classList.toggle('app-dark', value === 'dark')
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', value === 'dark' ? '#0b0f19' : '#f8fafc')
}

applyTheme(theme.value)

watch(theme, (value) => {
  applyTheme(value)
  localStorage.setItem(STORAGE_KEY, value)
})

/** Shared singleton so every component reads the same theme. */
export function useTheme() {
  return {
    theme,
    toggle: () => {
      theme.value = theme.value === 'dark' ? 'light' : 'dark'
    },
    /** Set without echoing back to peers (used when applying a remote change). */
    set: (value: ThemeName) => {
      theme.value = value
    }
  }
}

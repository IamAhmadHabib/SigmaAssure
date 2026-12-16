import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import { App } from './App'
import { applyTheme, readTheme } from './workspace'
import './styles.css'
import './workspace-panels.css'

const theme = readTheme()
applyTheme(theme)

createRoot(document.getElementById('root')!).render(
  <StrictMode><App initialTheme={theme} /></StrictMode>,
)

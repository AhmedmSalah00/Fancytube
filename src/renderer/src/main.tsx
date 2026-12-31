import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/cairo/index.css'
import '@fontsource-variable/playfair-display/wght-italic.css'
import './i18n'
import './styles/tokens.css'
import './styles/base.css'
import './styles/shell.css'
import './styles/welcome.css'
import './styles/home.css'
import './styles/browse.css'
import './styles/settings.css'
import './styles/pages.css'
import App from './App'

const container = document.getElementById('root')

if (!container) {
  throw new Error('Root element #root was not found.')
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>
)

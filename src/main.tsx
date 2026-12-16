import { createRoot } from 'react-dom/client'
import '@fontsource/noto-serif-tibetan/400.css'
import './style.css'
import { App } from './ui/App'

createRoot(document.getElementById('root')!).render(<App />)

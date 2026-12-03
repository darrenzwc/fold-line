import { createRoot } from 'react-dom/client'
import '@fontsource/baskervville/latin-400.css'
import '@fontsource/baskervville/latin-400-italic.css'
import '@fontsource/source-sans-3/latin-400.css'
import './board.css'
import { Board } from './Board'

createRoot(document.getElementById('root')!).render(<Board />)

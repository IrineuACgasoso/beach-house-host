import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Painel from './features/admin/Painel.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Painel />
  </StrictMode>,
)

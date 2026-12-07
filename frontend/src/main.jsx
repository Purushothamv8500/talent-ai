import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AppCandidate from './AppCandidate.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppCandidate />
  </StrictMode>,
)

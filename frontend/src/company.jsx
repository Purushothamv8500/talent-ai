import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AppCompany from './AppCompany.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppCompany />
  </StrictMode>,
)

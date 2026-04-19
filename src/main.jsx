import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

// Simple localStorage-based storage so the app works without Claude's storage API
window.storage = {
  get: async (key) => {
    const val = localStorage.getItem(key)
    return val ? { value: val } : null
  },
  set: async (key, value) => {
    localStorage.setItem(key, value)
    return { value }
  },
  delete: async (key) => {
    localStorage.removeItem(key)
    return { deleted: true }
  },
  list: async (prefix) => {
    const keys = Object.keys(localStorage).filter(k => !prefix || k.startsWith(prefix))
    return { keys }
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import store from './store'
import App from './App.jsx'
import BackendWakeGate from './components/BackendWakeGate.jsx'
import './index.css'

try {
  if (localStorage.getItem('theme') === 'dark') {
    document.documentElement.classList.add('dark')
  }
} catch {
  // ignore storage access errors
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <BackendWakeGate>
          <App />
        </BackendWakeGate>
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import store from './store';
import App from './App.jsx';
import BackendWakeGate from './components/BackendWakeGate.jsx';
import ToastProvider from './components/ToastProvider.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ToastProvider>
          <BackendWakeGate>
            <ErrorBoundary>
              <ScrollToTop />
              <App />
            </ErrorBoundary>
          </BackendWakeGate>
        </ToastProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);

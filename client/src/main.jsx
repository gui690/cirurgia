import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { SessaoProvider } from './sessao.jsx';
import { ToastProvider } from './components/ui.jsx';
import './styles.css';
import { iniciarNativo } from './nativo.js';
import { ehApp } from './api.js';

iniciarNativo();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SessaoProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </SessaoProvider>
    </BrowserRouter>
  </StrictMode>
);

// Torna o Elo instalável como aplicativo (só na versão compilada, não durante o desenvolvimento).
if ('serviceWorker' in navigator && import.meta.env.PROD && !ehApp) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

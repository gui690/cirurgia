import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { SessaoProvider } from './sessao.jsx';
import { ToastProvider } from './components/ui.jsx';
import './styles.css';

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

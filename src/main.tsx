import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import { I18nProvider } from './i18n';
import { useAppStore } from './store';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>,
);

// PR14/PR15: seed dei dati demo all'avvio — storico ricerche con i mock (AAPL, GOOGL,
// META, NVDA) + valori demo in Portfolio e Journal. Idempotente: inserisce solo le
// voci mancanti (mai sovrascrive, mai reinserisce ciò che l'utente ha eliminato).
// L'hydration di zustand/persist da localStorage è sincrona, quindi getState() è già popolato.
useAppStore.getState().seedMockHistory();
useAppStore.getState().seedDemoData();

// PR16: registrazione del service worker (solo build di produzione) — webapp offline/installabile
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL,
    });

    // BACKLOG Step 2: refresh automatico su nuova versione — lo SW generato ha
    // skipWaiting+clientsClaim (vite.config.ts), quindi al nuovo deploy il SW prende
    // subito il controllo e la pagina si ricarica da sola (niente più app vecchia riaperta)
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    // controllo nouvelles versiones anche con app aperta (ogni ora)
    setInterval(() => {
      navigator.serviceWorker.getRegistration().then((r) => r?.update());
    }, 60 * 60 * 1000);
  });
}

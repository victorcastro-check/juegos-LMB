import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { StoreProvider } from './lib/store';
import './styles.css';

createRoot(document.getElementById('root')!).render(<StoreProvider><App /></StoreProvider>);

// Modo PWA: solo en la app independiente (GitHub Pages u otro hosting HTTPS), no dentro de Claude.
if (!(window as any).claude && window.top === window.self && location.protocol === 'https:') {
  try {
    const l = document.createElement('link'); l.rel = 'manifest'; l.href = './manifest.webmanifest'; document.head.appendChild(l);
    navigator.serviceWorker?.register('./sw.js').catch(() => {});
  } catch { /* sin PWA */ }
}

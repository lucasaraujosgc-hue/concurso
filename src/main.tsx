import { createRoot } from 'react-dom/client';
import './fonts.css';
import './styles.css';
import App from './App';
import { loadStore } from './lib/store';

void loadStore().then(() => createRoot(document.getElementById('root')!).render(<App />));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
  void navigator.storage?.persist?.();
}

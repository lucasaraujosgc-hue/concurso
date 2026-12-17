import { createRoot } from 'react-dom/client';
import './fonts.css';
import './styles.css';
import './v1.css';
import App from './App';
import { checkDay, loadStore } from './lib/store';

void loadStore().then(() => createRoot(document.getElementById('root')!).render(<App />));

// o app costuma ficar aberto no tablet de um dia para o outro
document.addEventListener('visibilitychange', checkDay);
window.setInterval(checkDay, 60_000);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
  void navigator.storage?.persist?.();
}

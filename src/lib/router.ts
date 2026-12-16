import { useSyncExternalStore } from 'react';

const current = () => window.location.hash.replace(/^#/, '') || '/';
const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
export function useRoute() {
  const path = useSyncExternalStore(subscribe, current);
  const [name, query = ''] = path.split('?');
  return { path, parts: name.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(query) };
}
export function go(to: string) {
  window.location.hash = '#' + to;
}
export function back(fallback = '/') {
  if (window.history.length > 1) window.history.back();
  else go(fallback);
}
export const toast = (msg: string) => window.dispatchEvent(new CustomEvent('tf-toast', { detail: msg }));

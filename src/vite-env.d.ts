/// <reference types="vite/client" />
declare module 'virtual:content' {
  const c: import('./content/types').Content;
  export default c;
}
declare module 'virtual:leis' {
  /** texto de cada norma, baixado só quando é usado: [página, [artigo, dispositivos]] */
  const m: Record<string, () => Promise<{ default: [string, [string, import('./content/leis').Disp[]][]][] }>>;
  export default m;
}

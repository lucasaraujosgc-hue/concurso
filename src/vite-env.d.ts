/// <reference types="vite/client" />
declare module 'virtual:content' {
  const c: import('./content/types').Content;
  export default c;
}

export const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const diffDays = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
export const br = (s: string) => s.split('-').reverse().join('/');
export const brShort = (s: string) => s.slice(8, 10) + '/' + s.slice(5, 7);
const WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const longDate = (s: string) => `${WD[parse(s).getDay()]}, ${parse(s).getDate()} de ${MO[parse(s).getMonth()]}`;
export function relative(s: string) {
  const n = diffDays(today(), s);
  if (n < -1) return `há ${-n} dias`;
  if (n === -1) return 'ontem';
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  return n < 60 ? `em ${n} dias` : `em ${Math.round(n / 30)} meses`;
}
export const hm = (min: number) => {
  const m = Math.round(min);
  return m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)}` : `${m / 60} h`;
};

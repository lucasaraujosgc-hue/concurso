// IndexedDB mínimo: uma tabela de registros {k, v, dirty}.
export interface Row {
  k: string;
  v: any;
  dirty?: 1;
}

let dbp: Promise<IDBDatabase> | null = null;
function open() {
  dbp ??= new Promise((ok, fail) => {
    const r = indexedDB.open('trilha-fiscal', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'k' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  return dbp;
}

const wait = <T>(r: IDBRequest<T>) =>
  new Promise<T>((ok, fail) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });

/** Tudo, menos a tinta (pesada), que é lida sob demanda. */
export async function loadLight(): Promise<Row[]> {
  const st = (await open()).transaction('docs').objectStore('docs');
  const [a, b] = await Promise.all([wait(st.getAll(IDBKeyRange.upperBound('ink:', true))), wait(st.getAll(IDBKeyRange.lowerBound('ink;')))]);
  return [...a, ...b];
}
export async function inkKeys(): Promise<{ k: string; dirty: boolean }[]> {
  const st = (await open()).transaction('docs').objectStore('docs');
  const rows: { k: string; dirty: boolean }[] = [];
  await new Promise<void>((ok, fail) => {
    const r = st.openCursor(IDBKeyRange.bound('ink:', 'ink;', false, true));
    r.onsuccess = () => {
      const c = r.result;
      if (!c) return ok();
      rows.push({ k: c.value.k, dirty: !!c.value.dirty });
      c.continue();
    };
    r.onerror = () => fail(r.error);
  });
  return rows;
}
export async function readRow(k: string): Promise<Row | undefined> {
  return wait((await open()).transaction('docs').objectStore('docs').get(k));
}
export async function readMany(keys: string[]): Promise<Row[]> {
  const st = (await open()).transaction('docs').objectStore('docs');
  return (await Promise.all(keys.map((k) => wait<Row | undefined>(st.get(k))))).filter((r): r is Row => !!r);
}
export async function writeRows(rows: Row[]) {
  const tx = (await open()).transaction('docs', 'readwrite');
  const st = tx.objectStore('docs');
  for (const r of rows) st.put(r);
  await new Promise<void>((ok, fail) => {
    tx.oncomplete = () => ok();
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}
export async function clearAll() {
  const tx = (await open()).transaction('docs', 'readwrite');
  tx.objectStore('docs').clear();
  await new Promise<void>((ok) => (tx.oncomplete = () => ok()));
}
export async function deleteRows(keys: string[]) {
  if (!keys.length) return;
  const tx = (await open()).transaction('docs', 'readwrite');
  const st = tx.objectStore('docs');
  for (const k of keys) st.delete(k);
  await new Promise<void>((ok, fail) => {
    tx.oncomplete = () => ok();
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}
export async function allKeys(): Promise<string[]> {
  return (await wait((await open()).transaction('docs').objectStore('docs').getAllKeys())) as string[];
}

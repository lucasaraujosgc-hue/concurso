// Servidor da Trilha Fiscal: serve o app (pasta dist) e guarda o progresso.
//   PORT          porta HTTP (padrão 8080)
//   APP_PASSWORD  senha de acesso (obrigatória em produção)
//   DATA_DIR      pasta do banco SQLite (padrão ./data)
import express from 'express';
import compression from 'compression';
import { execFile } from 'node:child_process';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { docCount, kvGet, kvSet, resetProgress, sync } from './db.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const PASSWORD = process.env.APP_PASSWORD || '';
const PROD = process.env.NODE_ENV === 'production';
const VERSION = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;

let salt = kvGet('auth.salt');
if (!salt) {
  salt = randomBytes(16).toString('hex');
  kvSet('auth.salt', salt);
}
const sha = (s) => createHash('sha256').update(s).digest('hex');
const TOKEN = PASSWORD ? sha(`${PASSWORD}:${salt}`) : '';
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function isAuthed(req) {
  if (!PASSWORD) return !PROD;
  const h = req.get('authorization') ?? '';
  return same(h.startsWith('Bearer ') ? h.slice(7) : '', TOKEN);
}
function requireAuth(req, res, next) {
  if (PROD && !PASSWORD) return res.status(503).json({ error: 'Defina a variável APP_PASSWORD no servidor para ativar a sincronização.' });
  if (isAuthed(req)) return next();
  res.status(401).json({ error: 'Senha necessária' });
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // o Easypanel (Traefik) fica na frente
app.use(compression());

const api = express.Router();
api.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

api.get('/status', (req, res) => {
  const authed = isAuthed(req);
  res.json({ ok: true, version: VERSION, setup: PROD && !PASSWORD, authRequired: !!PASSWORD, authed, docs: authed ? docCount() : undefined });
});

const attempts = new Map();
api.post('/login', express.json({ limit: '4kb' }), (req, res) => {
  if (!PASSWORD) return res.status(PROD ? 503 : 200).json(PROD ? { error: 'Defina APP_PASSWORD no servidor.' } : { token: '' });
  const now = Date.now();
  for (const [ip, a] of attempts) if (now - a.t > 15 * 60 * 1000) attempts.delete(ip);
  const ip = req.ip ?? 'x';
  const a = attempts.get(ip) ?? { n: 0, t: now };
  if (a.n >= 10) return res.status(429).json({ error: 'Muitas tentativas. Aguarde 15 minutos.' });
  if (!same(sha(String(req.body?.password ?? '')), sha(PASSWORD))) {
    a.n++;
    attempts.set(ip, a);
    return res.status(401).json({ error: 'Senha incorreta' });
  }
  attempts.delete(ip);
  res.json({ token: TOKEN });
});

api.post('/sync', requireAuth, express.json({ limit: '40mb' }), (req, res) => {
  const { rev, docs, gen } = req.body ?? {};
  if (!Number.isInteger(rev) || rev < 0 || !Array.isArray(docs)) return res.status(400).json({ error: 'Pedido inválido' });
  res.json(sync(rev, docs, Number.isInteger(gen) ? gen : 0));
});

/** Zera o progresso (aulas, respostas, dias, simulados…) e mantém ajustes, notas e provas importadas. */
api.post('/reset', requireAuth, (_req, res) => res.json(resetProgress()));

/** Extrai o texto de um PDF de prova. Dois modos, porque as bancas usam duas colunas. */
const pdftotext = (args, buf) =>
  new Promise((ok, fail) => {
    const p = execFile('pdftotext', [...args, '-enc', 'UTF-8', '-', '-'], { timeout: 60_000, maxBuffer: 40 * 1024 * 1024 }, (e, out) => (e ? fail(e) : ok(out)));
    p.stdin.on('error', () => {});
    p.stdin.end(buf);
  });
async function extract(buf, res) {
  if (!Buffer.isBuffer(buf) || buf.subarray(0, 1024).indexOf('%PDF') < 0) return res.status(400).json({ error: 'O arquivo não é um PDF.' });
  try {
    const [flow, raw] = await Promise.all([pdftotext([], buf), pdftotext(['-raw'], buf)]);
    if (raw.replace(/\s/g, '').length < 20) return res.status(422).json({ error: 'Este PDF é uma imagem escaneada, sem texto. Use o PDF original da banca ou cole o texto.' });
    res.json({ flow, raw });
  } catch (e) {
    const missing = e?.code === 'ENOENT';
    res.status(missing ? 501 : 422).json({ error: missing ? 'O leitor de PDF (poppler-utils) não está instalado no servidor. Cole o texto da prova.' : 'Não consegui ler este PDF. Cole o texto da prova.' });
  }
}
api.post('/pdf', requireAuth, express.raw({ type: 'application/pdf', limit: '40mb' }), (req, res) => extract(req.body, res));

/** Baixa a prova direto do site da banca. Só aceita os sites das bancas, para o servidor não buscar qualquer endereço. */
const HOSTS = new Set(['conhecimento.fgv.br', 'www.cesgranrio.org.br', 'cesgranrio.org.br', 'www.concursosfcc.com.br']);
const MAX = 40 * 1024 * 1024;
api.post('/pdf-url', requireAuth, express.json({ limit: '4kb' }), async (req, res) => {
  let url;
  try {
    url = new URL(String(req.body?.url ?? ''));
  } catch {
    return res.status(400).json({ error: 'Endereço inválido.' });
  }
  if (url.protocol !== 'https:' || !HOSTS.has(url.hostname)) return res.status(400).json({ error: 'Só baixo provas dos sites das bancas.' });
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(60_000), headers: { 'User-Agent': 'Mozilla/5.0 TrilhaFiscal' } });
    if (!HOSTS.has(new URL(r.url).hostname)) return res.status(400).json({ error: 'A banca redirecionou para outro site.' });
    if (!r.ok) return res.status(502).json({ error: r.status === 404 ? 'A banca tirou este arquivo do ar (erro 404).' : `O site da banca respondeu com erro ${r.status}.` });
    if (Number(r.headers.get('content-length') ?? 0) > MAX) return res.status(413).json({ error: 'Arquivo grande demais.' });
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) return res.status(413).json({ error: 'Arquivo grande demais.' });
    await extract(buf, res);
  } catch (e) {
    res.status(502).json({ error: e?.name === 'TimeoutError' ? 'O site da banca demorou demais para responder.' : 'Não consegui baixar o arquivo do site da banca.' });
  }
});

api.use((_req, res) => res.status(404).json({ error: 'Rota não encontrada' }));
api.use((err, _req, res, _next) => {
  const code = err.status ?? (err.message === 'Registro inválido' ? 400 : 500);
  if (code >= 500) console.error(err);
  res.status(code).json({ error: code === 413 ? 'Arquivo grande demais.' : code >= 500 ? 'Erro no servidor' : err.message });
});
app.use('/api', api);

if (!existsSync(join(DIST, 'index.html'))) console.warn('Pasta dist/ não encontrada. Rode "npm run build" antes de "npm start".');
app.use(
  express.static(DIST, {
    setHeaders(res, path) {
      const fixed = path.includes(`${sep}assets${sep}`);
      res.setHeader('Cache-Control', fixed ? 'public, max-age=31536000, immutable' : 'no-cache');
    },
  }),
);
app.use((req, res) => (req.method === 'GET' && !/\.\w+$/.test(req.path) ? res.sendFile(join(DIST, 'index.html')) : res.status(404).end()));

const server = app.listen(PORT, HOST, () => {
  console.log(`Trilha Fiscal v${VERSION} em http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  if (!PASSWORD) console.log(PROD ? 'APP_PASSWORD não definida: a sincronização fica desligada até você definir.' : 'Sem senha (modo de desenvolvimento).');
});
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => server.close(() => process.exit(0)));

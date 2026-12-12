// Máy chủ chạy thử local cho tab Shorten URL: `npm run dev:api` (cổng 8787).
// Dùng kho bộ nhớ (mất khi tắt), Turnstile giả (mã nào cũng qua, trừ "fail"), Safe Browsing giả
// (gắn cờ link có "malware-test"), DNS lọc giả (chặn tên miền có "adult-test"). Khoá quản trị: dev-admin.
// Đặt SAFE_BROWSING_KEY=... khi chạy để dùng Safe Browsing thật.
import { createServer } from 'node:http';
import { createHash, randomInt } from 'node:crypto';
import { DEFAULT_LIMITS, makeHandlers } from './lib/handlers.js';
import { withCors } from './lib/http.js';
import { safeBrowsingLookup } from './lib/remote.js';
import { MemoryStore } from './lib/store.js';

const PORT = Number(process.env.PORT ?? 8787);
const sbKey = process.env.SAFE_BROWSING_KEY ?? '';
const h = makeHandlers({
  store: new MemoryStore(),
  now: () => Date.now(),
  random: () => randomInt(0, 2 ** 32) / 2 ** 32,
  hashIp: (ip) => createHash('sha256').update(`dev|${ip}`).digest('hex').slice(0, 24),
  verifyTurnstile: async (token) => token !== '' && token !== 'fail',
  safeBrowsing: async (urls) =>
    sbKey ? safeBrowsingLookup(sbKey, urls) : new Set(urls.filter((u) => u.includes('malware-test'))),
  familyDns: async (host) => (host.includes('adult-test') ? 'unsafe' : 'safe'),
  adminKeyMatches: (key) => key === 'dev-admin',
  cronSecret: 'dev-cron',
  shortBase: `http://localhost:${PORT}/short/`,
  selfHosts: ['localhost', 'edtechcorner.com', 'www.edtechcorner.com'],
  limits: { ...DEFAULT_LIMITS, perHour: Number(process.env.LIMIT_PER_HOUR ?? DEFAULT_LIMITS.perHour) },
});

const origins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'];
const routes: Record<string, (req: Request) => Promise<Response>> = {
  '/api/short/create': withCors(origins, 'POST', h.create),
  '/api/short/check': withCors(origins, 'GET', h.check),
  '/api/short/report': withCors(origins, 'POST', h.report),
  '/api/short/admin': withCors(origins, 'POST', h.admin),
  '/api/cron/rescan': (req) => h.rescan(req),
};

createServer(async (nodeReq, nodeRes) => {
  const url = new URL(nodeReq.url ?? '/', `http://localhost:${PORT}`);
  const chunks: Buffer[] = [];
  for await (const c of nodeReq) chunks.push(c as Buffer);
  const headers = new Headers();
  for (const [k, v] of Object.entries(nodeReq.headers)) if (typeof v === 'string') headers.set(k, v);
  headers.set('x-forwarded-for', nodeReq.socket.remoteAddress ?? '127.0.0.1');
  const req = new Request(url, {
    method: nodeReq.method,
    headers,
    body: ['GET', 'HEAD', 'OPTIONS'].includes(nodeReq.method ?? 'GET') ? undefined : Buffer.concat(chunks),
  });
  const route = routes[url.pathname] ?? (/^\/(short|go)\//.test(url.pathname) ? h.go : null);
  const res = route ? await route(req) : new Response('not found', { status: 404 });
  nodeRes.writeHead(res.status, Object.fromEntries(res.headers));
  nodeRes.end(Buffer.from(await res.arrayBuffer()));
  console.log(`${nodeReq.method} ${url.pathname}${url.search} → ${res.status}`);
}).listen(PORT, () => console.log(`Shorten API (dev) http://localhost:${PORT}`));

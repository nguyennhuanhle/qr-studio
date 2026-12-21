// Gọi thật các handler của dịch vụ rút gọn (kho bộ nhớ, Turnstile/Safe Browsing giả) và in mã HTTP + nội dung trả về
// cho từng use case. Không assert: người xem tự đối chiếu với use-cases.md.
//   npx tsx scripts/short-api.ts
import { DEFAULT_LIMITS, makeHandlers } from '../server/lib/handlers.js';
import { MemoryStore } from '../server/lib/store.js';

const store = new MemoryStore();
let clock = Date.UTC(2026, 11, 12, 3, 0, 0); // 10:00 giờ Việt Nam
let sbDown = false;
let seq = 0;
const h = makeHandlers({
  store,
  now: () => clock,
  random: () => ((seq = (seq * 1103515245 + 12345) % 2 ** 31) / 2 ** 31),
  hashIp: (ip) => `h(${ip})`,
  verifyTurnstile: async (token) => token === 'ok',
  safeBrowsing: async (urls) => {
    if (sbDown) throw new Error('timeout');
    return new Set(urls.filter((u) => u.includes('phishing-demo')));
  },
  familyDns: async (host) => (host.includes('adult-demo') ? 'unsafe' : 'safe'),
  adminKeyMatches: (k) => k === 'secret-admin',
  cronSecret: 'cron-secret',
  shortBase: 'https://edtechcorner.com/short/',
  selfHosts: ['edtechcorner.com', 'www.edtechcorner.com', 'edtechcorner-short.vercel.app'],
  limits: { ...DEFAULT_LIMITS },
});
store.now = () => clock;

const BASE = 'https://edtechcorner-short.vercel.app';
const post = (path: string, body: unknown, ip = '1.1.1.1') =>
  new Request(BASE + path, { method: 'POST', headers: { 'x-real-ip': ip, 'content-type': 'application/json' }, body: JSON.stringify(body) });
const get = (path: string, ip = '1.1.1.1', headers: Record<string, string> = {}) => new Request(BASE + path, { headers: { 'x-real-ip': ip, ...headers } });

async function show(label: string, res: Response) {
  const loc = res.headers.get('location');
  const type = res.headers.get('content-type') ?? '';
  let body = '';
  if (type.includes('json')) body = await res.text();
  else if (type.includes('html')) body = ((await res.text()).match(/<h1>(.*?)<\/h1>/)?.[1] ?? '') + ' (trang HTML)';
  console.log(`${label.padEnd(58)} → ${res.status}${loc ? ` Location: ${loc}` : ''} ${body}`);
  if (res.headers.get('cache-control') && res.status === 302) console.log(`${''.padEnd(61)}Cache-Control: ${res.headers.get('cache-control')}`);
}

const create = (url: string, slug = '', ip = '1.1.1.1', token = 'ok') => h.create(post('/api/short/create', { url, slug, token }, ip));

console.log('\n=== Tạo link (UC-29, UC-30) ===');
await show('UC-29 tên ngẫu nhiên', await create('https://forms.gle/AbCdEf123'));
await show('UC-30 tên tự đặt "Hội thảo 2026"', await create('docs.google.com/forms/d/e/1FAIpQ/viewform', 'Hội thảo 2026'));
await show('LO-19 tên đã có "hoi-thao-2026"', await create('https://example.com/a', 'hoi-thao-2026', '2.2.2.2'));

console.log('\n=== Kiểm tra tên khi đang gõ (UC-30, LO-19→21) ===');
for (const s of ['bai-tap-lon', 'hoi-thao-2026', 'ab', 'abc--d', 'admin', 'text2forms', 'ph4n-d0ng', 'vietcombank-otp', 'Đăng ký môn'])
  await show(`check "${s}"`, await h.check(get(`/api/short/check?slug=${encodeURIComponent(s)}`)));

console.log('\n=== Tên bị chặn khi tạo (KT-15→17, LO-20/21) ===');
await show('KT-15 tên 3 ký tự "abc"', await create('https://example.com', 'abc', '3.3.3.1'));
await show('KT-17 tên dành riêng "login"', await create('https://example.com', 'login', '3.3.3.1'));
await show('KT-16 tên bị lọc "casino-online"', await create('https://example.com', 'casino-online', '3.3.3.1'));

console.log('\n=== Link đích bị chặn (KT-19, LO-22) ===');
const targets: Array<[string, string]> = [
  ['scheme', 'javascript:alert(1)'],
  ['dài > 2000', 'https://example.com/?q=' + 'a'.repeat(2000)],
  ['có user/mật khẩu', 'https://user:pass@example.com'],
  ['địa chỉ IP', 'http://192.168.1.1/admin'],
  ['localhost', 'http://localhost:3000'],
  ['vòng lặp', 'https://edtechcorner.com/short/abc'],
  ['trang khác của edtechcorner (được)', 'https://edtechcorner.com/apps.html'],
  ['dịch vụ rút gọn khác', 'https://bit.ly/3xyz'],
  ['tên miền nhà cái', 'https://fb88vn.com/khuyen-mai'],
  ['từ khoá cờ bạc trong tên miền', 'https://nhacaiuytin.info'],
  ['Safe Browsing gắn cờ', 'https://phishing-demo.example.org/login'],
  ['DNS gia đình chặn', 'https://adult-demo.example.net'],
  ['link tiếng Việt (được)', 'https://vi.wikipedia.org/wiki/Mã_QR'],
  ['link app edtechcorner 15.000 ký tự (được)', 'https://edtechcorner.com/apps/text2tienganhthpt/#quiz=1.' + 'a'.repeat(15000)],
  ['link play.edtechcorner.com 15.000 ký tự (được)', 'https://play.edtechcorner.com/#1.' + 'b'.repeat(15000)],
  ['link app edtechcorner > 16000', 'https://edtechcorner.com/apps/text2tryhard/#quiz=1.' + 'c'.repeat(16000)],
  ['trang edtechcorner ngoài /apps/ > 2000', 'https://edtechcorner.com/about.html#' + 'd'.repeat(2000)],
  ['http://edtechcorner.com/apps/ > 2000', 'http://edtechcorner.com/apps/x/#' + 'e'.repeat(2000)],
  ['giả mạo edtechcorner.com.evil.io > 2000', 'https://edtechcorner.com.evil.io/apps/#' + 'f'.repeat(2000)],
];
let ipN = 10;
for (const [label, url] of targets) await show(`KT-19 ${label}`, await create(url, '', `4.4.4.${ipN++}`));

console.log('\n=== Turnstile, Safe Browsing lỗi, trùng tên cùng lúc (KT-21, LO-25, LO-26) ===');
await show('KT-21 Turnstile sai', await create('https://example.com', '', '5.5.5.5', 'bad'));
await show('KT-21 không có mã Turnstile', await create('https://example.com', '', '5.5.5.5', ''));
sbDown = true;
await show('LO-25 Safe Browsing không trả lời', await create('https://example.com/x', 'thu-sb-loi', '5.5.5.6'));
sbDown = false;
await show('LO-25 sau đó, tên "thu-sb-loi" vẫn còn trống', await h.check(get('/api/short/check?slug=thu-sb-loi')));
const [a, b] = await Promise.all([create('https://a.example.com', 'cung-luc', '6.6.6.1'), create('https://b.example.com', 'cung-luc', '6.6.6.2')]);
await show('LO-26 người A đặt "cung-luc"', a);
await show('LO-26 người B đặt "cung-luc" cùng lúc', b);

console.log('\n=== Giới hạn (KT-20, LO-23) ===');
let last: Response | null = null;
for (let i = 1; i <= 11; i++) last = await create(`https://example.com/p${i}`, '', '7.7.7.7');
await show('KT-20 lần tạo thứ 11 trong 1 giờ, cùng IP', last!);
clock += 3600_000;
await show('KT-20 một giờ sau, cùng IP', await create('https://example.com/p12', '', '7.7.7.7'));

console.log('\n=== Mở link (UC-35, KT-24, LO-28, LO-29) ===');
await show('UC-35 mở /go/hoi-thao-2026', await h.go(get('/go/hoi-thao-2026')));
await show('UC-35 chữ hoa /go/HOI-THAO-2026', await h.go(get('/go/HOI-THAO-2026')));
await show('LO-28 tên không tồn tại', await h.go(get('/go/khong-co-ten-nay')));

console.log('\n=== Báo cáo (UC-33) ===');
await show('UC-33 báo cáo bằng link đầy đủ', await h.report(post('/api/short/report', { link: 'https://edtechcorner.com/short/hoi-thao-2026', reason: 'scam', note: 'Giả form', token: 'ok' })));
await show('UC-33 báo cáo link không tồn tại', await h.report(post('/api/short/report', { link: 'edtechcorner.com/short/khong-co', reason: 'scam', token: 'ok' })));
await show('UC-33 lý do không hợp lệ', await h.report(post('/api/short/report', { link: 'hoi-thao-2026', reason: 'auto', token: 'ok' })));

console.log('\n=== Quản trị (UC-36→40, KT-25) ===');
const adm = (body: Record<string, unknown>, ip = '9.9.9.9') => h.admin(post('/api/short/admin', { key: 'secret-admin', ...body }, ip));
for (let i = 1; i <= 5; i++) await h.admin(post('/api/short/admin', { key: 'sai', action: 'login' }, '8.8.8.8'));
await show('KT-25 sai khoá 5 lần, lần 6 dù đúng khoá', await h.admin(post('/api/short/admin', { key: 'secret-admin', action: 'login' }, '8.8.8.8')));
await show('UC-36 đúng khoá', await adm({ action: 'login' }));
const recent = (await (await adm({ action: 'recent' })).json()) as { links: Array<{ slug: string }>; total: number };
console.log(`${'UC-37 100 link mới nhất'.padEnd(58)} → ${recent.total} link, mới nhất: ${recent.links.slice(0, 4).map((l) => l.slug).join(', ')}…`);
const found = (await (await adm({ action: 'search', q: 'docs.google.com' })).json()) as { links: Array<{ slug: string }> };
console.log(`${'UC-37 tìm theo tên miền docs.google.com'.padEnd(58)} → ${found.links.map((l) => l.slug).join(', ')}`);
await show('UC-38 khoá "hoi-thao-2026"', await adm({ action: 'block', slug: 'hoi-thao-2026', reason: 'báo cáo lừa đảo' }));
await show('LO-29 mở link đã khoá', await h.go(get('/go/hoi-thao-2026')));
await show('KT-18 đặt lại tên đã khoá', await create('https://example.com', 'hoi-thao-2026', '9.9.9.1'));
const reps = (await (await adm({ action: 'reports' })).json()) as { reports: Array<{ id: string; slug: string; reason: string; handled: boolean }> };
console.log(`${'UC-39 danh sách báo cáo'.padEnd(58)} → ${JSON.stringify(reps.reports.map((r) => [r.slug, r.reason, r.handled]))}`);
await show('UC-39 đánh dấu đã xử lý', await adm({ action: 'handle', id: reps.reports[0].id }));
await show('UC-40 khoá cả tên miền example.com', await adm({ action: 'blockHost', host: 'example.com' }));
await show('UC-40 link mới tới www.example.com sau khi chặn', await create('https://www.example.com/new', '', '9.9.9.2'));

console.log('\n=== Cron quét lại (UC-41) ===');
await show('UC-41 không có khoá cron', await h.rescan(get('/api/cron/rescan')));
// Giả lập một link sạch lúc tạo nhưng sau đó bị Safe Browsing gắn cờ
await create('https://later-bad.example.org/page', 'sau-nay-xau', '9.9.9.3');
const raw = JSON.parse((await store.get('link:sau-nay-xau'))!);
raw.url = 'https://phishing-demo.example.org/page';
await store.set('link:sau-nay-xau', JSON.stringify(raw));
await show('UC-41 có khoá cron', await h.rescan(get('/api/cron/rescan', '', { authorization: 'Bearer cron-secret' })));
await show('UC-41 mở link vừa bị cron khoá', await h.go(get('/go/sau-nay-xau')));

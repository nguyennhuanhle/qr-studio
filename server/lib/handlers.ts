// Logic của mọi endpoint. Nhận phụ thuộc qua `deps` để chạy được cả trên Vercel lẫn trong script kiểm tra
// (kho bộ nhớ, Turnstile/Safe Browsing giả). Mỗi mục KT/LO ghi chú ngay chỗ thực thi.
import { findBlocked } from './filter.js';
import { clientIp, json, readJson, str } from './http.js';
import { pageGone, pageNotFound } from './pages.js';
import { checkPolicy, hostChain } from './policy.js';
import type { SafetyVerdict } from './remote.js';
import { checkSlugFormat, isReservedSlug, normalizeSlug, randomSlug, SLUG_MAX } from './slug.js';
import type { Store } from './store.js';
import { OWN_APP_TARGET_MAX, parseTarget } from './target.js';

export type Limits = { perHour: number; perDay: number; globalDay: number; checkPerMinute: number; reportPerDay: number };

export const DEFAULT_LIMITS: Limits = { perHour: 10, perDay: 30, globalDay: 1000, checkPerMinute: 60, reportPerDay: 10 };

export type Deps = {
  store: Store;
  now: () => number;
  /** Số ngẫu nhiên an toàn trong [0, 1). */
  random: () => number;
  hashIp: (ip: string) => string;
  verifyTurnstile: (token: string, ip: string) => Promise<boolean>;
  /** Trả về tập URL bị gắn cờ; ném lỗi khi dịch vụ không trả lời (LO-25). */
  safeBrowsing: (urls: string[]) => Promise<Set<string>>;
  familyDns: (host: string) => Promise<SafetyVerdict>;
  adminKeyMatches: (key: string) => boolean;
  cronSecret: string;
  /** Tiền tố link rút gọn, vd https://edtechcorner.com/short/ */
  shortBase: string;
  selfHosts: string[];
  limits: Limits;
};

export type LinkRecord = {
  url: string;
  host: string;
  createdAt: number;
  ipHash: string;
  custom: boolean;
  status: 'active' | 'blocked';
  blockedReason?: string;
  blockedAt?: number;
};

export type ReportRecord = {
  id: string;
  slug: string;
  reason: string;
  note: string;
  createdAt: number;
  ipHash: string;
  handled: boolean;
};

const REPORT_REASONS = ['scam', 'gambling', 'adult', 'political', 'other', 'auto'];
const HOUR = 3600_000;
const VN_OFFSET = 7 * HOUR;

const linkKey = (slug: string) => `link:${slug}`;
const parseLink = (raw: string | null): LinkRecord | null => (raw ? (JSON.parse(raw) as LinkRecord) : null);

export function makeHandlers(d: Deps) {
  const hourBucket = () => Math.floor(d.now() / HOUR);
  /** "Ngày" tính theo giờ Việt Nam, sang ngày mới lúc 0 giờ. */
  const dayBucket = () => Math.floor((d.now() + VN_OFFSET) / (24 * HOUR));
  const minutesToNextHour = () => Math.ceil((HOUR - (d.now() % HOUR)) / 60_000);
  const minutesToNextDay = () => Math.ceil((24 * HOUR - ((d.now() + VN_OFFSET) % (24 * HOUR))) / 60_000);

  // ---------- tên: kiểm tra định dạng + dành riêng + bộ lọc ----------
  type SlugVerdict = { ok: true; slug: string } | { ok: false; slug: string; reason: string };
  function judgeSlug(raw: string): SlugVerdict {
    const slug = normalizeSlug(raw);
    const fmt = checkSlugFormat(slug); // KT-15
    if (fmt) return { ok: false, slug, reason: fmt };
    if (isReservedSlug(slug)) return { ok: false, slug, reason: 'reserved' }; // KT-17
    if (findBlocked(slug)) return { ok: false, slug, reason: 'blocked' }; // KT-16 — không trả về từ trúng (LO-21)
    return { ok: true, slug };
  }

  /** LO-19: gợi ý 2–3 tên gần giống còn trống. */
  async function suggestions(slug: string): Promise<string[]> {
    const year = new Date(d.now() + VN_OFFSET).getUTCFullYear();
    const base = slug.slice(0, SLUG_MAX - 5).replace(/-+$/, '');
    const tail = () => randomSlug(d.random).slice(0, 3);
    const withYear = new RegExp(`(^|-)${year}$`).test(base) ? [] : [`${base}-${year}`]; // không gợi ý "hoi-thao-2026-2026"
    const candidates = [...new Set([...withYear, `${base}-2`, `${base}-${tail()}`, `${base}-3`, `${base}-${tail()}`])].filter(
      (c) => judgeSlug(c).ok,
    );
    const existing = await d.store.mget(candidates.map(linkKey));
    return candidates.filter((_, i) => existing[i] === null).slice(0, 3);
  }

  // ---------- link đích: định dạng + chính sách + an toàn ----------
  type TargetVerdict = { ok: true; url: string; host: string } | { ok: false; status: number; body: Record<string, unknown> };
  async function judgeTarget(raw: string): Promise<TargetVerdict> {
    const t = parseTarget(raw); // KT-19 phần định dạng
    if (!t.ok) return { ok: false, status: 400, body: { error: 'target', reason: t.error } };
    const policy = await checkPolicy(t.url, t.host, {
      selfHosts: d.selfHosts,
      isHostBlocked: (h) => d.store.sismember('blockhosts', h), // UC-40
    });
    if (policy) return { ok: false, status: 400, body: { error: 'target', reason: policy } };
    let flagged: Set<string>;
    try {
      flagged = await d.safeBrowsing([t.url]);
    } catch (e) {
      console.error('safe browsing', e);
      return { ok: false, status: 503, body: { error: 'unavailable' } }; // LO-25: không tạo khi chưa kiểm xong
    }
    if (flagged.size > 0 || (await d.familyDns(t.host)) === 'unsafe') return { ok: false, status: 400, body: { error: 'target', reason: 'unsafe' } };
    return { ok: true, url: t.url, host: t.host };
  }

  // ---------- POST /api/short/create ----------
  async function create(req: Request): Promise<Response> {
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const body = await readJson(req);
    if (!body) return json(400, { error: 'body' });
    const ip = clientIp(req);
    const ipHash = d.hashIp(ip);

    // KT-21: kiểm tra Turnstile trước mọi bước khác
    if (!(await d.verifyTurnstile(str(body.token, 2048), ip))) return json(403, { error: 'turnstile' });

    // KT-20 / LO-23
    const hKey = `rl:h:${ipHash}:${hourBucket()}`;
    const dKey = `rl:d:${ipHash}:${dayBucket()}`;
    const gKey = `rl:g:${dayBucket()}`;
    const [h, dd, g] = (await d.store.mget([hKey, dKey, gKey])).map((v) => Number(v ?? 0));
    if (g >= d.limits.globalDay) return json(429, { error: 'full' });
    if (dd >= d.limits.perDay) return json(429, { error: 'rate', retryAfterMin: minutesToNextDay() });
    if (h >= d.limits.perHour) return json(429, { error: 'rate', retryAfterMin: minutesToNextHour() });

    const rawSlug = str(body.slug, 200).trim();
    let custom: SlugVerdict | null = null;
    if (rawSlug) {
      custom = judgeSlug(rawSlug);
      if (!custom.ok) return json(400, { error: 'slug', reason: custom.reason, slug: custom.slug });
      // Báo trùng sớm, trước khi tốn lượt Safe Browsing. Lần ghi NX bên dưới mới là chốt chặn thật (LO-26).
      if ((await d.store.get(linkKey(custom.slug))) !== null)
        return json(409, { error: 'taken', slug: custom.slug, suggestions: await suggestions(custom.slug) });
    }

    const target = await judgeTarget(str(body.url, OWN_APP_TARGET_MAX + 1));
    if (!target.ok) return json(target.status, target.body);

    const record: LinkRecord = { url: target.url, host: target.host, createdAt: d.now(), ipHash, custom: custom !== null, status: 'active' };
    const value = JSON.stringify(record);
    let slug = '';
    if (custom) {
      // KT-18 + LO-26: chỉ ghi khi tên chưa có; người ghi trước được tên
      if (!(await d.store.set(linkKey(custom.slug), value, { nx: true })))
        return json(409, { error: 'taken', slug: custom.slug, suggestions: await suggestions(custom.slug) });
      slug = custom.slug;
    } else {
      for (let i = 0; i < 6 && !slug; i++) {
        const candidate = randomSlug(d.random);
        if (judgeSlug(candidate).ok && (await d.store.set(linkKey(candidate), value, { nx: true }))) slug = candidate;
      }
      if (!slug) return json(503, { error: 'unavailable' });
    }

    await d.store.lpush('idx:recent', slug);
    for (const hh of hostChain(target.host)) await d.store.sadd(`idx:host:${hh}`, slug);
    await d.store.incr(hKey, 3600);
    await d.store.incr(dKey, 86400);
    await d.store.incr(gKey, 90000);
    return json(201, { slug, shortUrl: d.shortBase + slug, url: target.url });
  }

  // ---------- GET /api/short/check?slug= (UC-30) ----------
  async function check(req: Request): Promise<Response> {
    if (req.method !== 'GET') return json(405, { error: 'method' });
    const ipHash = d.hashIp(clientIp(req));
    const n = await d.store.incr(`rl:c:${ipHash}:${Math.floor(d.now() / 60_000)}`, 60);
    if (n > d.limits.checkPerMinute) return json(429, { error: 'rate', retryAfterMin: 1 });
    const raw = new URL(req.url).searchParams.get('slug') ?? '';
    const v = judgeSlug(raw.slice(0, 200));
    if (!v.ok) return json(200, { status: v.reason === 'reserved' || v.reason === 'blocked' ? v.reason : 'format', reason: v.reason, slug: v.slug });
    if ((await d.store.get(linkKey(v.slug))) !== null) return json(200, { status: 'taken', slug: v.slug, suggestions: await suggestions(v.slug) });
    return json(200, { status: 'ok', slug: v.slug });
  }

  // ---------- POST /api/short/report (UC-33) ----------
  async function report(req: Request): Promise<Response> {
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const body = await readJson(req);
    if (!body) return json(400, { error: 'body' });
    const ip = clientIp(req);
    const ipHash = d.hashIp(ip);
    if (!(await d.verifyTurnstile(str(body.token, 2048), ip))) return json(403, { error: 'turnstile' }); // KT-21
    const rKey = `rl:r:${ipHash}:${dayBucket()}`;
    if (Number((await d.store.get(rKey)) ?? 0) >= d.limits.reportPerDay) return json(429, { error: 'rate', retryAfterMin: minutesToNextDay() });

    const reason = str(body.reason, 20);
    if (!REPORT_REASONS.includes(reason) || reason === 'auto') return json(400, { error: 'reason' });
    const slug = slugFromLink(str(body.link, 2048));
    if (!slug || (await d.store.get(linkKey(slug))) === null) return json(404, { error: 'not-found' });
    const id = `${d.now().toString(36)}${randomSlug(d.random).slice(0, 4)}`;
    const rec: ReportRecord = { id, slug, reason, note: str(body.note, 500).trim(), createdAt: d.now(), ipHash, handled: false };
    await d.store.set(`report:${id}`, JSON.stringify(rec));
    await d.store.lpush('idx:reports', id);
    await d.store.incr(rKey, 86400);
    return json(201, { ok: true });
  }

  /** Nhận "edtechcorner.com/short/abc", "https://…/short/abc?x" hoặc chỉ "abc". */
  function slugFromLink(raw: string): string {
    let s = raw.trim();
    const i = s.toLowerCase().indexOf('/short/');
    if (i >= 0) s = s.slice(i + 7);
    s = s.split(/[?#/]/)[0];
    try {
      s = decodeURIComponent(s);
    } catch {
      return '';
    }
    s = normalizeSlug(s);
    return /^[a-z0-9-]{1,40}$/.test(s) ? s : '';
  }

  // ---------- quản trị (UC-36→40, KT-25) ----------
  async function setBlocked(slug: string, blocked: boolean, reason: string): Promise<LinkRecord | null> {
    const rec = parseLink(await d.store.get(linkKey(slug)));
    if (!rec) return null;
    if (blocked) {
      rec.status = 'blocked';
      rec.blockedReason = reason;
      rec.blockedAt = d.now();
    } else {
      rec.status = 'active';
      delete rec.blockedReason;
      delete rec.blockedAt;
    }
    await d.store.set(linkKey(slug), JSON.stringify(rec)); // giữ key: tên không bao giờ được cấp lại (KT-18)
    return rec;
  }

  async function loadLinks(slugs: string[]) {
    const raws = await d.store.mget(slugs.map(linkKey));
    return slugs.flatMap((slug, i) => {
      const rec = parseLink(raws[i]);
      return rec ? [{ slug, shortUrl: d.shortBase + slug, ...rec }] : [];
    });
  }

  async function admin(req: Request): Promise<Response> {
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const ipHash = d.hashIp(clientIp(req));
    const failKey = `adminfail:${ipHash}`;
    if (Number((await d.store.get(failKey)) ?? 0) >= 5) return json(429, { error: 'locked', retryAfterMin: 10 }); // KT-25
    const body = await readJson(req);
    if (!body) return json(400, { error: 'body' });
    if (!d.adminKeyMatches(str(body.key, 512))) {
      await d.store.incr(failKey, 600);
      return json(401, { error: 'key' });
    }
    const action = str(body.action, 40);
    switch (action) {
      case 'login':
        return json(200, { ok: true });
      case 'recent': {
        const offset = Math.max(0, Math.floor(Number(body.offset) || 0));
        const slugs = await d.store.lrange('idx:recent', offset, offset + 99);
        return json(200, { links: await loadLinks(slugs), total: await d.store.llen('idx:recent') });
      }
      case 'search': {
        const q = str(body.q, 300).trim().toLowerCase();
        if (!q) return json(400, { error: 'query' });
        const slugs = new Set<string>();
        const asSlug = slugFromLink(q);
        if (asSlug && (await d.store.get(linkKey(asSlug))) !== null) slugs.add(asSlug);
        let host = q;
        try {
          host = new URL(q.includes('://') ? q : `https://${q}`).hostname;
        } catch {
          /* giữ nguyên */
        }
        for (const s of await d.store.smembers(`idx:host:${host.replace(/^www\./, '')}`)) slugs.add(s);
        for (const s of await d.store.smembers(`idx:host:${host}`)) slugs.add(s);
        return json(200, { links: await loadLinks([...slugs].slice(0, 500)) });
      }
      case 'block':
      case 'unblock': {
        const slug = slugFromLink(str(body.slug, 300));
        const rec = await setBlocked(slug, action === 'block', str(body.reason, 200) || 'admin');
        return rec ? json(200, { ok: true, link: { slug, ...rec } }) : json(404, { error: 'not-found' });
      }
      case 'reports': {
        const ids = await d.store.lrange('idx:reports', 0, 199);
        const raws = await d.store.mget(ids.map((id) => `report:${id}`));
        const reports = raws.flatMap((r) => (r ? [JSON.parse(r) as ReportRecord] : []));
        const links = await loadLinks([...new Set(reports.map((r) => r.slug))]);
        return json(200, { reports, links });
      }
      case 'handle': {
        const id = str(body.id, 40);
        const raw = await d.store.get(`report:${id}`);
        if (!raw) return json(404, { error: 'not-found' });
        const rec = JSON.parse(raw) as ReportRecord;
        rec.handled = true;
        await d.store.set(`report:${id}`, JSON.stringify(rec));
        return json(200, { ok: true });
      }
      case 'blockHost': {
        let host = str(body.host, 300).trim().toLowerCase();
        try {
          host = new URL(host.includes('://') ? host : `https://${host}`).hostname;
        } catch {
          return json(400, { error: 'host' });
        }
        if (!host.includes('.')) return json(400, { error: 'host' });
        await d.store.sadd('blockhosts', host); // link mới tới tên miền này bị chặn (UC-40)
        let blocked = 0;
        for (const slug of await d.store.smembers(`idx:host:${host}`)) {
          const rec = parseLink(await d.store.get(linkKey(slug)));
          if (rec && rec.status === 'active') {
            await setBlocked(slug, true, `host:${host}`);
            blocked++;
          }
        }
        return json(200, { ok: true, host, blocked });
      }
      default:
        return json(400, { error: 'action' });
    }
  }

  // ---------- GET /go/<tên> → chuyển hướng (UC-35, KT-24, LO-28, LO-29) ----------
  async function go(req: Request): Promise<Response> {
    const u = new URL(req.url);
    let raw = u.searchParams.get('slug') ?? u.pathname.replace(/^.*\/(go|short)\//, '');
    try {
      raw = decodeURIComponent(raw);
    } catch {
      raw = '';
    }
    const slug = raw.toLowerCase().replace(/\/+$/, '');
    // Không ghi log, không đếm lượt mở (KT-24).
    const rec = /^[a-z0-9-]{1,40}$/.test(slug) ? parseLink(await d.store.get(linkKey(slug))) : null;
    const pageHeaders = { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'public, max-age=60' };
    if (!rec) return new Response(pageNotFound(), { status: 404, headers: pageHeaders });
    if (rec.status === 'blocked') return new Response(pageGone(), { status: 410, headers: pageHeaders });
    return new Response(null, {
      status: 302,
      headers: {
        Location: rec.url,
        // UC-38: khoá có tác dụng trong tối đa 5 phút
        'Cache-Control': 'public, max-age=300, s-maxage=300',
        'X-Robots-Tag': 'noindex',
        'Referrer-Policy': 'no-referrer',
      },
    });
  }

  // ---------- cron: quét lại Safe Browsing mỗi ngày (UC-41) ----------
  async function rescan(req: Request, maxLinks = 5000): Promise<Response> {
    if (!d.cronSecret || req.headers.get('authorization') !== `Bearer ${d.cronSecret}`) return json(401, { error: 'key' });
    const total = await d.store.llen('idx:recent');
    let cursor = Number((await d.store.get('cron:cursor')) ?? 0); // đếm từ link cũ nhất
    if (cursor >= total) cursor = 0;
    let scanned = 0;
    let blocked = 0;
    let error = '';
    while (scanned < maxLinks && cursor < total) {
      const n = Math.min(500, total - cursor, maxLinks - scanned); // Safe Browsing nhận tối đa 500 URL mỗi lần
      // idx:recent mới nhất ở đầu: phần tử thứ `cursor` tính từ cuối nằm ở vị trí total-1-cursor
      const slugs = await d.store.lrange('idx:recent', total - cursor - n, total - cursor - 1);
      const links = (await loadLinks(slugs)).filter((l) => l.status === 'active');
      let flagged: Set<string>;
      try {
        flagged = await d.safeBrowsing(links.map((l) => l.url));
      } catch (e) {
        error = String(e);
        break;
      }
      for (const l of links) {
        if (!flagged.has(l.url)) continue;
        await setBlocked(l.slug, true, 'safe-browsing');
        const id = `${d.now().toString(36)}${randomSlug(d.random).slice(0, 4)}`;
        const rec: ReportRecord = { id, slug: l.slug, reason: 'auto', note: 'Safe Browsing', createdAt: d.now(), ipHash: '', handled: false };
        await d.store.set(`report:${id}`, JSON.stringify(rec));
        await d.store.lpush('idx:reports', id);
        blocked++;
      }
      scanned += n;
      cursor += n;
    }
    await d.store.set('cron:cursor', String(cursor >= total ? 0 : cursor));
    return json(error ? 503 : 200, { total, scanned, blocked, nextCursor: cursor >= total ? 0 : cursor, error: error || undefined });
  }

  return { create, check, report, admin, go, rescan, judgeSlug, judgeTarget };
}

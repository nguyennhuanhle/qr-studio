// Trang quản trị link rút gọn (UC-36→40). Chỉ tiếng Việt: người dùng duy nhất là chủ app.
import '../style.css';

const API: string = (import.meta.env.VITE_SHORT_API_ORIGIN ?? '').replace(/\/$/, '');
const KEY_STORE = 'qr-studio.admin-key';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

type Link = { slug: string; shortUrl: string; url: string; host: string; createdAt: number; custom: boolean; status: 'active' | 'blocked'; blockedReason?: string };
type Report = { id: string; slug: string; reason: string; note: string; createdAt: number; handled: boolean };

const REASONS: Record<string, string> = { scam: 'Lừa đảo', gambling: 'Cờ bạc', adult: 'Đồi truỵ', political: 'Chính trị', other: 'Khác', auto: 'Tự động (Safe Browsing)' };

let key = '';
try {
  key = sessionStorage.getItem(KEY_STORE) ?? '';
} catch {
  /* trình duyệt chặn bộ nhớ: nhập lại mỗi lần */
}

async function call(action: string, extra: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  const res = await fetch(`${API}/api/short/admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, action, ...extra }),
    cache: 'no-store',
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.status === 401) throw new AdminError('Khoá không đúng.');
  if (res.status === 429) throw new AdminError(`Sai khoá nhiều lần, thử lại sau ${body.retryAfterMin ?? 10} phút.`);
  if (!res.ok) throw new AdminError(`Lỗi ${res.status}: ${String(body.error ?? '')}`);
  return body;
}
class AdminError extends Error {}

const fmtDate = (ms: number) => new Date(ms).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

function cell(tag: 'td' | 'th', text: string, className = ''): HTMLElement {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function linkCell(href: string, text: string): HTMLElement {
  const td = document.createElement('td');
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  td.append(a);
  return td;
}

function actionButton(label: string, onClick: () => Promise<void>, danger = false): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `btn btn-sm${danger ? ' btn-danger' : ''}`;
  b.textContent = label;
  b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      await onClick();
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), true);
    } finally {
      b.disabled = false;
    }
  });
  return b;
}

// ---------- danh sách link (UC-37, UC-38) ----------
let lastList: () => Promise<void> = showRecent;

function renderLinks(links: Link[]) {
  const table = $('links');
  table.innerHTML = '';
  const head = document.createElement('tr');
  for (const h of ['Tên', 'Đích', 'Tạo lúc', 'Trạng thái', '']) head.append(cell('th', h));
  table.append(head);
  if (links.length === 0) {
    const tr = document.createElement('tr');
    const td = cell('td', 'Không có link nào.', 'muted');
    td.setAttribute('colspan', '5');
    tr.append(td);
    table.append(tr);
  }
  for (const l of links) {
    const tr = document.createElement('tr');
    if (l.status === 'blocked') tr.className = 'is-blocked';
    tr.append(cell('td', l.slug + (l.custom ? '' : ' ·ngẫu nhiên'), 'mono'));
    tr.append(linkCell(l.url, l.url));
    tr.append(cell('td', fmtDate(l.createdAt), 'nowrap'));
    tr.append(cell('td', l.status === 'active' ? 'Đang chạy' : `Đã khoá${l.blockedReason ? ` (${l.blockedReason})` : ''}`));
    const td = document.createElement('td');
    td.className = 'nowrap';
    td.append(
      l.status === 'active'
        ? actionButton('Khoá', async () => {
            const reason = prompt(`Lý do khoá "${l.slug}"?`, 'vi phạm điều khoản');
            if (reason === null) return;
            await call('block', { slug: l.slug, reason });
            toast(`Đã khoá ${l.slug}. Có tác dụng trong tối đa 5 phút.`);
            await refreshAll();
          }, true)
        : actionButton('Mở lại', async () => {
            await call('unblock', { slug: l.slug });
            toast(`Đã mở lại ${l.slug}.`);
            await refreshAll();
          }),
    );
    tr.append(td);
    table.append(tr);
  }
}

async function showRecent() {
  const body = await call('recent');
  $('list-title').textContent = `100 link mới nhất (tổng ${body.total})`;
  renderLinks(body.links as Link[]);
  lastList = showRecent;
}

async function search(q: string) {
  const body = await call('search', { q });
  $('list-title').textContent = `Kết quả cho "${q}"`;
  renderLinks(body.links as Link[]);
  lastList = () => search(q);
}

// ---------- báo cáo (UC-39) ----------
async function showReports() {
  const body = await call('reports');
  const showHandled = $<HTMLInputElement>('show-handled').checked;
  const reports = (body.reports as Report[]).filter((r) => showHandled || !r.handled);
  const links = new Map((body.links as Link[]).map((l) => [l.slug, l]));
  const table = $('reports');
  table.innerHTML = '';
  const head = document.createElement('tr');
  for (const h of ['Lúc', 'Tên', 'Lý do', 'Mô tả', 'Đích', '']) head.append(cell('th', h));
  table.append(head);
  if (reports.length === 0) {
    const tr = document.createElement('tr');
    const td = cell('td', 'Không có báo cáo nào cần xử lý.', 'muted');
    td.setAttribute('colspan', '6');
    tr.append(td);
    table.append(tr);
  }
  for (const r of reports) {
    const l = links.get(r.slug);
    const tr = document.createElement('tr');
    if (r.handled) tr.className = 'is-handled';
    tr.append(cell('td', fmtDate(r.createdAt), 'nowrap'));
    tr.append(cell('td', r.slug + (l?.status === 'blocked' ? ' (đã khoá)' : ''), 'mono'));
    tr.append(cell('td', REASONS[r.reason] ?? r.reason));
    tr.append(cell('td', r.note));
    tr.append(l ? linkCell(l.url, l.url) : cell('td', '—'));
    const td = document.createElement('td');
    td.className = 'nowrap';
    if (l && l.status === 'active')
      td.append(
        actionButton('Khoá link', async () => {
          await call('block', { slug: r.slug, reason: `báo cáo: ${REASONS[r.reason] ?? r.reason}` });
          await call('handle', { id: r.id });
          toast(`Đã khoá ${r.slug} và đánh dấu báo cáo đã xử lý.`);
          await refreshAll();
        }, true),
      );
    if (!r.handled)
      td.append(
        actionButton('Đã xử lý', async () => {
          await call('handle', { id: r.id });
          await showReports();
        }),
      );
    tr.append(td);
    table.append(tr);
  }
}

async function refreshAll() {
  await Promise.all([lastList(), showReports()]);
}

// ---------- đăng nhập (UC-36, KT-25) ----------
async function enter() {
  try {
    await call('login');
    try {
      sessionStorage.setItem(KEY_STORE, key);
    } catch {
      /* bỏ qua */
    }
    $('login').hidden = true;
    $('panel').hidden = false;
    $('logout').hidden = false;
    await refreshAll();
  } catch (e) {
    key = '';
    $('login-msg').textContent = e instanceof Error ? e.message : String(e);
    $('login-msg').className = 'field-msg is-error';
  }
}

let toastTimer = 0;
function toast(text: string, error = false) {
  const el = $('toast');
  el.textContent = text;
  el.classList.toggle('is-error', error);
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('is-show'), error ? 6000 : 3000);
}

$('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  key = $<HTMLInputElement>('key').value.trim();
  if (key) void enter();
});
$('logout').addEventListener('click', () => {
  try {
    sessionStorage.removeItem(KEY_STORE);
  } catch {
    /* bỏ qua */
  }
  location.reload();
});
$('search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $<HTMLInputElement>('q').value.trim();
  (q ? search(q) : showRecent()).catch((err) => toast(String(err.message ?? err), true));
});
$('show-recent').addEventListener('click', () => void showRecent().catch((err) => toast(String(err.message ?? err), true)));
$('show-handled').addEventListener('change', () => void showReports().catch((err) => toast(String(err.message ?? err), true)));
$('host-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const host = $<HTMLInputElement>('host').value.trim();
  if (!host) return;
  if (!confirm(`Khoá mọi link tới "${host}" và chặn link mới tới tên miền này?`)) return;
  try {
    const body = await call('blockHost', { host });
    $('host-msg').textContent = `Đã chặn ${body.host}. Khoá ${body.blocked} link đang chạy.`;
    $('host-msg').className = 'field-msg is-ok';
    await refreshAll();
  } catch (err) {
    $('host-msg').textContent = err instanceof Error ? err.message : String(err);
    $('host-msg').className = 'field-msg is-error';
  }
});

if (key) void enter();

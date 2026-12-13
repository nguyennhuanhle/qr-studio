// Tab Shorten URL (UC-29→33, LO-19→27). Mọi lời gọi mạng của app nằm trong module này (KT-23).
import { checkSlugFormat, normalizeSlug } from '../../server/lib/slug';
import { parseTarget } from '../../server/lib/target';
import { getLang, t, type Key } from '../i18n';
import { TurnstileWidget } from './turnstile';

const API: string = (import.meta.env.VITE_SHORT_API_ORIGIN ?? '').replace(/\/$/, '');
const SHORT_HOST: string = import.meta.env.VITE_SHORT_DISPLAY ?? 'edtechcorner.com/short/';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

type Msg = { key: Key; params?: Record<string, string | number>; kind: 'error' | 'note' | 'ok' | '' } | null;
type SlugState =
  | { kind: 'empty' }
  | { kind: 'local-error'; key: Key }
  | { kind: 'checking'; slug: string }
  | { kind: 'ok'; slug: string }
  | { kind: 'taken'; slug: string; suggestions: string[] }
  | { kind: 'rejected'; slug: string; key: Key }
  | { kind: 'unchecked'; slug: string };

export type ShortDeps = {
  toast: (text: string, error?: boolean) => void;
  /** UC-32: chuyển sang tab QR và điền link. */
  openQr: (url: string) => void;
};

let deps: ShortDeps;
let slugState: SlugState = { kind: 'empty' };
let targetMsg: Msg = null;
let submitError: Msg = null;
let reportMsg: Msg = null;
let busy = false;
let result: { shortUrl: string; url: string } | null = null;
let widget: TurnstileWidget;
let reportWidget: TurnstileWidget;

async function api(path: string, init?: RequestInit): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch(API + path, { ...init, headers: { 'Content-Type': 'application/json' }, cache: 'no-store' });
  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    /* trả về rỗng */
  }
  return { status: res.status, body };
}

// ---------- link đích ----------
function targetState() {
  return parseTarget($<HTMLInputElement>('short-url').value);
}

function renderTarget() {
  const input = $<HTMLInputElement>('short-url');
  const r = targetState();
  const msg = $('short-url-msg');
  msg.className = 'field-msg';
  if (!r.ok && r.error !== 'empty' && input.value.trim() !== '') {
    msg.textContent = t(`short.target.${r.error}` as Key);
    msg.classList.add('is-error');
    input.classList.add('is-invalid');
  } else if (targetMsg) {
    msg.textContent = t(targetMsg.key, targetMsg.params);
    if (targetMsg.kind) msg.classList.add(targetMsg.kind === 'error' ? 'is-error' : 'is-note');
    input.classList.toggle('is-invalid', targetMsg.kind === 'error');
  } else if (r.ok && r.autoPrefixed) {
    msg.textContent = t('short.target.prefixed');
    msg.classList.add('is-note');
    input.classList.remove('is-invalid');
  } else {
    msg.textContent = '';
    input.classList.remove('is-invalid');
  }
}

// ---------- tên tự đặt (UC-30, LO-19→21) ----------
let checkTimer = 0;
let checkSeq = 0;
function onSlugInput() {
  const raw = $<HTMLInputElement>('short-slug').value;
  window.clearTimeout(checkTimer);
  const slug = normalizeSlug(raw);
  if (raw.trim() === '') slugState = { kind: 'empty' };
  else {
    const fmt = checkSlugFormat(slug); // LO-20: báo ngay, không cần hỏi server
    if (fmt) slugState = { kind: 'local-error', key: `short.slug.${fmt}` as Key };
    else {
      slugState = { kind: 'checking', slug };
      const seq = ++checkSeq;
      checkTimer = window.setTimeout(() => void checkRemote(slug, seq), 350);
    }
  }
  render();
}

async function checkRemote(slug: string, seq: number) {
  try {
    const { status, body } = await api(`/api/short/check?slug=${encodeURIComponent(slug)}`, { method: 'GET' });
    if (seq !== checkSeq) return; // người dùng đã gõ tiếp
    if (status !== 200) throw new Error(String(status));
    const st = String(body.status);
    if (st === 'ok') slugState = { kind: 'ok', slug };
    else if (st === 'taken') slugState = { kind: 'taken', slug, suggestions: (body.suggestions as string[]) ?? [] };
    else if (st === 'reserved' || st === 'blocked') slugState = { kind: 'rejected', slug, key: `short.slug.${st}` as Key };
    else slugState = { kind: 'local-error', key: `short.slug.${String(body.reason)}` as Key };
  } catch {
    if (seq === checkSeq) slugState = { kind: 'unchecked', slug };
  }
  render();
}

function renderSlug() {
  const msg = $('short-slug-msg');
  const input = $<HTMLInputElement>('short-slug');
  const suggest = $('short-suggest');
  msg.className = 'field-msg';
  suggest.innerHTML = '';
  input.classList.remove('is-invalid', 'is-ok');
  const s = slugState;
  const converted = (slug: string) => (slug !== input.value.trim() ? ' ' + t('short.slug.converted', { slug }) : '');
  switch (s.kind) {
    case 'empty':
      msg.textContent = '';
      break;
    case 'local-error':
    case 'rejected':
      msg.textContent = t(s.key);
      msg.classList.add('is-error');
      input.classList.add('is-invalid');
      break;
    case 'checking':
      msg.textContent = t('short.slug.checking') + converted(s.slug);
      break;
    case 'ok':
      msg.textContent = t('short.slug.available', { link: SHORT_HOST + s.slug }) + converted(s.slug);
      msg.classList.add('is-ok');
      input.classList.add('is-ok');
      break;
    case 'unchecked':
      msg.textContent = t('short.slug.checkFailed');
      msg.classList.add('is-note');
      break;
    case 'taken': {
      msg.textContent = t('short.slug.taken');
      msg.classList.add('is-error');
      input.classList.add('is-invalid');
      if (s.suggestions.length) {
        const label = document.createElement('span');
        label.textContent = t('short.slug.suggest');
        suggest.append(label);
        for (const sug of s.suggestions) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'chip';
          b.textContent = sug;
          b.addEventListener('click', () => {
            input.value = sug;
            onSlugInput();
            input.focus();
          });
          suggest.append(b);
        }
      }
      break;
    }
  }
}

// ---------- nút Rút gọn ----------
function canSubmit(): boolean {
  if (busy) return false;
  if (!targetState().ok) return false;
  if (['local-error', 'rejected', 'taken', 'checking'].includes(slugState.kind)) return false; // LO-20
  return widget.token !== ''; // LO-24
}

function renderSubmit() {
  const btn = $<HTMLButtonElement>('short-go');
  btn.disabled = !canSubmit();
  btn.textContent = t(busy ? 'short.working' : 'short.go');
  const tmsg = $('turnstile-msg');
  tmsg.className = 'field-msg';
  const key: Key | null =
    widget.state === 'missing' ? 'short.captcha.missing'
    : widget.state === 'failed' ? 'short.captcha.failed'
    : widget.state === 'loading' ? 'short.captcha.loading'
    : widget.state === 'ready' && !widget.token && targetState().ok ? 'short.captcha.needed'
    : null;
  tmsg.textContent = key ? t(key) : '';
  if (widget.state === 'missing' || widget.state === 'failed') tmsg.classList.add('is-error');
  $('short-error').textContent = submitError ? t(submitError.key, submitError.params) : '';
}

async function submit() {
  if (!canSubmit()) return;
  busy = true;
  submitError = null;
  targetMsg = null;
  render();
  const url = $<HTMLInputElement>('short-url').value;
  const slug = slugState.kind === 'empty' ? '' : normalizeSlug($<HTMLInputElement>('short-slug').value);
  try {
    const { status, body } = await api('/api/short/create', { method: 'POST', body: JSON.stringify({ url, slug, token: widget.token }) });
    const err = String(body.error ?? '');
    if (status === 201) {
      result = { shortUrl: String(body.shortUrl), url: String(body.url) };
      slugState = { kind: 'empty' }; // tên vừa dùng không còn "còn trống" nữa
    } else if (err === 'target') {
      targetMsg = { key: `short.target.${String(body.reason)}` as Key, kind: 'error' }; // LO-22
    } else if (err === 'slug') {
      const reason = String(body.reason);
      slugState =
        reason === 'reserved' || reason === 'blocked'
          ? { kind: 'rejected', slug, key: `short.slug.${reason}` as Key }
          : { kind: 'local-error', key: `short.slug.${reason}` as Key };
    } else if (err === 'taken') {
      slugState = { kind: 'taken', slug, suggestions: (body.suggestions as string[]) ?? [] }; // LO-19, LO-26
    } else if (err === 'turnstile') {
      submitError = { key: 'short.error.turnstile', kind: 'error' };
    } else if (err === 'rate') {
      submitError = { key: 'short.error.rate', params: { n: Number(body.retryAfterMin) || 60 }, kind: 'error' }; // LO-23
    } else if (err === 'full') {
      submitError = { key: 'short.error.full', kind: 'error' };
    } else {
      submitError = { key: 'short.error.unavailable', kind: 'error' }; // LO-25
    }
  } catch {
    submitError = { key: 'short.error.network', kind: 'error' }; // LO-25
  } finally {
    busy = false;
    widget.reset(); // mã Turnstile chỉ dùng một lần
  }
  render();
  if (result) $('short-result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderResult() {
  const card = $('short-result');
  card.hidden = result === null;
  if (!result) return;
  $<HTMLInputElement>('short-out').value = result.shortUrl;
  $('short-dest').textContent = t('short.result.dest', { url: result.url });
}

async function copy() {
  if (!result) return;
  const out = $<HTMLInputElement>('short-out');
  try {
    await navigator.clipboard.writeText(result.shortUrl);
    deps.toast(t('short.copied'));
  } catch {
    out.focus();
    out.select(); // LO-27
    deps.toast(t('short.copyFailed'), true);
  }
}

function again() {
  result = null;
  submitError = null;
  targetMsg = null;
  $<HTMLInputElement>('short-url').value = '';
  $<HTMLInputElement>('short-slug').value = '';
  slugState = { kind: 'empty' };
  render();
  $('short-url').focus();
}

// ---------- báo cáo (UC-33) ----------
function openReport() {
  openModal($<HTMLDialogElement>('report-card'));
  reportMsg = null;
  void reportWidget.mount(getLang());
  render();
  $('report-link').focus();
}

async function sendReport() {
  const link = $<HTMLInputElement>('report-link').value.trim();
  if (!link) {
    reportMsg = { key: 'short.report.needLink', kind: 'error' };
    return render();
  }
  if (!reportWidget.token) {
    reportMsg = { key: 'short.captcha.needed', kind: 'error' };
    return render();
  }
  const btn = $<HTMLButtonElement>('report-send');
  btn.disabled = true;
  try {
    const { status, body } = await api('/api/short/report', {
      method: 'POST',
      body: JSON.stringify({
        link,
        reason: $<HTMLSelectElement>('report-reason').value,
        note: $<HTMLTextAreaElement>('report-note').value,
        token: reportWidget.token,
      }),
    });
    const err = String(body.error ?? '');
    if (status === 201) {
      reportMsg = { key: 'short.report.sent', kind: 'ok' };
      $<HTMLInputElement>('report-link').value = '';
      $<HTMLTextAreaElement>('report-note').value = '';
    } else if (err === 'not-found') reportMsg = { key: 'short.report.notFound', kind: 'error' };
    else if (err === 'turnstile') reportMsg = { key: 'short.error.turnstile', kind: 'error' };
    else if (err === 'rate') reportMsg = { key: 'short.error.rate', params: { n: Number(body.retryAfterMin) || 60 }, kind: 'error' };
    else reportMsg = { key: 'short.error.network', kind: 'error' };
  } catch {
    reportMsg = { key: 'short.error.network', kind: 'error' };
  } finally {
    btn.disabled = false;
    reportWidget.reset();
  }
  render();
}

function renderReport() {
  const msg = $('report-msg');
  msg.className = 'field-msg';
  msg.textContent = reportMsg ? t(reportMsg.key, reportMsg.params) : '';
  if (reportMsg?.kind === 'error') msg.classList.add('is-error');
  if (reportMsg?.kind === 'ok') msg.classList.add('is-ok');
}

// ---------- cửa sổ nổi (báo cáo, điều khoản) ----------
function openModal(dlg: HTMLDialogElement) {
  if (!dlg.open) dlg.showModal();
}

function initModal(dlg: HTMLDialogElement) {
  for (const b of dlg.querySelectorAll('[data-close]')) b.addEventListener('click', () => dlg.close());
  // Bấm ra vùng tối bên ngoài khung thì đóng (Esc đã có sẵn ở <dialog>).
  // Chỉ tính khi cả lúc nhấn lẫn lúc thả chuột đều ở vùng tối, để kéo bôi đen chữ ra ngoài không làm mất form.
  let downOnBackdrop = false;
  dlg.addEventListener('pointerdown', (e) => (downOnBackdrop = e.target === dlg));
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg && downOnBackdrop) dlg.close();
  });
}

// UC-42: nội dung lấy từ terms.html (một nguồn duy nhất), theo ngôn ngữ đang chọn.
let termsDoc: Promise<Document> | null = null;
let termsShown: string | null = null;

async function renderTerms() {
  const body = $('terms-body');
  const lang = getLang();
  if (termsShown === lang) return;
  termsShown = lang;
  body.textContent = t('short.terms.loading');
  try {
    termsDoc ??= fetch('terms.html').then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      return new DOMParser().parseFromString(await r.text(), 'text/html');
    });
    const article = (await termsDoc).getElementById(lang) ?? (await termsDoc).getElementById('en');
    if (!article || getLang() !== lang) return;
    const nodes = [...article.children].filter((el) => el.tagName !== 'H1');
    body.replaceChildren(...nodes.map((el) => document.importNode(el, true)));
    body.setAttribute('lang', lang);
    body.scrollTop = 0;
  } catch {
    termsDoc = null;
    termsShown = null;
    body.textContent = t('short.terms.failed');
  }
}

function openTerms(e: MouseEvent) {
  // Ctrl/Cmd/Shift/chuột giữa: để trình duyệt mở trang terms.html như link thường.
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  openModal($<HTMLDialogElement>('terms-modal'));
  void renderTerms();
}

// ---------- chung ----------
export function render() {
  renderTarget();
  renderSlug();
  renderSubmit();
  renderResult();
  renderReport();
  if ($<HTMLDialogElement>('terms-modal').open) void renderTerms();
}

let mounted = false;
/** Gọi khi tab Shorten URL được mở: chỉ lúc này mới tải Turnstile (KT-23). */
export function onShow() {
  if (!mounted) {
    mounted = true;
    void widget.mount(getLang());
  }
  render();
}

/** UC-34: điền sẵn link từ tab QR. */
export function prefill(url: string) {
  $<HTMLInputElement>('short-url').value = url;
  result = null;
  targetMsg = null;
  render();
}

export function initShortTab(d: ShortDeps) {
  deps = d;
  widget = new TurnstileWidget($('turnstile-box'), render);
  reportWidget = new TurnstileWidget($('report-turnstile'), render);
  $('slug-prefix').textContent = SHORT_HOST;
  $('short-url').addEventListener('input', () => {
    targetMsg = null;
    submitError = null;
    render();
  });
  $('short-slug').addEventListener('input', onSlugInput);
  for (const id of ['short-url', 'short-slug']) {
    $(id).addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter') void submit();
    });
  }
  $('short-go').addEventListener('click', () => void submit());
  $('short-copy').addEventListener('click', () => void copy());
  $('short-qr').addEventListener('click', () => result && deps.openQr(result.shortUrl));
  $('short-again').addEventListener('click', again);
  $('report-open').addEventListener('click', openReport);
  $('report-cancel').addEventListener('click', () => $<HTMLDialogElement>('report-card').close());
  initModal($<HTMLDialogElement>('report-card'));
  initModal($<HTMLDialogElement>('terms-modal'));
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.js-terms')) a.addEventListener('click', openTerms);
  $('report-send').addEventListener('click', () => void sendReport());
  render();
}

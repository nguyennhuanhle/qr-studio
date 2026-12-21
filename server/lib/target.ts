// Kiểm tra định dạng link đích (phần thuần của KT-19). Trình duyệt và server dùng chung.
// Phần cần mạng hay cần danh sách (Safe Browsing, DNS, tên miền bị chặn) nằm ở policy.ts, chỉ chạy trên server.

export const TARGET_MAX = 2000;
/**
 * Link vào chính các app của edtechcorner (Text2TiengAnhTHPT, Text2TryHard, Text2Activities) mang cả bài
 * trong phần #... nên dài vài nghìn ký tự. Chỉ những link này được dài tới OWN_APP_TARGET_MAX.
 */
export const OWN_APP_TARGET_MAX = 16000;

/** Link tới một app trên edtechcorner.com (/apps/...) hoặc trang chơi play.edtechcorner.com. */
export function isOwnAppUrl(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (url.protocol !== 'https:') return false;
  if (host === 'play.edtechcorner.com') return true;
  return (host === 'edtechcorner.com' || host === 'www.edtechcorner.com') && url.pathname.startsWith('/apps/');
}

export type TargetFormatError =
  | 'empty'
  | 'invalid'
  | 'scheme'
  | 'too-long'
  | 'credentials'
  | 'ip'
  | 'local';

export type TargetResult =
  | { ok: false; error: TargetFormatError }
  | { ok: true; url: string; host: string; autoPrefixed: boolean };

const SCHEME_RE = /^([a-z][a-z0-9+.-]*):/i;

export function parseTarget(raw: string): TargetResult {
  const input = raw.trim();
  if (input === '') return { ok: false, error: 'empty' };
  if (input.length > OWN_APP_TARGET_MAX) return { ok: false, error: 'too-long' };
  if (/\s/.test(input)) return { ok: false, error: 'invalid' };

  let candidate = input;
  let autoPrefixed = false;
  const m = SCHEME_RE.exec(input);
  // "ten-mien.vn:8080/a" trông giống scheme nhưng là host:port (giống src/url.ts).
  const looksLikeHostPort = m && (m[1].includes('.') || /^\d/.test(input.slice(m[0].length)));
  if (m && !looksLikeHostPort) {
    const scheme = m[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') return { ok: false, error: 'scheme' };
  } else {
    candidate = 'https://' + input;
    autoPrefixed = true;
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { ok: false, error: 'invalid' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, error: 'scheme' };
  if (url.username || url.password) return { ok: false, error: 'credentials' };

  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (isIpHost(host)) return { ok: false, error: 'ip' };
  if (isLocalHost(host)) return { ok: false, error: 'local' };
  if (!isPlausibleHost(host)) return { ok: false, error: 'invalid' };

  const href = url.href;
  if (href.length > (isOwnAppUrl(url) ? OWN_APP_TARGET_MAX : TARGET_MAX)) return { ok: false, error: 'too-long' };
  return { ok: true, url: href, host, autoPrefixed };
}

function isIpHost(host: string): boolean {
  if (host.startsWith('[')) return true; // IPv6
  // URL() đã chuẩn hoá mọi kiểu viết IPv4 (thập phân, hex, rút gọn) về a.b.c.d
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
}

const LOCAL_SUFFIXES = ['.localhost', '.local', '.internal', '.lan', '.home', '.corp', '.intranet', '.test', '.invalid', '.example'];

function isLocalHost(host: string): boolean {
  return host === 'localhost' || LOCAL_SUFFIXES.some((s) => host.endsWith(s));
}

function isPlausibleHost(host: string): boolean {
  if (!host.includes('.')) return false;
  const labels = host.split('.');
  if (!labels.every((l) => l.length > 0 && l.length <= 63 && /^[a-z0-9-]+$/.test(l) && !l.startsWith('-') && !l.endsWith('-'))) return false;
  const tld = labels[labels.length - 1];
  return /^([a-z]{2,63}|xn--[a-z0-9-]+)$/.test(tld);
}

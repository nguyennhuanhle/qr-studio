// Quy tắc tên link rút gọn (KT-15, KT-17). File thuần, không phụ thuộc Node:
// trình duyệt (tab Shorten URL) và server dùng chung.

export const SLUG_MIN = 4;
export const SLUG_MAX = 40;
export const RANDOM_LENGTH = 7;
/** Không có nguyên âm (khó ghép thành từ) và không có ký tự dễ nhầm 0/o/1/l/i. 27 ký tự → 27^7 ≈ 10 tỷ tổ hợp. */
export const RANDOM_ALPHABET = '23456789bcdfghjkmnpqrstvwxz';

export type SlugFormatError = 'short' | 'long' | 'chars' | 'edge-hyphen' | 'double-hyphen';

/**
 * KT-15: chữ thường, bỏ dấu tiếng Việt, khoảng trắng và "_" thành "-".
 * Ký tự lạ khác giữ nguyên để checkSlugFormat báo lỗi, không lặng lẽ xoá.
 */
export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[\s_]+/g, '-');
}

export function checkSlugFormat(slug: string): SlugFormatError | null {
  if (slug.length < SLUG_MIN) return 'short';
  if (slug.length > SLUG_MAX) return 'long';
  if (!/^[a-z0-9-]+$/.test(slug)) return 'chars';
  if (slug.startsWith('-') || slug.endsWith('-')) return 'edge-hyphen';
  if (slug.includes('--')) return 'double-hyphen';
  return null;
}

/** KT-17: tên dành riêng của hệ thống và của edtechcorner. So khớp nguyên tên. */
export const RESERVED = new Set([
  // hệ thống
  'admin', 'administrator', 'api', 'apis', 'app', 'apps', 'assets', 'static', 'public', 'cdn', 'files', 'images', 'img',
  'login', 'logout', 'signin', 'signout', 'signup', 'register', 'account', 'accounts', 'auth', 'oauth', 'password',
  'report', 'reports', 'abuse', 'short', 'shorten', 'go', 'link', 'links', 'url', 'urls', 'www', 'mail', 'email',
  'help', 'support', 'about', 'contact', 'terms', 'privacy', 'policy', 'legal', 'security', 'status', 'health',
  'favicon-ico', 'robots-txt', 'sitemap', 'sitemap-xml', 'index', 'index-html', 'home', 'null', 'undefined', 'test',
  'quan-tri', 'quantri', 'dang-nhap', 'dangnhap', 'bao-cao', 'baocao', 'lien-he', 'lienhe', 'gioi-thieu', 'gioithieu',
  // trang và app của edtechcorner
  'edtech', 'edtechcorner', 'edtech-corner', 'games', 'tools', 'resources', 'training', 'specialtools', 'blog',
  'booktranslator', 'pdfclear', 'promptcook', 'skillcheck', 'speakeasy', 'task2mtp', 'text2activities', 'text2forms',
  'text2quiz', 'text2speechpro', 'text2tienganhthpt', 'text2tree', 'text2tryhard', 'textoptimus', 'thptqgonline',
  'word2graph', 'qrstudio', 'qrstudiopro', 'qr-studio', 'qr-studio-pro', 'writesmarter',
]);

/** Tên chứa các chuỗi này cũng coi là dành riêng (giả làm trang chính thức). */
export const RESERVED_PARTS = ['edtechcorner'];

export function isReservedSlug(slug: string): boolean {
  if (RESERVED.has(slug)) return true;
  const joined = slug.replace(/-/g, '');
  return RESERVED_PARTS.some((p) => joined.includes(p));
}

/** Tên ngẫu nhiên. `rand` trả số trong [0, 1) — server truyền bộ sinh số an toàn. */
export function randomSlug(rand: () => number): string {
  let s = '';
  for (let i = 0; i < RANDOM_LENGTH; i++) s += RANDOM_ALPHABET[Math.floor(rand() * RANDOM_ALPHABET.length)];
  return s;
}

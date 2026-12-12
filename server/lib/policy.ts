// Phần chính sách của KT-19, chỉ chạy trên server: dịch vụ rút gọn khác, vòng lặp, tên miền bị chặn,
// từ khoá trong tên miền. Phần cần mạng (Safe Browsing, DNS) nằm ở remote.ts.

export type PolicyError = 'loop' | 'shortener' | 'blocked-host';

/** Dịch vụ rút gọn khác: không cho rút gọn lồng nhau để giấu đích thật. */
export const SHORTENERS = [
  'bit.ly', 'bitly.com', 'bit.do', 'tinyurl.com', 't.co', 'goo.gl', 'g.co', 'ow.ly', 'is.gd', 'v.gd', 'buff.ly',
  'rebrand.ly', 'cutt.ly', 'shorturl.at', 'shorturl.asia', 'tiny.cc', 'tiny.one', 'rb.gy', 's.id', 't.ly', 'bl.ink',
  'lnkd.in', 'shorte.st', 'adf.ly', 'ouo.io', 'ouo.press', 'qrco.de', 'u.to', 'clck.ru', 'x.gd', 'surl.li', 'cutt.us',
  'shrtco.de', 'tr.ee', 'y2u.be', 'trib.al', 'db.tt', 'po.st', 'mcaf.ee', 'su.pr', 'soo.gd', 'zpr.io', 'kutt.it',
  'link1s.com', 'link4m.com', 'yeumoney.com', 'tinyurl.vn', 'short.gy', 'shorturl.gg', 'dub.sh', 'dub.co',
];

/** Từ khoá trong TÊN MIỀN (không xét đường dẫn): cờ bạc, đồi truỵ. Tên miền ít khi trùng nghĩa vô tình. */
const HOST_KEYWORDS = [
  'casino', 'nhacai', 'keonhacai', 'taixiu', 'baccarat', 'slotgame', 'nohu', 'xocdia', 'soicau', 'poker', 'gamebai',
  'doithuong', 'cadobong', 'porn', 'xxx', 'sex', 'hentai', 'phimheo', 'phimsex', 'gaigoi', 'escort',
];
// KHÔNG đặt "bet" (alphabet, diabetes, tibet), "jav" (java), "banca" (ngân hàng tiếng Ý), "cado", "lode" vào đây.
/**
 * Kiểu tên nhà cái hay gặp: chữ + số "may mắn" (fb88, hi88vn, sv388, bet365), số + bet/club/win (789bet), bet + số.
 * Cố ý hẹp để không trúng báo chí như kenh14, vtv24.
 */
const BOOKIE_LABEL = /^([a-z]{1,6}(88|68|99|66|86|79|888|388|188|789|365)[a-z]{0,4}|\d{2,4}(bet|club|win|vip)[a-z]*|[a-z]{0,4}bet\d+[a-z]*)$/;

/**
 * Tên miền và mọi tên miền cha của nó, để so với danh sách: a.b.example.com → [a.b.example.com, b.example.com, example.com].
 * Không trả về phần đuôi một nhãn (com, vn).
 */
export function hostChain(host: string): string[] {
  const labels = host.split('.');
  const out: string[] = [];
  for (let i = 0; i < labels.length - 1; i++) out.push(labels.slice(i).join('.'));
  return out;
}

export type PolicyContext = {
  /** Tên miền của dịch vụ rút gọn này (edtechcorner.com, www.edtechcorner.com, <dự án>.vercel.app). */
  selfHosts: string[];
  /** Tên miền bị quản trị chặn thêm (UC-40). */
  isHostBlocked: (host: string) => Promise<boolean>;
};

export async function checkPolicy(url: string, host: string, ctx: PolicyContext): Promise<PolicyError | null> {
  const chain = hostChain(host);
  if (ctx.selfHosts.some((h) => chain.includes(h))) {
    // Trang khác của edtechcorner.com thì được, chỉ chặn link trỏ về chính dịch vụ rút gọn.
    const path = new URL(url).pathname.toLowerCase();
    if (path.startsWith('/short') || path.startsWith('/go/') || path.startsWith('/api/')) return 'loop';
  }
  if (SHORTENERS.some((s) => chain.includes(s))) return 'shortener';
  if (hostLooksBad(host)) return 'blocked-host';
  for (const h of chain) if (await ctx.isHostBlocked(h)) return 'blocked-host';
  return null;
}

export function hostLooksBad(host: string): boolean {
  const labels = host.split('.').slice(0, -1); // bỏ đuôi .com/.vn
  const joined = labels.join('');
  if (HOST_KEYWORDS.some((k) => joined.includes(k))) return !isAllowedHost(host);
  return labels.some((l) => BOOKIE_LABEL.test(l)) && !isAllowedHost(host);
}

/** Tên miền lớn có chứa từ khoá vô tình (alphabet → "bet", essex → "sex"…). */
const ALLOWED_HOSTS = [
  'alphabet.com', 'abc.xyz', 'betterhelp.com', 'betterment.com', 'bethesda.net', 'essex.ac.uk', 'sussex.ac.uk',
  'middlesex.ac.uk', 'slotsfree.edu', 'javatpoint.com', 'javascript.info', 'cambridgeenglish.org',
  'microsoft.com', 'office.com', 'office365.com', 'live.com', 'google.com', 'youtube.com', 'facebook.com', 'zalo.me',
];
function isAllowedHost(host: string): boolean {
  return hostChain(host).some((h) => ALLOWED_HOSTS.includes(h));
}

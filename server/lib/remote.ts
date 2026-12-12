// Gọi dịch vụ bên ngoài: Google Safe Browsing, DNS lọc gia đình của Cloudflare, Cloudflare Turnstile.

const TIMEOUT_MS = 3000; // LO-25: quá 3 giây coi như lỗi

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
}

export type SafetyVerdict = 'safe' | 'unsafe';

/** Google Safe Browsing v4 Lookup. Trả về tập URL bị gắn cờ. Lỗi mạng/quota → ném lỗi (người gọi quyết định). */
export async function safeBrowsingLookup(apiKey: string, urls: string[]): Promise<Set<string>> {
  const flagged = new Set<string>();
  if (urls.length === 0) return flagged;
  const res = await fetchWithTimeout(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client: { clientId: 'edtechcorner-short', clientVersion: '1.0' },
      threatInfo: {
        threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
        platformTypes: ['ANY_PLATFORM'],
        threatEntryTypes: ['URL'],
        threatEntries: urls.map((url) => ({ url })),
      },
    }),
  });
  if (!res.ok) throw new Error(`Safe Browsing ${res.status}`);
  const body = (await res.json()) as { matches?: Array<{ threat: { url: string } }> };
  for (const m of body.matches ?? []) flagged.add(m.threat.url);
  return flagged;
}

/**
 * DNS lọc gia đình của Cloudflare (1.1.1.3): tên miền đồi truỵ hoặc mã độc được trả về 0.0.0.0.
 * Dùng làm lớp phụ: lỗi mạng thì cho qua (trả 'safe'), vì Safe Browsing đã là lớp chính và luôn chặn khi lỗi.
 */
export async function familyDnsVerdict(host: string): Promise<SafetyVerdict> {
  try {
    const res = await fetchWithTimeout(`https://family.cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`, {
      headers: { Accept: 'application/dns-json' },
    });
    if (!res.ok) return 'safe';
    const body = (await res.json()) as { Answer?: Array<{ type: number; data: string }> };
    return (body.Answer ?? []).some((a) => a.type === 1 && a.data === '0.0.0.0') ? 'unsafe' : 'safe';
  } catch {
    return 'safe';
  }
}

/** Cloudflare Turnstile: server tự kiểm tra mã (KT-21). */
export async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean> {
  if (!token) return false;
  try {
    const form = new URLSearchParams({ secret, response: token });
    if (ip) form.set('remoteip', ip);
    const res = await fetchWithTimeout('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    if (!res.ok) return false;
    const body = (await res.json()) as { success?: boolean };
    return body.success === true;
  } catch {
    return false;
  }
}

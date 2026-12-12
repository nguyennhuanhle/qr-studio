// Phụ thuộc thật, đọc từ biến môi trường của Vercel. Danh sách biến: server/README.md.
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { DEFAULT_LIMITS, makeHandlers, type Deps } from './handlers.js';
import { familyDnsVerdict, safeBrowsingLookup, verifyTurnstile } from './remote.js';
import { UpstashStore } from './store.js';

const env = (name: string, fallback = ''): string => process.env[name]?.trim() || fallback;
const num = (name: string, fallback: number) => {
  const n = Number(env(name));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

const sha256 = (s: string) => createHash('sha256').update(s).digest();

export function realDeps(): Deps {
  const redisUrl = env('UPSTASH_REDIS_REST_URL', env('KV_REST_API_URL'));
  const redisToken = env('UPSTASH_REDIS_REST_TOKEN', env('KV_REST_API_TOKEN'));
  if (!redisUrl || !redisToken) throw new Error('Thiếu UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN');
  const ipSalt = env('IP_HASH_SALT');
  if (!ipSalt) throw new Error('Thiếu IP_HASH_SALT');
  const turnstileSecret = env('TURNSTILE_SECRET');
  const sbKey = env('SAFE_BROWSING_KEY');
  const adminDigest = env('ADMIN_KEY') ? sha256(env('ADMIN_KEY')) : null;

  return {
    store: new UpstashStore(redisUrl, redisToken),
    now: () => Date.now(),
    random: () => randomInt(0, 2 ** 32) / 2 ** 32,
    hashIp: (ip) => createHash('sha256').update(`${ipSalt}|${ip}`).digest('hex').slice(0, 24),
    // Thiếu khoá thì luôn từ chối: không bao giờ chạy thật mà bỏ qua kiểm tra.
    verifyTurnstile: (token, ip) => (turnstileSecret ? verifyTurnstile(turnstileSecret, token, ip) : Promise.resolve(false)),
    safeBrowsing: (urls) => (sbKey ? safeBrowsingLookup(sbKey, urls) : Promise.reject(new Error('Thiếu SAFE_BROWSING_KEY'))),
    familyDns: familyDnsVerdict,
    adminKeyMatches: (key) => adminDigest !== null && key.length > 0 && timingSafeEqual(sha256(key), adminDigest),
    cronSecret: env('CRON_SECRET'),
    shortBase: env('SHORT_BASE', 'https://edtechcorner.com/short/'),
    selfHosts: env('SELF_HOSTS', 'edtechcorner.com,www.edtechcorner.com,edtechcorner-short.vercel.app').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
    limits: {
      perHour: num('LIMIT_PER_HOUR', DEFAULT_LIMITS.perHour),
      perDay: num('LIMIT_PER_DAY', DEFAULT_LIMITS.perDay),
      globalDay: num('DAILY_GLOBAL_LIMIT', DEFAULT_LIMITS.globalDay),
      checkPerMinute: DEFAULT_LIMITS.checkPerMinute,
      reportPerDay: DEFAULT_LIMITS.reportPerDay,
    },
  };
}

export const allowedOrigins = () =>
  env('ALLOWED_ORIGINS', 'https://edtechcorner.com,https://www.edtechcorner.com').split(',').map((s) => s.trim()).filter(Boolean);

let cached: ReturnType<typeof makeHandlers> | null = null;
/** Tạo handler một lần cho mỗi phiên chạy của function. */
export function handlers() {
  cached ??= makeHandlers(realDeps());
  return cached;
}

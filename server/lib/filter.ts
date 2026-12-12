// Bộ lọc tên link rút gọn (KT-16, LO-21). Chỉ chạy trên server.
import { normalizeSlug } from './slug.js';
import { ANYWHERE, TOKENS, type Category } from './wordlists.js';

type Term = { category: Category; term: string };

const anywhere: Term[] = [];
const tokenSeqs: Array<Term & { seq: string[] }> = [];
for (const category of Object.keys(TOKENS) as Category[]) {
  for (const term of ANYWHERE[category]) anywhere.push({ category, term });
  for (const term of TOKENS[category]) {
    tokenSeqs.push({ category, term, seq: term.split('-') });
    // Cụm dài, viết liền (từ 10 ký tự) cũng rõ nghĩa: "dang-cong-san" → chặn cả "dangcongsan" ở bất kỳ đâu.
    const joined = term.replace(/-/g, '');
    if (term.includes('-') && joined.length >= 10) anywhere.push({ category, term: joined });
  }
}

// Ký tự hay dùng để lách: "ph4nd0ng", "d1t". Số 1 có thể là i hoặc l nên thử cả hai.
const LEET_I: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };
const LEET_L: Record<string, string> = { ...LEET_I, '1': 'l' };
const leet = (s: string, map: Record<string, string>) => s.replace(/[0-9]/g, (d) => map[d] ?? d);
/** Gộp chữ lặp: "fuuuck" → "fuck". Số giữ nguyên ("bong88"). */
const squeeze = (s: string) => s.replace(/([a-z])\1+/g, '$1');

/** Các biến thể của một tên để so với danh sách. Luôn có bản gốc (đã chuẩn hoá), giữ số. */
export function variants(slug: string): string[] {
  const base = normalizeSlug(slug).replace(/[^a-z0-9-]/g, '');
  const out = new Set<string>();
  for (const v of [base, leet(base, LEET_I), leet(base, LEET_L)]) {
    out.add(v);
    out.add(squeeze(v));
  }
  return [...out];
}

export type FilterHit = { category: Category; term: string; variant: string };

/** Trả về từ trúng đầu tiên, hoặc null. Chỉ dùng nội bộ server và script kiểm tra; KHÔNG trả ra cho người dùng (LO-21). */
export function findBlocked(slug: string): FilterHit | null {
  for (const v of variants(slug)) {
    const joined = v.replace(/-/g, '');
    for (const t of anywhere) if (joined.includes(t.term)) return { category: t.category, term: t.term, variant: v };
    const tokens = v.split('-').filter(Boolean);
    for (const t of tokenSeqs) if (containsSeq(tokens, t.seq)) return { category: t.category, term: t.term, variant: v };
  }
  return null;
}

export const isBlockedSlug = (slug: string): boolean => findBlocked(slug) !== null;

function containsSeq(tokens: string[], seq: string[]): boolean {
  outer: for (let i = 0; i + seq.length <= tokens.length; i++) {
    for (let j = 0; j < seq.length; j++) if (tokens[i + j] !== seq[j]) continue outer;
    return true;
  }
  return false;
}

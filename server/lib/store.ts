// Kho dữ liệu: một tập lệnh Redis tối thiểu. Upstash (REST, không cần thư viện) khi chạy thật,
// bộ nhớ trong khi chạy thử local và trong script kiểm tra.

export interface Store {
  get(key: string): Promise<string | null>;
  /** nx: chỉ ghi khi chưa có (LO-26). ex: hết hạn sau n giây. Trả về false nếu nx mà key đã có. */
  set(key: string, value: string, opts?: { nx?: boolean; ex?: number }): Promise<boolean>;
  mget(keys: string[]): Promise<Array<string | null>>;
  /** Tăng bộ đếm; đặt hạn ex giây ở lần tăng đầu. */
  incr(key: string, ex: number): Promise<number>;
  lpush(key: string, value: string): Promise<void>;
  lrange(key: string, start: number, stop: number): Promise<string[]>;
  llen(key: string): Promise<number>;
  sadd(key: string, value: string): Promise<void>;
  sismember(key: string, value: string): Promise<boolean>;
  smembers(key: string): Promise<string[]>;
}

// ---------- Upstash Redis qua REST ----------
export class UpstashStore implements Store {
  constructor(private url: string, private token: string) {}

  private async cmd<T>(...args: Array<string | number>): Promise<T> {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args.map(String)),
    });
    const body = (await res.json()) as { result?: T; error?: string };
    if (!res.ok || body.error) throw new Error(`Upstash ${args[0]}: ${body.error ?? res.status}`);
    return body.result as T;
  }

  get(key: string) {
    return this.cmd<string | null>('GET', key);
  }
  async set(key: string, value: string, opts: { nx?: boolean; ex?: number } = {}) {
    const args: Array<string | number> = ['SET', key, value];
    if (opts.nx) args.push('NX');
    if (opts.ex) args.push('EX', opts.ex);
    return (await this.cmd<string | null>(...args)) === 'OK';
  }
  async mget(keys: string[]) {
    if (keys.length === 0) return [];
    return this.cmd<Array<string | null>>('MGET', ...keys);
  }
  async incr(key: string, ex: number) {
    const n = await this.cmd<number>('INCR', key);
    if (n === 1) await this.cmd('EXPIRE', key, ex);
    return n;
  }
  async lpush(key: string, value: string) {
    await this.cmd('LPUSH', key, value);
  }
  lrange(key: string, start: number, stop: number) {
    return this.cmd<string[]>('LRANGE', key, start, stop);
  }
  llen(key: string) {
    return this.cmd<number>('LLEN', key);
  }
  async sadd(key: string, value: string) {
    await this.cmd('SADD', key, value);
  }
  async sismember(key: string, value: string) {
    return (await this.cmd<number>('SISMEMBER', key, value)) === 1;
  }
  smembers(key: string) {
    return this.cmd<string[]>('SMEMBERS', key);
  }
}

// ---------- bộ nhớ trong (chạy thử) ----------
export class MemoryStore implements Store {
  private kv = new Map<string, { v: string; exp?: number }>();
  private lists = new Map<string, string[]>();
  private sets = new Map<string, Set<string>>();
  /** Đồng hồ giả để thử hết hạn; mặc định Date.now. */
  now: () => number = () => Date.now();

  private live(key: string) {
    const e = this.kv.get(key);
    if (e && e.exp !== undefined && e.exp <= this.now()) {
      this.kv.delete(key);
      return undefined;
    }
    return e;
  }
  async get(key: string) {
    return this.live(key)?.v ?? null;
  }
  async set(key: string, value: string, opts: { nx?: boolean; ex?: number } = {}) {
    if (opts.nx && this.live(key)) return false;
    this.kv.set(key, { v: value, exp: opts.ex ? this.now() + opts.ex * 1000 : undefined });
    return true;
  }
  async mget(keys: string[]) {
    return keys.map((k) => this.live(k)?.v ?? null);
  }
  async incr(key: string, ex: number) {
    const e = this.live(key);
    const n = (e ? Number(e.v) : 0) + 1;
    this.kv.set(key, { v: String(n), exp: e?.exp ?? this.now() + ex * 1000 });
    return n;
  }
  async lpush(key: string, value: string) {
    const l = this.lists.get(key) ?? [];
    l.unshift(value);
    this.lists.set(key, l);
  }
  async lrange(key: string, start: number, stop: number) {
    const l = this.lists.get(key) ?? [];
    return l.slice(start, stop === -1 ? undefined : stop + 1);
  }
  async llen(key: string) {
    return (this.lists.get(key) ?? []).length;
  }
  async sadd(key: string, value: string) {
    const s = this.sets.get(key) ?? new Set();
    s.add(value);
    this.sets.set(key, s);
  }
  async sismember(key: string, value: string) {
    return this.sets.get(key)?.has(value) ?? false;
  }
  async smembers(key: string) {
    return [...(this.sets.get(key) ?? [])];
  }
}

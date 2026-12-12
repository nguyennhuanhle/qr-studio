// Cloudflare Turnstile cho tab Shorten URL (KT-21, LO-24). Script chỉ được tải khi mở tab này (KT-23).

type RenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
  language: string;
  theme: 'light';
  'refresh-expired': 'auto';
};
type TurnstileApi = {
  render: (el: HTMLElement, opts: RenderOptions) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
    __qrStudioTurnstileReady?: () => void;
  }
}

export const SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '';

let loading: Promise<TurnstileApi> | null = null;

function load(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), 15000);
    window.__qrStudioTurnstileReady = () => {
      window.clearTimeout(timer);
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error('missing'));
    };
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__qrStudioTurnstileReady';
    s.async = true;
    s.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('blocked'));
    };
    document.head.append(s);
  }).catch((e) => {
    loading = null; // cho thử lại lần sau
    throw e;
  });
  return loading;
}

/** Một ô xác minh. `token` rỗng nghĩa là chưa qua hoặc đã hết hạn. */
export class TurnstileWidget {
  token = '';
  state: 'idle' | 'loading' | 'ready' | 'failed' | 'missing' = 'idle';
  private id = '';
  private api: TurnstileApi | null = null;

  constructor(private el: HTMLElement, private onChange: () => void) {}

  async mount(lang: string) {
    if (this.state === 'loading' || this.state === 'ready') return;
    if (!SITE_KEY) {
      this.state = 'missing';
      this.onChange();
      return;
    }
    this.state = 'loading';
    this.onChange();
    try {
      this.api = await load();
      this.id = this.api.render(this.el, {
        sitekey: SITE_KEY,
        language: lang,
        theme: 'light',
        'refresh-expired': 'auto',
        callback: (token) => {
          this.token = token;
          this.onChange();
        },
        'expired-callback': () => {
          this.token = '';
          this.onChange();
        },
        'error-callback': () => {
          this.token = '';
          this.onChange();
        },
      });
      this.state = 'ready';
    } catch {
      this.state = 'failed';
    }
    this.onChange();
  }

  /** Mã chỉ dùng được một lần: gọi sau mỗi lần gửi. */
  reset() {
    this.token = '';
    if (this.api && this.id) this.api.reset(this.id);
    this.onChange();
  }
}

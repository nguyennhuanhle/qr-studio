import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    // Trang nằm ở thư mục con (edtechcorner.com/specialtools/qrstudiopro/): đường dẫn tài nguyên phải tương đối.
    base: './',
    build: {
      rollupOptions: {
        // admin.html: trang quản trị link rút gọn (UC-36→40), không có link dẫn tới
        input: { main: 'index.html', admin: 'admin.html', terms: 'terms.html' },
      },
    },
    plugins: [
      {
        name: 'short-env-check',
        buildStart() {
          if (mode !== 'production') return;
          if (!env.VITE_TURNSTILE_SITE_KEY) this.warn('VITE_TURNSTILE_SITE_KEY đang trống: tab Shorten URL sẽ báo "chưa cấu hình". Điền vào .env.production.');
          else if (env.VITE_TURNSTILE_SITE_KEY.startsWith('1x0000')) this.warn('VITE_TURNSTILE_SITE_KEY đang là khoá thử nghiệm: server thật sẽ từ chối.');
        },
      },
    ],
  };
});

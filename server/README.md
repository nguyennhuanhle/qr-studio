# Dịch vụ rút gọn link `edtechcorner.com/short/<tên>`

Backend cho tab **Shorten URL** của QR Studio Pro (use case v1.4: UC-28→41, KT-15→25, LO-19→29 trong `../use-cases.md`).
Chạy trên Vercel (Node, không có thư viện ngoài), lưu dữ liệu ở Upstash Redis.

```
Trình duyệt (edtechcorner.com/specialtools/qrstudiopro/)
  ├─ tab QR Studio: không gọi mạng (KT-06, KT-23)
  └─ tab Shorten URL ── fetch ──► https://edtechcorner-short.vercel.app/api/short/{create,check,report,admin}
                                    (gọi thẳng, có CORS: Vercel thấy đúng IP người dùng để giới hạn số link)
Người mở link ──► edtechcorner.com/short/<tên> ── Netlify proxy 200 ──► edtechcorner-short.vercel.app/go/<tên> ── 302 ──► link đích
Vercel Cron 03:00 giờ VN ──► /api/cron/rescan (quét lại Safe Browsing, UC-41)
```

| File | Việc |
|---|---|
| `lib/slug.ts` | Quy tắc tên (KT-15, KT-17), tên ngẫu nhiên. Dùng chung với trình duyệt |
| `lib/target.ts` | Định dạng link đích (phần thuần của KT-19). Dùng chung với trình duyệt |
| `lib/wordlists.ts` | **Danh sách từ chặn** (KT-16). Chỉ ở server, không vào bundle trình duyệt |
| `lib/filter.ts` | Chuẩn hoá (bỏ dấu, số lách luật, chữ lặp) và so khớp |
| `lib/policy.ts` | Dịch vụ rút gọn khác, vòng lặp, tên miền nhà cái/đồi truỵ, tên miền bị chặn |
| `lib/remote.ts` | Google Safe Browsing, DNS lọc gia đình Cloudflare, Turnstile |
| `lib/handlers.ts` | Toàn bộ logic endpoint (nhận phụ thuộc qua `deps` để chạy thử được) |
| `lib/env.ts` | Đọc biến môi trường, tạo phụ thuộc thật |
| `api/…` | Điểm vào cho Vercel |
| `dev.ts` | Máy chủ chạy thử local (`npm run dev:api` ở thư mục gốc) |

## Chạy thử local

```bash
npm run dev:api     # API giả lập ở http://localhost:8787 (kho bộ nhớ, khoá quản trị: dev-admin)
npm run dev         # trang ở http://localhost:5173/#short, admin ở /admin.html
npm run verify:short   # bộ lọc với 237 tên mẫu + gọi thật mọi API, in kết quả ra để đọc
```

## Deploy lần đầu (anh làm các bước cần tài khoản)

1. **Upstash Redis**: Vercel → Storage / Marketplace → Upstash for Redis → tạo database (vùng Singapore), gắn vào dự án ở bước 2.
   Vercel tự thêm `KV_REST_API_URL` / `KV_REST_API_TOKEN` (hoặc đặt tay `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
2. **Dự án Vercel**: Add New → Project → repo `qr-studio` → **Root Directory = `server`**, Framework = Other, tên `edtechcorner-short`
   (tên khác thì sửa `VITE_SHORT_API_ORIGIN` trong `.env` / `.env.production` và `SELF_HOSTS`).
3. **Cloudflare Turnstile**: dashboard Cloudflare → Turnstile → Add widget, hostname `edtechcorner.com` (thêm `localhost` nếu muốn thử
   khoá thật ở máy), chế độ Managed. Site key → `VITE_TURNSTILE_SITE_KEY` trong `../.env.production`; Secret key → biến `TURNSTILE_SECRET` trên Vercel.
4. **Google Safe Browsing**: Google Cloud Console → bật "Safe Browsing API" → tạo API key, giới hạn key chỉ cho API này → `SAFE_BROWSING_KEY`.
   Lookup API miễn phí cho dùng phi thương mại; nếu edtechcorner có thu phí người dùng thì phải chuyển sang Web Risk API (có phí).
5. Biến môi trường còn lại trên Vercel (Production):

| Biến | Giá trị |
|---|---|
| `ADMIN_KEY` | chuỗi ngẫu nhiên dài (≥ 24 ký tự), dùng để vào `admin.html` |
| `IP_HASH_SALT` | chuỗi ngẫu nhiên; đổi sẽ làm mất liên kết với các bản ghi IP cũ |
| `CRON_SECRET` | chuỗi ngẫu nhiên; Vercel Cron tự gửi kèm khi gọi `/api/cron/rescan` |
| `TURNSTILE_SECRET`, `SAFE_BROWSING_KEY` | từ bước 3, 4 |
| `DAILY_GLOBAL_LIMIT` | tuỳ chọn, mặc định `1000` link/ngày cho toàn hệ thống (đổi lên `10000` được, xem ghi chú dưới) |
| `LIMIT_PER_HOUR`, `LIMIT_PER_DAY` | tuỳ chọn, mặc định `10` và `30` link mỗi IP |
| `ALLOWED_ORIGINS` | tuỳ chọn, mặc định `https://edtechcorner.com,https://www.edtechcorner.com` |
| `SHORT_BASE` | tuỳ chọn, mặc định `https://edtechcorner.com/short/` |
| `SELF_HOSTS` | tuỳ chọn, mặc định `edtechcorner.com,www.edtechcorner.com,edtechcorner-short.vercel.app` |

   Thiếu `TURNSTILE_SECRET` thì mọi yêu cầu tạo link bị từ chối; thiếu `SAFE_BROWSING_KEY` thì trả 503. Không có chế độ "bỏ qua kiểm tra".

6. **Netlify** (`edtechcorner_web/_redirects`), thêm các dòng (hai dòng đầu cho `edtechcorner.com/short` mở thẳng tab Rút gọn link):
   ```
   /short    /specialtools/qrstudiopro/?tab=short  302
   /short/   /specialtools/qrstudiopro/?tab=short  302
   /short/*  https://edtechcorner-short.vercel.app/go/:splat  200
   ```
7. **Trang**: `npm run build` ở thư mục gốc rồi thay toàn bộ `edtechcorner_web/specialtools/qrstudiopro/` bằng `dist/`
   (giờ có thêm `admin.html`).

## Kiểm sau deploy

```bash
curl -sI https://edtechcorner-short.vercel.app/go/khong-co          # 404
curl -s "https://edtechcorner-short.vercel.app/api/short/check?slug=thu-nghiem"   # {"status":"ok",...}
```
Tạo một link thật trên trang, rồi:
```bash
curl -sI https://edtechcorner.com/short/<tên-vừa-tạo>   # phải là 302 + Location: link đích (Netlify chuyển nguyên 302 về trình duyệt)
```
Nếu bước cuối trả 200 kèm nội dung trang đích (Netlify tự đi theo 302), chuyển dòng `_redirects` sang Netlify Edge Function.

## Ghi chú vận hành

- Function chạy ở `sin1` (Singapore, đặt trong `vercel.json`) cho gần Upstash và người dùng Việt Nam.

- **Giới hạn toàn hệ thống** là cầu dao chống spam, không phải mức dùng dự kiến. Mỗi lần tạo link tốn ~10 lệnh Redis và 1 lần gọi
  Safe Browsing. Ở mức 10.000 link/ngày: vượt hạn mức miễn phí của Upstash nếu ngày nào cũng chạm trần, và chạm quota
  Safe Browsing mặc định (~10.000 lần/ngày), khi đó link mới bị từ chối (LO-25) tới hôm sau.
- **Cron** quét tối đa 5.000 link mỗi lần (10 lần gọi Safe Browsing), lần sau quét tiếp từ chỗ dừng.
- **Khoá link** có tác dụng trong ≤ 5 phút vì trình duyệt/CDN giữ redirect 302 trong 5 phút.
- **Danh sách từ** ở `lib/wordlists.ts`. Sửa xong chạy `npx tsx scripts/short-filter.ts --wrong` (phải ra 0 ca khác kỳ vọng),
  thêm tên vào danh sách mẫu trong script nếu gặp ca mới.

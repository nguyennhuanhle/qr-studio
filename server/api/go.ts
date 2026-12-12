// GET /go/<tên> (vercel.json chuyển về đây) — chuyển hướng tới link đích (UC-35, LO-28, LO-29).
// edtechcorner.com/short/<tên> được Netlify proxy sang đây.
import { handlers } from '../lib/env.js';
import { pageError } from '../lib/pages.js';

export const GET = async (req: Request) => {
  try {
    return await handlers().go(req);
  } catch (err) {
    console.error(err);
    // Lỗi kho dữ liệu/cấu hình: trang báo lỗi gọn thay cho trang lỗi thô của Vercel; không cache.
    return new Response(pageError(), {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '120' },
    });
  }
};

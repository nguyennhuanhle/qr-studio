// Trang 404 / 410 cho người mở link (LO-28, LO-29). Song ngữ, không hiện link đích, không tải gì từ bên ngoài.

function page(code: number, en: { title: string; body: string }, vi: { title: string; body: string }): string {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${code} · ${vi.title} · EdTech Corner</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f2ee;color:#1b1f2a;
    font:15px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}
  main{max-width:460px;margin:24px;padding:28px 26px;background:#fff;border:1px solid #e6e2da;border-radius:14px}
  .code{margin:0 0 6px;color:#8a8f9c;font-weight:700;letter-spacing:.06em}
  h1{margin:0 0 6px;font-size:20px}
  p{margin:0 0 14px;color:#4b5263}
  hr{border:0;border-top:1px solid #e6e2da;margin:18px 0}
  a{color:#2f54d4;font-weight:600;text-decoration:none}
</style>
</head>
<body>
<main>
  <p class="code">${code}</p>
  <h1>${vi.title}</h1>
  <p>${vi.body}</p>
  <hr>
  <h1 lang="en">${en.title}</h1>
  <p lang="en">${en.body}</p>
  <a href="https://edtechcorner.com/">edtechcorner.com</a>
</main>
</body>
</html>`;
}

export const pageNotFound = () =>
  page(
    404,
    { title: 'This short link does not exist', body: 'Check the address again — it may have been typed or copied wrong.' },
    { title: 'Link rút gọn này không tồn tại', body: 'Hãy kiểm tra lại địa chỉ — có thể đã gõ hoặc chép sai.' },
  );

export const pageGone = () =>
  page(
    410,
    {
      title: 'This link has been removed',
      body: 'It was taken down for breaking the <a href="https://edtechcorner.com/specialtools/qrstudiopro/terms.html#en">terms of use</a> or for being flagged as unsafe. Think it’s a mistake? Write to <a href="mailto:contact@edtechcorner.com">contact@edtechcorner.com</a>.',
    },
    {
      title: 'Link này đã bị gỡ',
      body: 'Link đã bị gỡ do vi phạm <a href="https://edtechcorner.com/specialtools/qrstudiopro/terms.html#vi">điều khoản sử dụng</a> hoặc bị đánh giá là không an toàn. Nếu cho rằng có nhầm lẫn, hãy viết cho <a href="mailto:contact@edtechcorner.com">contact@edtechcorner.com</a>.',
    },
  );

export const pageError = () =>
  page(
    503,
    { title: 'Short links are temporarily unavailable', body: 'Please try this link again in a few minutes.' },
    { title: 'Link rút gọn tạm thời không mở được', body: 'Vui lòng mở lại link này sau vài phút.' },
  );

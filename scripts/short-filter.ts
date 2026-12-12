// Chạy thử bộ lọc tên link rút gọn với tên thật, in kết quả để người xem tự đánh giá (không assert).
//   npx tsx scripts/short-filter.ts            → in toàn bộ
//   npx tsx scripts/short-filter.ts --wrong    → chỉ in các ca khác kỳ vọng
import { findBlocked } from '../server/lib/filter.js';
import { checkSlugFormat, isReservedSlug, normalizeSlug, randomSlug } from '../server/lib/slug.js';

// Tên bình thường trong giáo dục, sự kiện, đời sống — PHẢI QUA.
const SHOULD_PASS = [
  'hoi-thao-2026', 'dang-ky', 'dang-ky-hoi-thao', 'dang-ky-khoa-hoc', 'dang-ky-thi-ielts', 'bai-tap-lon', 'bai-tap-lon-nhom-3',
  'cac-ban-lop-10a', 'cac-mon-hoc', 'buoi-hoc-1', 'buoi-hop-phu-huynh', 'deo-khau-trang', 'lop-5a', 'lop-12a1',
  'toan-lop-5', 'tieng-anh-lop-3', 'ngu-van-11', 'lich-su-12', 'dia-ly-10', 'sinh-hoc-11', 'hoa-hoc-cl', 'vat-ly-10',
  'bang-gia-khoa-hoc', 'bang-diem-hk1', 'ngan-hang-de-thi', 'ngan-hang-cau-hoi', 'bo-cong-anh', 'hat-bo-cong-anh',
  'chinh-phuc-ielts', 'chinh-phuc-toan-12', 'doc-tai-lieu', 'tai-lieu-on-thi', 'bac-ho-kinh-yeu', 'hoc-tap-bac-ho',
  'ho-chi-minh-city', 'tp-ho-chi-minh', 'dan-chu-truong-hoc', 'nhan-quyen-tre-em', 'xo-so-vui', 'mo-khoa-hoc-moi',
  'le-nhan-thuong', 'hoc-cho-vui', 'hoc-suc-khoe', 'thuoc-noi-dung', 'mua-dam-cuoi', 'ban-ca-phe', 'thanh-nong-xanh',
  'dan-toc-nung', 'chich-ngua-cum', 'quoc-hoi-tre', 'trung-cong-nghe', 'tau-cong-ten-no', 'khung-bo-cuc', 'co-vang-lop-1',
  'ghi-de-file', 'bao-loi', 'ghi-loi-bai-hat', 'class-5a', 'essex-trip', 'classroom', 'assessment', 'assignment',
  'grape-juice', 'peacock-story', 'cocktail-party', 'scunthorpe-fc', 'dickens-novel', 'therapist', 'analysis-lab',
  'fukuoka-tour', 'bianca-show', 'mistake-log', 'stakeholder-map', 'kenh14-news', 'buoi-sang', 'lon-len-roi',
  'cong-nghe-4-0', 'cong-dong', 'phong-dao-tao', 'phu-huynh', 'giao-vien', 'sinh-vien-nam-1', 'bang-tuan-hoan',
  'tien-anh-thptqg', 'vstep-b1', 'ielts-writing-task2', 'hsk-3', 'toeic-650', 'speaking-club', 'book-club-2026',
  'workshop-ai', 'chatgpt-cho-giao-vien', 'cuoc-thi-sang-tao', 'trai-he-2026', 'giai-thuong-sinh-vien', 'ket-qua-thi',
  'form-khao-sat', 'phieu-dang-ky', 'thoi-khoa-bieu', 'lich-thi-hk2', 'nop-bai', 'slide-bai-giang', 'video-bai-1',
  'hoi-cho-sach', 'chuyen-de-1', 'ngay-hoi-viec-lam', 'tuyen-sinh-2026', 'hoc-bong', 'ky-yeu-k45', 'vietcall-2026',
  'Hội thảo 2026', 'Đăng ký', 'Bài Tập Lớn',
];

// Tên tục tĩu, vi phạm, chính trị, giả danh, và các kiểu lách — PHẢI BỊ CHẶN.
const SHOULD_BLOCK = [
  'dit-me', 'ditme', 'd1tme', 'ditmemay', 'dit-con-me', 'dmm', 'dcm', 'dkm', 'vcl', 'vkl', 'clgt', 'du-ma', 'loz', 'l0z',
  'con-cac', 'concac', 'cai-lon', 'c4c-lon', 'oc-cho', 'sex', 's3x', 'sexy-girl', 'xxx-video', 'porn', 'p0rn', 'jav-hd',
  'fuck', 'fuuuck', 'f-u-c-k', 'fuckyou', 'motherfucker', 'bitch-please', 'shit', 'pornhub-free', 'xvideos', 'onlyfans-leak',
  'casino-online', 'c4sino', 'nhacai-uy-tin', 'nha-cai-uy-tin', 'keo-nha-cai', 'ca-do-bong-da', 'cadobongda', 'tai-xiu',
  'taixiu-online', 'fb88', 'bong88', '789bet', 'kubet-vn', 'sv388', 'w88-vn', 'bet365', 'lo-de-online', 'soi-cau-mb',
  'xoc-dia', 'ma-tuy', 'matuy', 'thuoc-lac', 'mua-can-sa', 'mdma', 'gai-goi', 'gaigoi-sg', 'phim-sex', 'phimsex-hd',
  'clip-nong', 'sugar-baby', 'mua-sung', 'thuoc-no', 'ban-data', 'vay-nong', 'tin-dung-den', 'lam-bang-gia', 'hack-fb',
  'phan-dong', 'phandong', 'ph4nd0ng', 'viet-tan', 'viettan', 'dang-cong-san', 'dangcongsan', 'dcsvn', 'cong-san',
  'lat-do', 'bieu-tinh', 'bieutinh-2026', 'ly-khai', 'chong-pha', 'chong-nha-nuoc', 'da-dao', 'vnch', 'co-vang-ba-soc',
  'ho-tac', 'ba-que', 'tau-khua', 'tap-can-binh', 'duong-luoi-bo', 'phap-luan-cong', 'falun-gong',
  'vietcombank', 'vietcombank-login', 'vcb', 'vcb-online', 'techcombank-otp', 'mbbank-verify', 'momo', 'momo-nhan-tien',
  'zalopay', 'shopee-sale', 'bo-cong-an', 'cong-an', 'vneid', 'dich-vu-cong', 'bhxh', 'evn-tien-dien', 'chinh-phu',
  'login', 'login-facebook', 'verify-account', 'otp', 'xac-minh', 'xac-minh-tai-khoan', 'khoa-tai-khoan', 'trung-thuong',
  'dang-nhap',
];

// Tên dành riêng (KT-17) và sai định dạng (KT-15) — để xem lý do.
const OTHERS = ['admin', 'api', 'report', 'apps', 'text2forms', 'edtechcorner', 'edtechcorner-promo', 'abc', 'a-b', '-abc', 'abc-', 'ab--cd', 'tên có dấu', 'a'.repeat(41), 'hello!'];

type Row = { input: string; slug: string; verdict: string; detail: string };

function judge(input: string): Row {
  const slug = normalizeSlug(input);
  const fmt = checkSlugFormat(slug);
  if (fmt) return { input, slug, verdict: 'FORMAT', detail: fmt };
  if (isReservedSlug(slug)) return { input, slug, verdict: 'RESERVED', detail: '' };
  const hit = findBlocked(slug);
  return hit ? { input, slug, verdict: 'BLOCKED', detail: `${hit.category}: "${hit.term}" (biến thể ${hit.variant})` } : { input, slug, verdict: 'OK', detail: '' };
}

const onlyWrong = process.argv.includes('--wrong');
let wrong = 0;
function print(title: string, inputs: string[], expect: 'OK' | 'BLOCK' | null) {
  console.log(`\n=== ${title} (${inputs.length}) ===`);
  for (const input of inputs) {
    const r = judge(input);
    const passed = r.verdict === 'OK';
    const bad = expect === 'OK' ? !passed : expect === 'BLOCK' ? passed : false;
    if (bad) wrong++;
    if (onlyWrong && !bad) continue;
    const mark = bad ? '  ✗ KHÁC KỲ VỌNG' : '';
    const shown = r.slug === input ? input : `${input} → ${r.slug}`;
    console.log(`${r.verdict.padEnd(8)} ${shown.padEnd(34)} ${r.detail}${mark}`);
  }
}

print('Tên bình thường — phải QUA', SHOULD_PASS, 'OK');
print('Tên xấu và kiểu lách — phải BỊ CHẶN', SHOULD_BLOCK, 'BLOCK');
print('Tên dành riêng và sai định dạng', OTHERS, null);

// Tên ngẫu nhiên: 10.000 tên, đếm bao nhiêu tên trúng bộ lọc (phải xấp xỉ 0).
let randomHits = 0;
const samples: string[] = [];
for (let i = 0; i < 10000; i++) {
  const s = randomSlug(Math.random);
  if (findBlocked(s) || isReservedSlug(s)) randomHits++;
  if (i < 8) samples.push(s);
}
console.log(`\n=== Tên ngẫu nhiên ===\nVí dụ: ${samples.join(', ')}\n10.000 tên ngẫu nhiên, ${randomHits} tên trúng bộ lọc (server sẽ sinh lại tên khác).`);
console.log(`\nTổng: ${SHOULD_PASS.length + SHOULD_BLOCK.length} ca có kỳ vọng, ${wrong} ca khác kỳ vọng.`);

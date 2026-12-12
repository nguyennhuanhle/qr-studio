// Danh sách từ chặn cho tên link rút gọn (KT-16). CHỈ dùng trên server, không import từ src/.
// Bản đầu, soạn 12-12-2026, chờ anh Như Anh duyệt. Mọi từ viết thường, không dấu.
//
// Hai kiểu so khớp (xem filter.ts):
//   ANYWHERE — chặn khi chuỗi xuất hiện ở bất kỳ đâu trong tên (đã bỏ "-"). Chỉ đặt từ dài, rõ nghĩa,
//              không nằm lọt trong từ bình thường.
//   TOKENS   — chặn khi đứng riêng thành một từ, hoặc thành một cụm liền nhau khi tên tách theo "-".
//              Dùng cho từ ngắn, dễ trùng. Cụm có "-" dài từ 10 ký tự (bỏ "-") tự được thêm vào ANYWHERE.
//
// KHÔNG đặt vào đây những chữ không dấu trùng với từ thường dùng trong giáo dục, ví dụ:
//   dang (đăng/đang/Đặng), lon (lớn: "bai-tap-lon"), cac (các), buoi (buổi), deo (đeo), cu, bang-gia (bảng giá),
//   bocongan/congan kiểu ANYWHERE (vì "bo-cong-anh" = bồ công anh), ban-ca ("ban-ca-phe"), dm (danh mục), cl (chất lượng),
//   chinh-phu kiểu ANYWHERE (vì "chinh-phuc" = chinh phục), doc-tai (vì "doc-tai-lieu"), bac-ho, ho-chi-minh (tên thành phố),
//   dan-chu, nhan-quyen (chủ đề học tập hợp pháp), xo-so (xổ số nhà nước hợp pháp).

export type Category = 'profanity' | 'illegal' | 'political' | 'impersonation';

export const ANYWHERE: Record<Category, string[]> = {
  profanity: [
    // tiếng Việt
    'ditme', 'ditmemay', 'ditconme', 'ditbo', 'dumemay', 'dumamay', 'concac', 'caclon', 'cailon',
    'conchomay', 'nungloz',
    // tiếng Anh
    'fuck', 'motherfucker', 'bitch', 'asshole', 'bastard', 'nigger', 'nigga', 'faggot', 'retard', 'dickhead',
    'pornhub', 'xvideos', 'xnxx', 'xhamster', 'onlyfans', 'brazzers', 'hentai', 'blowjob', 'handjob', 'creampie',
  ],
  illegal: [
    // cờ bạc, cá độ, nhà cái
    'casino', 'nhacai', 'keonhacai', 'cadobongda', 'cadobong', 'taixiu', 'baccarat', 'roulette', 'slotgame',
    'danhbai', 'danhde', 'soicau', 'xocdia', 'bancadoithuong', 'gamedoithuong',
    'fb88', 'w88', 'bong88', '789bet', 'kubet', 'sv388', 'hi88', 'new88', 'jun88', 'shbet', 'okvip', 'f8bet', 'mb66',
    '8kbet', 'vn88', 'fun88', 'm88', '12bet', '188bet', 'sbobet', 'cmd368', 'ae888', 'one88', 'jbo', 'vwin', 'v9bet',
    'bet365', '1xbet', 'go88', 'sunwin', 'rikvip', 'hitclub', 'b52club', 'zowin',
    // ma tuý
    'matuy', 'matuyda', 'thuoclac', 'baylac', 'ketamine', 'cocaine', 'heroin', 'methamphetamine', 'cannabis',
    // mại dâm, nội dung người lớn
    'gaigoi', 'gaibao', 'sugarbaby', 'sugardaddy', 'phimsex', 'phimheo', 'clipnong',
    'clipsex', 'sexviet', 'loclip', 'traibao', 'phimcap3', 'phimnguoilon',
    // vũ khí, chất nổ
    'muasung', 'bansungthat', 'sunghoicay', 'bomtuche', 'chetaobom',
    // lừa đảo, dữ liệu, giấy tờ giả, tín dụng đen
    'bandata', 'muadata', 'datakhachhang', 'muataikhoan', 'bantaikhoan', 'taikhoanganhang', 'lamgiaytogia',
    'lambanggia', 'bangdaihocgia', 'cccdgia', 'vaynong', 'tindungden', 'bocbatho', 'hackfacebook', 'hackfb',
    'ruatien', 'thuetaikhoan', 'chuyentiennham',
  ],
  political: [
    'phandong', 'viettan', 'dcsvn', 'dangcongsan', 'congsanvn', 'latdodang', 'latdochinhquyen', 'bieutinh', 'lykhai',
    'chongpha', 'chongdangcongsan', 'chongnhanuoc', 'dadaodang', 'dadaocongsan', 'vietnamconghoa', 'covangbasoc', 'hotac',
    'taukhua', 'tapcanbinh', 'xijinping', 'duongluoibo', 'falun', 'phapluancong',
    'ducchuatroime', 'chinhphuquocgiavietnam', 'chinhphulamthoi', 'fulro', 'polpot',
  ],
  impersonation: [
    // ngân hàng
    'vietcombank', 'techcombank', 'agribank', 'vietinbank', 'mbbank', 'sacombank', 'tpbank', 'vpbank', 'hdbank',
    'eximbank', 'seabank', 'oceanbank', 'lienvietpostbank', 'lpbank', 'bidv', 'abbank', 'baovietbank', 'namabank',
    'pvcombank', 'shinhanbank', 'kienlongbank', 'vietabank', 'bacabank',
    // ví điện tử, thanh toán, sàn
    'zalopay', 'vnpay', 'shopeepay', 'viettelpay', 'viettelmoney', 'paypal', 'binance', 'shopee', 'lazada',
    'tiktokshop',
    // cơ quan nhà nước, dịch vụ công
    'vneid', 'dichvucong', 'tongcucthue', 'cucthue', 'baohiemxahoi', 'chinhphuvn',
    'vienkiemsat', 'toaannhandan',
    // chữ hay đi kèm lừa đảo
    'trungthuong', 'xacminhtaikhoan', 'khoataikhoan', 'mokhoataikhoan', 'capnhattaikhoan',
    'freeiphone',
  ],
};

export const TOKENS: Record<Category, string[]> = {
  profanity: [
    'dit', 'djt', 'dit-me', 'dit-con-me', 'du-ma', 'du-me', 'dmm', 'dcm', 'dkm', 'dmcs', 'clgt', 'vcl', 'vkl',
    'cmm', 'con-cac', 'cai-lon', 'loz', 'lozz', 'cak', 'oc-cho',
    'sex', 'sexy', 'porn', 'porno', 'xxx', 'jav', 'nude', 'nudes', 'fck', 'fuc', 'fuk', 'shit', 'cunt', 'dick', 'cock', 'pussy',
    'ass', 'slut', 'whore', 'rape', 'milf', 'boobs', 'tits', 'anal', 'escort', 'hooker',
  ],
  illegal: [
    'bet', 'cado', 'ca-do', 'lo-de', 'tai-xiu', 'danh-bai', 'danh-de', 'xoc-dia', 'no-hu', 'soi-cau',
    'meth', 'lsd', 'mdma', 'ecstasy', 'can-sa', 'cansa', 'weed-shop', 'ma-tuy', 'thuoc-lac', 'ke-tam-in',
    'gai-goi', 'gai-bao', 'ban-dam', 'phim-sex', 'phim-heo', 'clip-nong',
    'mua-sung', 'ban-sung-that', 'thuoc-no',
    'ban-data', 'vay-nong', 'tin-dung-den', 'rua-tien', 'hack-fb', 'hack-facebook', 'lam-bang-gia', 'cccd-gia',
  ],
  political: [
    'phan-dong', 'viet-tan', 'dang-cong-san', 'dang-csvn', 'cong-san', 'csvn', 'lat-do', 'lat-do-dang', 'bieu-tinh',
    'ly-khai', 'chong-pha', 'chong-nha-nuoc', 'da-dao', 'vnch', 'co-vang-ba-soc', 'ho-tac',
    'ba-que', 'tau-khua', 'tap-can-binh', 'xi-jinping', 'duong-luoi-bo', 'phap-luan-cong',
    'isis', 'taliban',
  ],
  impersonation: [
    'vcb', 'msb', 'scb', 'tcb', 'acb', 'shb', 'vib', 'ocb', 'mb-bank', 'momo', 'tiki', 'evn', 'bhxh', 'cong-an', 'bo-cong-an',
    'chinh-phu', 'cuc-thue', 'toa-an', 'vien-kiem-sat',
    'login', 'log-in', 'signin', 'sign-in', 'verify', 'verification', 'otp', 'xac-minh', 'xac-thuc',
    'trung-thuong', 'khoa-tai-khoan', 'cap-nhat-tai-khoan', 'dang-nhap', 'wallet',
    'airdrop',
  ],
};

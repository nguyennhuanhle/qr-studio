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

export type Category = 'profanity' | 'illegal' | 'political' | 'impersonation' | 'protected';

// Tên người được bảo vệ (yêu cầu của anh Như Anh, 13-12-2026): chặn MỌI tên link có chứa các tên này, vì không tách được
// "mạo danh/xúc phạm" với "dùng bình thường" chỉ từ vài chữ. Khớp khi:
//   - đứng thành cụm riêng: "thay-nhu-anh-official", "mochi-ngu", "su-minh-tue-gia";
//   - hoặc một từ viết liền BẮT ĐẦU bằng tên (có thể kèm danh xưng ở HONORIFICS): "nhuanhdeptrai", "thaynhuanh", "thichminhtue".
// Không dùng kiểu ANYWHERE vì trùng từ thường khi viết liền: "loinhuanhangnam" (lợi nhuận hàng năm), "khongmai" (không mai),
// "mochitiet" (mở chi tiết). Cái giá chấp nhận: "giong-nhu-anh", "nhu-anh-sang" (như ánh sáng), "banh-mochi" cũng bị chặn.
export const PROTECTED_NAMES = ['nhu-anh', 'hong-mai', 'minh-tue', 'mochi'];
export const HONORIFICS = ['thay', 'co', 'mr', 'ms', 'mrs', 'miss', 'su', 'thich', 'le', 'lenguyen', 'nguyen', 'chi', 'anh', 'em', 'be', 'ba', 'ong', 'bac', 'chu'];

export const ANYWHERE: Record<Exclude<Category, 'protected'>, string[]> = {
  profanity: [
    // tiếng Việt
    'ditmemay', 'ditconme', 'dumemay', 'dumamay', 'concac', 'caclon',
    'conchomay', 'nungloz',
    // tiếng Anh
    'fuck', 'motherfucker', 'bitch', 'asshole', 'bastard', 'nigger', 'nigga', 'faggot', 'dickhead',
    'pornhub', 'xvideos', 'xnxx', 'xhamster', 'onlyfans', 'brazzers', 'hentai', 'blowjob', 'handjob', 'creampie',
  ],
  illegal: [
    // cờ bạc, cá độ, nhà cái
    'casino', 'keonhacai', 'cadobongda', 'cadobong', 'taixiu', 'baccarat', 'roulette', 'slotgame',
    'danhbai', 'danhde', 'soicau', 'xocdia', 'bancadoithuong', 'gamedoithuong',
    'fb88', 'w88', 'bong88', '789bet', 'kubet', 'sv388', 'hi88', 'new88', 'jun88', 'shbet', 'okvip', 'f8bet', 'mb66',
    '8kbet', 'vn88', 'fun88', 'm88', '12bet', '188bet', 'sbobet', 'cmd368', 'ae888', 'one88', 'jbo', 'vwin', 'v9bet',
    'bet365', '1xbet', 'go88', 'sunwin', 'rikvip', 'hitclub', 'b52club', 'zowin',
    // ma tuý
    'matuy', 'matuyda', 'thuoclac', 'baylac', 'heroin', 'methamphetamine', 'cannabis',
    // mại dâm, nội dung người lớn
    'gaigoi', 'gaibao', 'sugarbaby', 'sugardaddy', 'phimsex', 'phimheo', 'clipnong',
    'clipsex', 'sexviet', 'loclip', 'phimcap3', 'phimnguoilon',
    // vũ khí, chất nổ
    'muasung', 'bansungthat', 'sunghoicay', 'bomtuche', 'chetaobom',
    // lừa đảo, dữ liệu, giấy tờ giả, tín dụng đen
    'bandata', 'muadata', 'datakhachhang', 'muataikhoan', 'bantaikhoan', 'taikhoanganhang', 'lamgiaytogia',
    'lambanggia', 'bangdaihocgia', 'cccdgia', 'vaynong', 'tindungden', 'bocbatho', 'hackfacebook', 'hackfb',
    'ruatien', 'thuetaikhoan', 'chuyentiennham',
  ],
  political: [
    'phandong', 'viettan', 'dcsvn', 'dangcongsan', 'congsanvn', 'latdodang', 'latdochinhquyen', 'bieutinh', 'lykhai',
    'chongdangcongsan', 'chongnhanuoc', 'dadaodang', 'dadaocongsan', 'vietnamconghoa', 'covangbasoc', 'hotac',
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

export const TOKENS: Record<Exclude<Category, 'protected'>, string[]> = {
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

// ── Bổ sung 13-12-2026 (nghiên cứu: blue-eyes-vn/vietnamese-offensive-words, LDNOOBW, danh sách web cờ bạc của Bộ TT&TT,
//    cảnh báo lừa đảo của Bộ Công an/chongluadao.vn). Đã bỏ những từ trùng nghĩa thường; xem lý do trong
//    _deliverables/bo-loc-mo-rong-13-12.md. Thay cho các mục ANYWHERE quá rộng đã gỡ: nhacai (chặn "tao-nhac-ai"),
//    chongpha ("chong-phat-xit"), ditbo/ditme ("edit-box", "edit-me"), retard ("fire-retardant"),
//    traibao ("trai-bao-ton"), cailon ("song-cai-lon"), ketamine/cocaine (thay bằng ketamin/cocain).
ANYWHERE.profanity.push(
  'ditmemay', 'ditconme', 'caidaubuoi', 'concak', 'nungcak', 'dmconcho', 'cuccut', 'vailoz', 'vailol', 'sapmatlon',
  'sapmatloz', 'matloz', 'matlol', 'thangml', 'nunglon', 'diloz', 'dilol', 'dimemay', 'tiensunhamay',
  'bukkake', 'gangbang', 'cumshot', 'deepthroat', 'dildo', 'masturbat', 'fellatio', 'cunnilingus', 'anilingus',
  'bestiality', 'beastiality', 'pedophile', 'paedophile', 'jailbait', 'camwhore', 'camslut', 'bangbros', 'shemale',
  'rimjob', 'footjob', 'goatse', 'bollocks', 'bullshit', 'jizz', 'nsfw', 'orgasm', 'incest', 'upskirt', 'bdsm', 'sexcam',
  'livesex', 'camgirl', 'sexchat', 'pthc', 'lolicon', 'shotacon', 'childporn', 'vlxx', 'viet69', 'heovl', 'javhd',
  'xvideo', 'redtube', 'youporn', 'spankbang', 'chaturbate', 'stripchat', 'fansly', 'siegheil', 'whitepower', 'kichduc',
);
ANYWHERE.illegal.push(
  'nhacaiuytin', 'nhacaionline',
  '8xbet', 'mu88', 'j88', 'hb88', '33win', 'u888', 'qq88', 'tk88', 'f168', 'mm88', 'ee88', 'tf88', 'may88', 'red88',
  'da88', 'dabet', 'bk8', 'k8vn', 'letou', 'happyluke', 'oppabet', 'sbotop', 'thabet', 'fabet', 'kuwin', 'ku789',
  'iwinclub', '789club', 'yo88', 'gemwin', 'twin68', 'sun52', 'bayvip', 'win79', 'vip79',
  'gamebaidoithuong', 'tylekeo', 'keobongda', 'soikeo', 'sicbo', 'bachthulo', 'dagatructiep', 'dagathomo',
  'ketamin', 'cocain', 'marijuana', 'fentanyl', 'namthucthan',
  'sungpcp', 'sungtuche', 'sungbandanbi', 'binhxithoicay', 'duicuidien',
  'viecnheluongcao', 'nhanquatrian', 'laylaitienbilua', 'accclone', 'hackzalo', 'phoibang', 'cmndgia',
);
ANYWHERE.political.push('chongphanhanuoc', 'chinhphuvietnamtudo', 'hoianhemdanchu', 'neonazi');
ANYWHERE.impersonation.push(
  'pgbank', 'saigonbank', 'vietbank', 'bvbank', 'gpbank', 'cbbank', 'hsbc', 'citibank', 'wooribank', 'dongabank',
  'vietcapitalbank', 'napas', 'internetbanking', 'ebanking', 'payoo', 'vtcpay', 'grabpay',
  'vnpost', 'viettelpost', 'jtexpress', 'vssid', 'evnhcmc', 'evnhanoi', 'evnspc', 'mobifone', 'vinaphone',
  'metamask', 'trustwallet', 'bybit', 'coinbase', 'huobi', 'remitano', 'kucoin',
  'walletconnect', 'seedphrase', 'securelogin', 'webscr', 'freerobux', 'freevbucks', 'nhankimcuong', 'khoasim',
  'chuanhoathuebao', 'nopphatnguoi',
);
TOKENS.profanity.push(
  'ditme', 'dit-bo', 'cailon', 'retard', 'dmmm', 'cmn', 'cmnl', 'dcmm', 'vai-loz', 'vlon', 'vloz', 'vlol', 'buscu', 'dech', 'vleu',
  'chich-choac', 'kike', 'chink', 'spic', 'twat', 'wank', 'horny', 'orgy', 'erotic', 'boner', 'kys', 'pedo', '1488',
  'heil-hitler', 'kkk', 'loan-luan', 'gai-dich-vu', 'dich-vu-nguoi-lon', 'bao-nuoi', 'traibao', // không có 'trai-bao': "trai-bao-ton"
);
TOKENS.illegal.push(
  'nha-cai', 'ok9', 'iwin', 'nuoi-lo', 'dan-de', 'lo-xien', 'xi-ke', 'keo-ke', 'bong-cuoi', 'nuoc-vui', 'weed', 'kush',
  'sung-pcp', 'ak47', 'ca-cuoc-bong-da', 'tuyen-ctv-online', 'nhiem-vu-online', 'kiem-tien-online', 'hoa-hong-cao',
  'tha-tim-kiem-tien', 'vay-tien-online', 'app-vay', 'giai-ngan-nhanh', 'boc-bat-ho', 'lam-bang-dai-hoc',
  'mua-bang-dai-hoc', 'mua-bang-ielts', 'bang-ielts-gia', 'bang-lai-gia', 'sim-rac', 'ban-via', 'via-fb', 'acc-clone',
  'usdt', 'x2-tai-khoan',
);
TOKENS.political.push(
  '3-que', '3que', 'degar', 'tu-tri-tay-nguyen', 'tin-lanh-degar', 'nha-nuoc-degar', 'jihad', 'al-qaeda', 'alqaeda',
);
TOKENS.impersonation.push(
  'ncb', 'sbv', 'nhnn', 'okx', 'mexc', 'khoa-sim', 'tai-khoan-bi-khoa', 'giao-dich-bat-thuong', 'account-update',
  'update-account', 'account-suspended', 'unlock-account', 'confirm-identity', 'wallet-connect', 'seed-phrase',
  'facebook-support', 'apple-support',
);

// Cụm tuyên truyền hợp pháp ở trường học: bỏ qua trước khi so khớp, để "phong-chong-ma-tuy" không bị chặn vì "ma-tuy".
// Chỉ miễn cho bốn nhóm trên, KHÔNG miễn cho tên được bảo vệ.
export const ALLOW_PHRASES = [
  'phong-chong-ma-tuy', 'chong-ma-tuy', 'noi-khong-voi-ma-tuy', 'tac-hai-ma-tuy', 'tac-hai-cua-ma-tuy',
  'phong-chong-mai-dam', 'phong-chong-te-nan', 'phong-chong-co-bac', 'phong-chong-danh-bac', 'phong-chong-lua-dao',
  'canh-bao-lua-dao', 'nhan-dien-lua-dao', 'phong-chong-xam-hai', 'phong-chong-bao-luc',
];

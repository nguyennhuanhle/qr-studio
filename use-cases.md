# Use Cases — QR Studio Pro (tạo QR cho URL + rút gọn link)

> Source of truth. Mọi code phải khớp file này. Cập nhật file này TRƯỚC khi thêm feature mới.
> Trạng thái: **v1.4 — đã duyệt 2026-12-12** (v1.1: giao diện tiếng Anh, UC-20→22; v1.2: footer tác giả, UC-23; v1.3: logo giữa QR, UC-24→27; v1.4: tab Shorten URL, UC-28→41, KT-15→25, LO-19→29, sửa KT-06/KT-07).

## Roles

- **Người tạo** — người mở tab QR Studio, nhập URL, tuỳ biến giao diện QR rồi tải về. Không cần đăng nhập.
- **Người quét** — người cầm điện thoại quét QR đã in/đăng. Không dùng app, nhưng là người quyết định QR "đạt" hay không.
- **Người rút gọn** *(v1.4)* — bất kỳ ai mở tab Shorten URL. Không đăng nhập.
- **Người mở link** *(v1.4)* — người bấm hoặc quét `edtechcorner.com/short/<tên>`.
- **Quản trị** *(v1.4)* — chủ app. Dùng khoá quản trị để khoá link và xem báo cáo.
- **Hệ thống (cron)** *(v1.4)* — mỗi ngày quét lại các link đang hoạt động.

---

## Người tạo

### Có thể

**Nhập URL**
- UC-01. Là người tạo, tôi có thể dán/gõ một URL và thấy QR xem trước cập nhật ngay khi gõ, để không phải bấm "Tạo".
- UC-02. Là người tạo, tôi có thể gõ URL thiếu `https://` (vd `edtechcorner.vn/abc`) và hệ thống tự thêm `https://`, có ghi chú cho tôi biết, để khỏi gõ dài.

**Hoạ tiết (pattern)**
- UC-03. Là người tạo, tôi có thể chọn kiểu hoạ tiết cho các ô dữ liệu: Vuông, Chấm tròn, Bo góc, Bo góc liền khối, Lá (classy), Kim cương, Sọc dọc, Sọc ngang — để QR hợp phong cách thương hiệu.
- UC-04. Là người tạo, tôi có thể chọn riêng kiểu "mắt" QR (3 ô vuông lớn ở góc): khung mắt (vuông / bo góc / tròn / lá) và tròng mắt (vuông / tròn / bo góc / kim cương).

**Màu sắc**
- UC-05. Là người tạo, tôi có thể chọn màu cho hoạ tiết và màu nền, để QR khớp màu thương hiệu.
- UC-06. Là người tạo, tôi có thể bật gradient 2 màu (tuyến tính có góc xoay, hoặc toả tròn) cho hoạ tiết.
- UC-07. Là người tạo, tôi có thể đặt màu mắt QR khác màu hoạ tiết (khung mắt và tròng mắt mỗi phần một màu).
- UC-08. Là người tạo, tôi có thể chọn nền trong suốt để đặt QR lên ảnh/thiết kế khác.

**Caption**
- UC-09. Là người tạo, tôi có thể thêm một dòng chữ (caption) như "Quét để đăng ký" để người quét biết QR dẫn đi đâu.
- UC-10. Là người tạo, tôi có thể chỉnh caption: vị trí (trên / dưới QR), phông (4 kiểu: Sans, Serif, Mono, Rounded), cỡ chữ, đậm/thường, màu chữ.

**Frame**
- UC-11. Là người tạo, tôi có thể chọn khung bao quanh QR: Không khung, Viền vuông, Viền bo góc, Nhãn đáy (caption nằm trong dải màu dưới QR), Bong bóng chat (có đuôi chỉ xuống).
- UC-12. Là người tạo, tôi có thể chỉnh màu khung, độ dày viền, và khi khung có dải nhãn thì caption tự nằm trong dải đó với màu chữ tương phản.

**Xuất file**
- UC-13. Là người tạo, tôi có thể tải QR (gồm cả khung + caption) dưới dạng PNG với kích thước chọn sẵn 512 / 1024 / 2048 / 4096 px.
- UC-14. Là người tạo, tôi có thể tải bản SVG (vector) để in khổ lớn không vỡ.
- UC-15. Là người tạo, tôi có thể sao chép ảnh PNG vào clipboard để dán thẳng vào Word/Canva/Zalo.
- UC-16. Là người tạo, tôi nhận file có tên gợi ý theo tên miền (vd `qr-edtechcorner.vn.png`).
- UC-17. Là người tạo, tôi có thể bấm "Về mặc định" để xoá mọi tuỳ biến và bắt đầu lại.

**Ngôn ngữ giao diện** *(v1.1)*
- UC-20. Là người tạo, tôi có thể đổi giao diện giữa English và Tiếng Việt bằng nút EN/VI ở đầu trang.
- UC-21. Là người tạo, khi mở app lần đầu, tôi thấy giao diện tiếng Anh (mặc định).
- UC-22. Là người tạo, khi mở lại app, tôi thấy đúng ngôn ngữ đã chọn lần trước (chỉ lưu trên trình duyệt của tôi).

**Footer** *(v1.2)*
- UC-23. Là người tạo, tôi thấy ở cuối trang dòng "Developed by Mr Le Nguyen Nhu Anh © <năm hiện tại>"; tên tác giả là link tới https://edtechcorner.com (mở tab mới), năm tự cập nhật theo đồng hồ máy.

**Logo** *(v1.3)*
- UC-24. Là người tạo, tôi có thể chọn ảnh logo (PNG, JPG, SVG, WebP) từ máy và thấy logo hiện ngay ở giữa QR.
- UC-25. Là người tạo, tôi có thể chỉnh cỡ logo từ 10% đến 30% bề rộng vùng mã (mặc định 20%) và chọn nền phía sau logo: không nền, vuông bo góc, hoặc tròn (nền tô màu nền QR).
- UC-26. Là người tạo, tôi có thể bỏ logo; nút "Về mặc định" cũng bỏ logo.
- UC-27. Là người tạo, tôi nhận file PNG/SVG có logo; file SVG tự chứa ảnh logo nên mở ở máy khác vẫn thấy.

### Không thể
- KT-01. Là người tạo, tôi KHÔNG THỂ tạo QR cho URL có scheme khác `http`/`https` (`javascript:`, `data:`, `file:`, `intent:`…) — app chỉ dành cho link web, chặn để không tạo QR độc hại.
- KT-02. Là người tạo, tôi KHÔNG THỂ tải/sao chép khi chưa có URL hợp lệ — nút tải bị vô hiệu, tránh xuất ra QR rỗng hoặc QR cũ.
- KT-03. Là người tạo, tôi KHÔNG THỂ bỏ hoàn toàn vùng trống quanh QR (quiet zone luôn ≥ 2 ô) — máy quét cần vùng này để nhận diện.
- KT-04. Là người tạo, tôi KHÔNG THỂ nhập caption dài quá 60 ký tự hoặc nhiều dòng — dài hơn sẽ tràn khung và nhỏ chữ đến mức không đọc được.
- KT-05. Là người tạo, tôi KHÔNG THỂ chọn kích thước PNG ngoài 4 mức có sẵn — dưới 512 thì mờ khi in, trên 4096 dễ làm treo trình duyệt.
- KT-06. Là người tạo, tôi KHÔNG THỂ khiến URL của mình bị gửi lên server khi dùng tab QR Studio — mọi thứ chạy trong trình duyệt. Chỉ tab Shorten URL gửi link, và chỉ khi tôi bấm Rút gọn (KT-23). *(sửa ở v1.4)*
- KT-09. Là người tạo, tôi KHÔNG THỂ làm mất link, thiết kế hay caption khi đổi ngôn ngữ — caption là nội dung của tôi, không bị dịch.
- KT-10. Là người tạo, tôi KHÔNG THỂ làm ảnh xuất ra thay đổi chỉ vì đổi ngôn ngữ giao diện — nhãn mặc định "SCAN ME" giữ nguyên ở cả hai ngôn ngữ.
- KT-11. Là người tạo, tôi KHÔNG THỂ khiến ảnh logo bị tải lên server — ảnh chỉ được đọc trong trình duyệt (cùng tinh thần KT-06).
- KT-12. Là người tạo, tôi KHÔNG THỂ cho logo to quá 30% bề rộng vùng mã — to hơn dễ không quét được.
- KT-13. Là người tạo, tôi KHÔNG THỂ để logo hay nền logo che 3 mắt QR hoặc quiet zone — logo luôn ở chính giữa, không kéo đi được, và tự thu nhỏ nếu QR quá nhỏ.
- KT-14. Là người tạo, tôi KHÔNG THỂ giữ logo sau khi tải lại trang — logo, như mọi phần thiết kế khác, không được lưu.

### Khi lỗi
- LO-01. Là người tạo, khi ô URL trống, thì hệ thống hiển thị khung xem trước rỗng với gợi ý "Dán link vào để bắt đầu", nút tải bị vô hiệu.
- LO-02. Là người tạo, khi tôi nhập chuỗi không phải URL (có khoảng trắng, không có tên miền như `abc`, `http://`), thì hệ thống báo lỗi ngay dưới ô nhập "Đây chưa phải link hợp lệ" và giữ nguyên QR trống (không hiện QR cũ).
- LO-03. Là người tạo, khi tôi nhập URL có scheme bị chặn (KT-01), thì hệ thống báo "Chỉ hỗ trợ link http/https".
- LO-04. Là người tạo, khi URL dài hơn 1.000 ký tự, thì hệ thống từ chối và báo "Link quá dài, QR sẽ quá dày để quét — hãy rút gọn link trước" kèm nút sang tab Shorten URL (UC-34); từ 300–1.000 ký tự thì vẫn tạo nhưng cảnh báo vàng "QR dày, nên in ≥ 4 cm".
- LO-05. Là người tạo, khi tôi chọn màu hoạ tiết và màu nền có độ tương phản thấp (tỉ lệ < 4:1, tính cả gradient và màu mắt), thì hệ thống hiện cảnh báo "Màu quá giống nhau, có thể không quét được" — vẫn cho tải nhưng cảnh báo hiện rõ.
- LO-06. Là người tạo, khi hoạ tiết sáng hơn nền (QR đảo màu), thì hệ thống cảnh báo "Nhiều máy quét không đọc được QR đảo màu".
- LO-07. Là người tạo, khi tôi chọn nền trong suốt, thì xem trước hiện nền caro và có ghi chú "Nhớ đặt QR lên nền tương phản với màu hoạ tiết".
- LO-08. Là người tạo, khi tôi gõ caption vượt 60 ký tự, thì ô nhập dừng nhận ký tự và bộ đếm `60/60` chuyển đỏ; khi dán chuỗi có xuống dòng thì xuống dòng bị đổi thành dấu cách.
- LO-09. Là người tạo, khi chọn khung "Nhãn đáy" hoặc "Bong bóng" mà caption trống, thì hệ thống dùng chữ mặc định "SCAN ME" thay vì để dải trống.
- LO-10. Là người tạo, khi trình duyệt không cho ghi clipboard (Firefox cũ, chưa cấp quyền), thì hệ thống báo "Trình duyệt không cho sao chép ảnh — hãy dùng nút Tải PNG".
- LO-11. Là người tạo, khi xuất PNG 4096 px thất bại (thiếu bộ nhớ), thì hệ thống báo lỗi và gợi ý chọn kích thước nhỏ hơn, không tải về file hỏng.
- LO-14. Là người tạo, khi trình duyệt chặn bộ nhớ cục bộ (ẩn danh, chặn cookie), thì hệ thống dùng tiếng Anh và không báo lỗi; nút đổi ngôn ngữ vẫn chạy trong phiên đó.
- LO-15. Là người tạo, khi tôi chọn file không phải PNG/JPG/SVG/WebP, thì hệ thống báo "Chỉ nhận ảnh PNG, JPG, SVG hoặc WebP" và giữ nguyên logo cũ (nếu có).
- LO-16. Là người tạo, khi tôi chọn ảnh lớn hơn 2 MB, thì hệ thống từ chối và gợi ý dùng ảnh nhỏ hơn.
- LO-17. Là người tạo, khi file ảnh hỏng hoặc trình duyệt không đọc được, thì hệ thống báo "Không đọc được ảnh này" và giữ nguyên logo cũ (nếu có).
- LO-18. Là người tạo, khi QR có logo, thì hệ thống ghi chú "Đã nâng mức sửa lỗi lên H"; khi logo lớn hơn 25%, thì cảnh báo "Logo lớn — nên quét thử trước khi in".

---

## Người quét

### Có thể
- UC-18. Là người quét, tôi có thể quét QR (PNG, SVG đã in, hoặc trên màn hình) bằng camera điện thoại thường (iOS Camera, Zalo, Google Lens) và được mở đúng URL người tạo đã nhập — với mọi tổ hợp hoạ tiết / màu / khung / caption hợp lệ.
- UC-19. Là người quét, tôi có thể đọc caption để biết trước QR dẫn tới đâu.

### Không thể
- KT-07. Là người quét, tôi KHÔNG THỂ bị dẫn qua link trung gian do app tự chèn — QR mã hoá đúng link người tạo nhập. Người tạo được tự dán link rút gọn vào nếu muốn; link rút gọn của app chuyển thẳng một bước, không tracking (UC-35, KT-24). *(sửa ở v1.4)*
- KT-08. Là người quét, tôi KHÔNG THỂ gặp QR bị khung/caption che mất phần mã — khung và caption luôn nằm ngoài vùng QR + quiet zone.

### Khi lỗi
- LO-12. Là người quét, khi QR được thiết kế với màu tương phản thấp hoặc đảo màu, thì người tạo đã được cảnh báo từ lúc thiết kế (LO-05, LO-06) — hệ thống không được im lặng xuất QR khó quét.
- LO-13. Là người quét, khi QR bị trầy/bẩn một phần nhỏ, thì vẫn quét được nhờ mức sửa lỗi Q (~25%) khi không có logo, và H (~30%) khi có logo (phần dưới logo coi như bị che).

---

## Người rút gọn *(v1.4)*

### Có thể
- UC-28. Là người rút gọn, tôi có thể chuyển giữa tab QR Studio và tab Shorten URL ở đầu trang (địa chỉ `#short` mở thẳng tab rút gọn). Link, thiết kế và caption đang làm ở tab QR không mất khi chuyển qua lại.
- UC-29. Là người rút gọn, tôi có thể dán link đích, để trống tên và bấm Rút gọn để nhận `edtechcorner.com/short/<7 ký tự ngẫu nhiên>`.
- UC-30. Là người rút gọn, tôi có thể tự đặt tên (vd `hoi-thao-2026`) và thấy ngay khi đang gõ là tên đó dùng được, sai quy tắc, bị chặn hay đã có người dùng.
- UC-31. Là người rút gọn, tôi có thể sao chép link rút gọn bằng một nút.
- UC-32. Là người rút gọn, tôi có thể bấm "Tạo QR cho link này" để sang tab QR Studio với link rút gọn đã điền sẵn.
- UC-33. Là người rút gọn, tôi có thể báo cáo một link `edtechcorner.com/short/…` vi phạm, kèm lý do (lừa đảo, cờ bạc, đồi truỵ, chính trị, khác) và mô tả ngắn. Form báo cáo mở trong cửa sổ nổi ngay trên trang (đóng bằng nút ×, Huỷ, phím Esc hoặc bấm ra ngoài; chữ đã nhập vẫn giữ khi mở lại).
- UC-34. Là người tạo QR, khi link dài quá 1.000 ký tự (LO-04), tôi thấy nút "Rút gọn link này" dẫn sang tab Shorten URL với link đã điền sẵn.

### Không thể
- KT-15. Là người rút gọn, tôi KHÔNG THỂ dùng tên ngoài quy tắc: 4–40 ký tự, chỉ `a-z 0-9 -`, không bắt đầu/kết thúc bằng `-`, không có `--`. Chữ hoa tự đổi thành thường, có dấu tự bỏ dấu, dấu cách thành `-` (`Hội thảo` → `hoi-thao`) — để đọc qua điện thoại không nhầm, và tên ngắn không bị chiếm hết.
- KT-16. Là người rút gọn, tôi KHÔNG THỂ dùng tên chứa từ tục tĩu, nội dung vi phạm pháp luật Việt Nam, cụm từ chính trị nhạy cảm, hoặc giả danh ngân hàng, ví điện tử, cơ quan nhà nước — tên nằm trên tên miền edtechcorner.com, chủ app chịu trách nhiệm. Danh sách từ chỉ nằm trên server, không gửi xuống trình duyệt.
- KT-26. Là người rút gọn, tôi KHÔNG THỂ dùng tên chứa tên của các cá nhân được bảo vệ ("Như Anh", "Hồng Mai", "Minh Tuệ", "Mochi"), dù viết liền, có danh xưng (thầy, cô, sư, Thích, Mr…) hay thay chữ bằng số — để không ai mạo danh hoặc xúc phạm họ. Cái giá chấp nhận: vài cụm thường như "giong-nhu-anh", "banh-mochi" cũng bị chặn. Cụm tuyên truyền hợp pháp ("phong-chong-ma-tuy", "canh-bao-lua-dao") KHÔNG bị chặn vì từ bên trong (v1.5).
- KT-17. Là người rút gọn, tôi KHÔNG THỂ dùng tên dành riêng của hệ thống và của edtechcorner (`admin`, `api`, `login`, `report`, `apps`, tên các app edtechcorner…) — để không bị giả làm trang chính thức.
- KT-18. Là người rút gọn, tôi KHÔNG THỂ ghi đè hay chiếm lại một tên đã có, kể cả tên đã bị khoá — QR đã in với tên đó không được đổi sang trỏ chỗ khác.
- KT-19. Là người rút gọn, tôi KHÔNG THỂ rút gọn link đích: không phải `http`/`https`; dài quá 2.000 ký tự; có user/mật khẩu trong link; trỏ vào địa chỉ IP, `localhost` hay mạng nội bộ; trỏ về chính `edtechcorner.com/short` hay sang dịch vụ rút gọn khác; bị Google Safe Browsing gắn cờ; bị bộ lọc DNS gia đình của Cloudflare chặn (đồi truỵ, mã độc); có tên miền chứa từ khoá cờ bạc/đồi truỵ hoặc nằm trong danh sách tên miền bị chặn.
- KT-20. Là người rút gọn, tôi KHÔNG THỂ tạo quá 10 link mỗi giờ và 30 link mỗi ngày từ một địa chỉ IP; toàn hệ thống dừng nhận link mới khi đạt 1.000 link/ngày.
- KT-21. Là người rút gọn, tôi KHÔNG THỂ tạo link hay gửi báo cáo mà không qua Cloudflare Turnstile — server tự kiểm tra lại mã, không tin trình duyệt.
- KT-22. Là người rút gọn, tôi KHÔNG THỂ sửa đích hay xoá link sau khi tạo — không có tài khoản để biết ai là chủ link.
- KT-23. Là người tạo, tôi KHÔNG THỂ khiến tab QR Studio gửi bất kỳ dữ liệu nào lên server, kể cả sau khi đã dùng tab Shorten URL; script Turnstile chỉ được tải khi mở tab Shorten URL.

### Khi lỗi
- LO-19. Là người rút gọn, khi tên đã có người dùng, thì hệ thống báo "Tên này đã được dùng" và gợi ý 2–3 tên gần giống còn trống.
- LO-20. Là người rút gọn, khi tên sai quy tắc (KT-15) hoặc trùng tên dành riêng (KT-17), thì hệ thống báo ngay dưới ô khi đang gõ và khoá nút Rút gọn.
- LO-21. Là người rút gọn, khi tên bị bộ lọc chặn (KT-16), thì hệ thống chỉ báo chung "Tên này không dùng được, hãy chọn tên khác" — không nói trúng từ nào.
- LO-22. Là người rút gọn, khi link đích bị chặn (KT-19), thì hệ thống báo lý do theo nhóm (không an toàn, dịch vụ rút gọn khác, địa chỉ nội bộ…), không nêu tên danh sách hay từ khoá.
- LO-23. Là người rút gọn, khi vượt giới hạn (KT-20), thì hệ thống báo "Bạn tạo nhiều link quá, thử lại sau <n> phút"; khi toàn hệ thống đã đầy: "Dịch vụ tạm dừng nhận link mới, thử lại ngày mai".
- LO-24. Là người rút gọn, khi Turnstile không qua hoặc chưa tải được (chặn quảng cáo, mạng chậm), thì hệ thống báo và khoá nút Rút gọn, không gửi yêu cầu lên server.
- LO-25. Là người rút gọn, khi mất mạng, server lỗi, hoặc Safe Browsing không trả lời, thì hệ thống báo lỗi và không tạo link — không tạo link khi chưa kiểm xong đích.
- LO-26. Là người rút gọn, khi hai người cùng đặt một tên đúng một lúc, thì người ghi trước được tên, người sau nhận LO-19 — không có chuyện một tên trỏ hai nơi.
- LO-27. Là người rút gọn, khi trình duyệt không cho sao chép, thì hệ thống bôi đen sẵn link và báo "Hãy sao chép tay".

---

## Người mở link *(v1.4)*

- UC-35. Là người mở link, tôi được chuyển thẳng tới đích một bước (302), không qua trang chờ hay quảng cáo.
- KT-24. Là người mở link, tôi KHÔNG THỂ bị ghi lại IP, thiết bị hay số lượt mở — dịch vụ chỉ tra tên rồi chuyển hướng.
- LO-28. Là người mở link, khi tên không tồn tại, thì tôi thấy trang 404 đơn giản mang tên edtechcorner, có link về trang chủ.
- LO-29. Là người mở link, khi link đã bị khoá, thì tôi thấy trang 410 "Link này đã bị gỡ do vi phạm điều khoản hoặc bị đánh giá không an toàn", có link tới điều khoản và địa chỉ liên hệ nếu cho là nhầm, không hiện link đích.

---

## Quản trị *(v1.4)*

- UC-36. Là quản trị, tôi có thể nhập khoá quản trị để vào trang quản trị (`admin.html`, không có link dẫn tới).
- UC-37. Là quản trị, tôi có thể tìm link theo tên hoặc theo tên miền đích, và xem 100 link mới nhất kèm đích, ngày tạo, trạng thái.
- UC-38. Là quản trị, tôi có thể khoá hoặc mở lại một link; khoá có tác dụng trong tối đa 5 phút (bộ nhớ đệm).
- UC-39. Là quản trị, tôi có thể xem danh sách báo cáo chưa xử lý và đánh dấu đã xử lý.
- UC-40. Là quản trị, tôi có thể khoá mọi link trỏ tới một tên miền bằng một thao tác, và chặn tên miền đó cho link mới.
- KT-25. KHÔNG AI không có khoá quản trị gọi được API quản trị; sai khoá 5 lần trong 10 phút thì khoá IP đó 10 phút.

## Hệ thống (cron) *(v1.4)*

- UC-41. Mỗi ngày hệ thống hỏi lại Safe Browsing cho các link đang hoạt động; link bị gắn cờ thì tự khoá và ghi vào danh sách báo cáo để quản trị xem.
- UC-42. Là người rút gọn, tôi đọc được điều khoản sử dụng và quy định quyền riêng tư (trang `terms.html`, song ngữ): dịch vụ miễn phí không bảo đảm, người tạo chịu trách nhiệm trang đích, các nội dung bị cấm, quyền gỡ link không báo trước (kể cả theo yêu cầu cơ quan nhà nước), dữ liệu lưu và thời hạn, đầu mối liên hệ. Ngay dưới nút Rút gọn có dòng "Bấm Rút gọn là bạn đồng ý…"; form báo cáo ghi rõ xem xét trong 24 giờ (v1.5). Bấm link "Điều khoản & quyền riêng tư" trong app thì nội dung hiện trong cửa sổ nổi theo ngôn ngữ đang chọn (lấy từ chính `terms.html`, nên chỉ có một bản nội dung); Ctrl/Cmd-click hoặc "Mở trong tab mới" vẫn mở trang riêng.

---

## Hệ thống KHÔNG làm

- Không kéo/thả hay đặt logo lệch tâm, không cắt/chỉnh sửa ảnh logo trong app.
- Không có QR động, không thống kê lượt quét hay lượt mở link rút gọn, không ghi IP/thiết bị của người mở link.
- Không có tài khoản, lưu lịch sử, thư viện thiết kế đã lưu.
- Không hỗ trợ loại nội dung khác URL (WiFi, vCard, văn bản, email, SMS…).
- Không tạo QR hàng loạt từ danh sách/Excel.
- Không xuất PDF / JPG / file in ấn có bleed — chỉ PNG và SVG.
- Không có bộ mẫu thiết kế (template) dựng sẵn ngoài cấu hình mặc định.
- Không có ngôn ngữ giao diện nào ngoài English và Tiếng Việt; không tự đoán ngôn ngữ theo trình duyệt (mặc định luôn là English).
- Tab QR Studio không có backend, chạy hoàn toàn trong trình duyệt. Backend chỉ phục vụ tab Shorten URL.
- Không có tài khoản cho người rút gọn; không sửa đích, không xoá link sau khi tạo.
- Không có link hết hạn, hẹn giờ, đặt mật khẩu; không có trang chờ hay quảng cáo trước khi chuyển hướng.
- Không có tên miền rút gọn nào khác ngoài `edtechcorner.com/short/`.
- Không rút gọn hàng loạt, không có API công khai cho bên ngoài gọi.

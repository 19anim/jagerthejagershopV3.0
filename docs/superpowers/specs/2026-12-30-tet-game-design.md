# Hươu chạy hội: mini game Tết và mã giảm giá

Chủ shop giao tự duyệt ngày 30/12/2026. Bản đầu chỉ có Tết. Bản hai (cùng ngày) thêm luật mới, bốn mùa và trang quản lý.

## Trò chơi
- Chọn hươu hoặc dê, chạy tự động, chạm hoặc Space để nhảy, chạm lần nữa trên không để nhảy đôi. 3 mạng, tối đa 5 phút.
- Quà nhỏ +10, quà lớn +30. Vật cản: thấp, cao, dài, cặp đôi (cần nhảy đôi) và loại treo (chạy bên dưới).
- Vào hội: nhặt đủ 24 quà nhỏ (quà lớn tính 3) thì 6,5 giây không gì cản được, húc văng vật cản (+15), quà nhân đôi.
- Nam châm hút quà 8 giây, vật phẩm thêm mạng, nhảy sát nút +5.
- Ba nhiệm vụ mỗi ngày, mỗi cái một sao, đủ 6 sao mở Hươu vàng. Chỉ lưu trong trình duyệt, không đổi ra tiền.
- Bốn mùa (Tết, Noel, Trung Thu, Halloween) chung một luật, khác hình, nhạc và tên (`src/utils/game/skins.js`).
- Phông nền không vẽ món nào giống vật cản, kẻo người chơi nhảy nhầm.
- Luật chơi là một file thuần số nguyên, chạy giống hệt nhau ở web và server. Web chỉ gửi các thời điểm nhảy, server chạy lại ván để ra điểm.
- Lần chạy được ký bằng JWT: không ghi gì vào database cho tới khi khách nhận mã.

## Quản lý
- `/admin/game` gom trang trí của shop, bật tắt game, mùa của game và mã giảm giá. Trang trí, bật tắt và mùa lưu ngay khi bấm.
- Mùa của game mặc định là Tết. Chọn "Theo trang trí của shop" thì đổi cùng shop, shop không trang trí thì giữ Tết.
- `?theme=halloween` trên địa chỉ để xem thử một mùa.
- Web không cho đăng ký làm quản lý. Chủ shop chạy `npm run create-admin` ở repo BE và tự gõ mật khẩu.

## Mã giảm giá
- Mốc mặc định: 500 giảm 20k ship, 1000 giảm 50k ship, 2000 giảm 10% hóa đơn (tối đa 100k). Admin sửa được.
- Tính điểm một ván, khách chọn một quà trong các mốc đã đạt. Phải đăng nhập để nhận.
- 1 mã mỗi tài khoản mỗi tuần (từ thứ Hai, giờ VN), tổng số mã mỗi tuần có giới hạn, hạn 7 ngày, dùng một lần, mỗi số điện thoại 1 đơn có mã trong 7 ngày.
- Mỗi mốc chọn được danh mục áp dụng và đơn tối thiểu.
- Phát mã mặc định TẮT: luật cấm khuyến mại rượu từ 15 độ, chủ shop tự bật sau khi hỏi rõ.

## Đặt hàng
- Server tự tính tiền hàng từ giá trong database, không tin tổng tiền trình duyệt gửi.
- Phí ship được ký khi báo giá và gắn với địa chỉ. Thiếu báo giá thì server hỏi lại Ahamove.
- Tổng khác số khách đang thấy thì báo lại, không tạo đơn.

## Lối vào
Dải lớn ngay dưới hero trang chủ, mục trong menu, dòng trong giỏ hàng, nút trong cửa hàng 3D.

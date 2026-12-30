# Hươu chạy hội: mini game Tết và mã giảm giá

Chủ shop giao tự duyệt ngày 30/12/2026, làm bản Tết trước, các mùa khác để sau.

## Trò chơi
- Chọn hươu hoặc dê, chạy tự động, chạm hoặc Space để nhảy, chạm lần nữa trên không để nhảy đôi. 3 mạng, tối đa 5 phút.
- Nhặt lì xì (+10) và hoa mai (+30). Tránh pháo, chum, chậu quất.
- Luật chơi là một file thuần số nguyên, chạy giống hệt nhau ở web và server. Web chỉ gửi các thời điểm nhảy, server chạy lại ván để ra điểm.
- Lần chạy được ký bằng JWT: không ghi gì vào database cho tới khi khách nhận mã.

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

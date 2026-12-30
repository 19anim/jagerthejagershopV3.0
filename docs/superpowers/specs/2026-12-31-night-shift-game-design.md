# Ca đêm ở tiệm: mini game thứ hai

Chủ shop chốt ngày 31/12/2026 và giao tự duyệt, tự đưa lên web. Các game hiện có giữ nguyên; game này là một lựa chọn thêm trong "Game đang chạy" ở `/admin/game` (giá trị `night`). Kiểu chơi "soi khách thật hay quái" đang lên mạnh tháng 12/2026; tên, hình, quái, âm thanh và luật tính điểm đều làm riêng cho shop.

## Trò chơi
- Người chơi trực quầy từ 0 giờ tới 6 giờ sáng, 22 lượt khách, khoảng 100 giây. Khách đi từ hẻm mưa vào cửa đang mở. Chạm hoặc Space để sập cửa cuốn.
- Khách thật: để vào. Đuổi nhầm 3 khách là hết ca.
- Thứ đội sừng: để vào là hết ca. Dấu hiệu: mắt trống, tay dài, cười rộng, đi không bước, bóng dưới nước khác người, đổi hình khi đèn chớp, đi sau lưng khách thật.
- Khách chưa đủ 18 tuổi: không được bán, để vào là hết ca.
- Điểm: khách thật 60, đuổi đúng 40, liên tiếp đúng +5 mỗi bậc (tối đa +40), sập cửa sát nút +25, hết ca +300. Mốc quà dùng chung với Hươu chạy hội.
- Cửa sập mất 0,4 giây, nên phải bấm sớm hơn một chút.
- Sổ ca đêm: gặp dấu hiệu nào thì mở trang đó. Lưu trong trình duyệt.
- Nút "Bớt hù": không có cảnh lao vào mặt và tiếng lớn. Tự bật khi máy đặt giảm chuyển động.
- Luật là một file số nguyên, web và server chạy giống nhau; server chạy lại ca từ các lần bấm.

## Mua hàng
- Khách thật hỏi món có thật trong shop (ảnh thật, trong bong bóng thoại). Hết ca hiện tối đa 3 món đã hỏi, kèm giá sau mã khi khách vừa nhận mã giảm hóa đơn.
- Mỗi đơn đã hoàn tất trong tuần đổi thêm được 1 mã, mỗi đơn một lần. Admin tắt được. Mã này không bị chặn bởi luật "mỗi số điện thoại 1 đơn có mã trong 7 ngày".

## Bảng xếp hạng
- Theo tuần, 10 người đầu, tên che bớt. Phải đăng nhập mới ghi điểm. Không có thưởng theo hạng.

## Hình
- three.js thời gian thực. Nhân vật dựng bằng Blender, tách khúc để cử động bằng code. Không có chai trong cảnh.
- Máy không có WebGL thì báo và mời về cửa hàng.

## Phát mã
Vẫn TẮT mặc định. Luật cấm khuyến mại rượu từ 15 độ; chủ shop tự bật sau khi hỏi rõ.

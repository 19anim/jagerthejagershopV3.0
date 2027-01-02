# Thách bạn bè trong game lân

Chủ shop cho tự chọn và tự đưa lên web (02/01/2027). Nối tiếp `2026-12-31-lion-game-design.md`. Luật và điểm của game không đổi.

## Người chơi thấy gì
1. Leo xong, bấm "Thách bạn bè": điền biệt danh (không bắt buộc), gửi link qua bảng chia sẻ của điện thoại, hoặc chép link trên máy tính.
2. Bạn mở `/vi/game?thach=<key>`: thấy ai thách, bao nhiêu điểm, một nút để leo.
3. Leo cùng hàng cột với bóng lân của người thách. Bóng trong mờ, bay trên đệm sáng bên cạnh hàng cột, có bảng tên. Thanh đường đi có dấu của bóng và một dòng cho biết ai đang dẫn.
4. Vượt lên trước bóng và vượt điểm của bạn mình đều có pháo hoa và lời báo.
5. Màn kết quả so hai lượt leo. "Thách lại" gửi link theo chiều ngược lại. Có ảnh kết quả để lưu hoặc gửi.

Màn bắt đầu cũng có chỗ thách: chưa leo thì có một câu chỉ cách, leo rồi thì có nút "Thách bạn bè" gửi lượt hay nhất hôm nay (lưu trong trình duyệt, qua ngày là bỏ).

Thắng thua tính theo điểm. Ai đang dẫn trên đường tính theo số cột.

## Bóng lân
- Là một ván thứ hai của cùng bộ luật, chạy lại các lần chạm của người thách, từng nhịp một cùng lúc với người chơi. Tạm dừng thì cả hai cùng dừng.
- Không đứng trên cột của người chơi: đi làn riêng bên cạnh, ở phía xa camera. Camera đổi bên thì bóng mờ đi rồi hiện ở bên kia. Khi cú nhảy kế có vật cản, bóng mờ hẳn.
- Dùng model nhỏ, một màu phát sáng, không đổ bóng, không hạt.

## Máy chủ
- `POST /api/game/challenges` `{ seed, presses, name, skin, from?, run? }` trả `{ key, expiresAt }`.
- `GET /api/game/challenges/:key` trả lượt leo và vài số để hiện. Hết hạn hoặc không có: 404.
- Máy chủ chạy lại lượt leo rồi mới lưu, điểm gửi lên không được dùng.
- `seed` phải là đường của hôm nay hoặc hôm qua, hoặc đường của lời thách `from`.
- Key ngẫu nhiên 96 bit, hết hạn sau 14 ngày (MongoDB tự xóa). Tối đa 600 lần chạm, 20 lời thách mỗi giờ từ một địa chỉ, 20.000 lời thách đang lưu.
- Biệt danh: tối đa 16 ký tự, chỉ chữ, số, khoảng trắng và `' - _`; từ 6 chữ số trở lên thì từ chối vì giống số điện thoại.
- Lưu số phiên bản luật. Trang web cũng chạy lại lượt leo khi mở link; điểm không khớp thì báo luật đã đổi và mời leo đường hôm nay, không có bóng.

## Không thành chỗ cày mã
- Chỉ lượt leo có phiếu do máy chủ ký mới được đổi mã hoặc lên bảng tuần, và phiếu chỉ có đường của hôm nay. Lời thách trên đường cũ là chơi cho vui, màn mời ghi rõ.
- Để vẽ bóng, trang phải nhận đủ các lần chạm của người thách. Nếu là đường hôm nay thì có thể đem nộp lại thành của mình. Vì vậy máy chủ lưu dấu của từng đoạn 10 cú nhảy liền nhau (đứng bao lâu, giữ bao lâu, vươn lúc nào, tính bằng nhịp) và từ chối lượt leo có một đoạn trùng với lời thách của người khác: chép từ 20 cú nhảy trở lên là luôn lộ. Hai người chơi thật không trùng được 10 cú liền đúng từng 1/60 giây.
- Người thách nộp lại chính lượt của mình thì vẫn được, nhờ mã phiếu lưu cùng lời thách. Cùng một lượt leo được nhiều người gửi thì tính là của người gửi đầu tiên.
- Cách này chặn chép lại, không chặn máy tự chơi; game trước giờ cũng vậy, nên giới hạn mã mỗi tuần và mỗi tài khoản vẫn là chốt chính.

## Ảnh kết quả
Vẽ bằng canvas trên máy người chơi (1080 x 1350, khoảng 210 KB): lân đang phóng trước mặt trời đỏ, mai vàng, điểm số, biệt danh, tới đâu, hơn kém bạn mình bao nhiêu. Chỉ tải phần vẽ và hình lân (92 KB) khi đã tạo lời thách.

## Đã thử (02/01/2027, máy ở nhà)
- Một vòng thách đủ hai chiều: máy tính 1.422 điểm, bóng trên điện thoại dừng đúng 1.422; điện thoại 4.641 điểm, bóng trên máy tính dừng đúng 4.641.
- Tốc độ vẽ tối đa khi không có bóng và có bóng: bản đủ 1280 x 800 là 182 và 134 hình mỗi giây, bản nhẹ 375 x 812 là 230 và 213. Đo trên máy tính, chưa đo trên điện thoại thật.

## Nhiệm vụ trong ngày
Không làm: trên điện thoại, màn bắt đầu đã dài hơn một màn hình.

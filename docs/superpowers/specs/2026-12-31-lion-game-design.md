# Lân lên Mai Hoa Thung: mini game Tết

Chủ shop chốt ngày 31/12/2026, cho thêm ý tưởng và tự đưa lên web. Hai game cũ giữ nguyên; game này là lựa chọn `lion` trong "Game đang chạy" ở `/admin/game`, và là mặc định khi shop chưa lưu cài đặt nào.

## Lối chơi
- Góc nhìn thứ ba, camera sau lưng, hơi cao và chéo. Một ngón tay hoặc phím Space.
- Giữ để lấy lực: vòng sáng chạy ra xa dần, hết tầm thì chạy ngược lại. Thả để nhảy tới đúng chỗ vòng sáng. Chạm quá ngắn thì lân đứng yên, không nhảy.
- Chạm lần nữa trên không để lân vươn mình: bay xa thêm 60 cm. Dùng để cắn bao lì xì giữa đường, hoặc cứu cú nhảy non. Muốn cắn lì xì thì phải nhắm non hơn, vòng vàng chỉ chỗ đáp khi vươn.
- Đáp giữa tâm: điểm tăng theo chuỗi. Đáp sát mép: lân bám mép, chạm nhanh 3 lần để leo lên. Trượt hẳn: mất một trong ba mạng.
- Ngã rẽ: chạm nửa trái hoặc nửa phải màn hình (phím mũi tên) để chọn cột. Cột khó nhỏ hơn và có lì xì vàng.
- Vào hội: đủ thanh trống thì 6 cú nhảy kế tiếp nhân đôi điểm và cú nào đáp được cũng tính là giữa tâm.

- Vật cản: từ chặng 2, mỗi chặng có 3 cú nhảy bị vật cản bay ngang (đèn lồng đu, cá lóc phóng, pháo thăng thiên). Đường đỏ thì giữ, hết đỏ thì thả. Đụng thì mất chuỗi và phải bám mép leo lên, không mất mạng. Trong ba lượt vòng ngắm thì chắc chắn có lượt trống. Cột trước đó không lún, cột sau đó không trôi.
- Ông Địa: mỗi chặng đứng cạnh một cột nhỏ. Đáp giữa tâm thì ông đi theo và quạt lân lên trong một lần ngã. Chỉ giữ được một lần.
- Hái lộc: lên tới đỉnh, sau 3 tiếng trống nhỏ thì chạm đúng 3 tiếng trống lớn. Lệch tối đa 5/60 giây được 50 điểm, 12/60 giây được 30 điểm, đủ 3 lần thêm 50 điểm.

## Bốn chặng, 48 cú nhảy, khoảng 75 giây
Khung cảnh Tết miền Tây, trời đổi từ sáng tới giao thừa. Mai vàng có ở mọi chặng.

| Chặng | Bắt đầu từ cú nhảy | Cảnh | Luật mới |
|---|---|---|---|
| Sân đình | 0 | Buổi sáng, đình Nam Bộ, mai, cờ hội, cây nêu, hàng dừa | Cột đứng yên |
| Chợ hoa xuân | 10 | Chiều muộn lên đèn, phố nhà mái ngói, chậu mai và bông giấy | Cột lún, đứng lâu là rơi |
| Chợ nổi | 22 | Chạng vạng trên sông, ghe hoa, ghe dưa hấu, nhà sàn, cầu khỉ, bông súng, đom đóm | Cột trôi ra vào |
| Giao thừa | 34 | Đêm ba mươi không trăng, bến sông, cầu dây văng, pháo hoa liên tục | Pháo đuổi sau lưng, cột nào cũng lún nhanh |

Lên cột cuối lân đứng thẳng hái lộc, rồi quay lại chào, nhả câu đối, pháo hoa nổ, người chơi nhận một lời chúc. Khán giả đều là người lớn.

## Chơi lại
- Đường cột đổi theo ngày (giờ Việt Nam), ai chơi trong ngày cũng gặp cùng một đường. Cờ nhỏ đánh dấu cột xa nhất hôm nay của người chơi.
- Mở thêm màu lân: vàng khi tới Giao thừa, xanh khi gom đủ 40 lì xì. Chỉ lưu trong trình duyệt.

## Hình ảnh
- Model làm bằng Blender, ánh sáng nướng sẵn vào ảnh cho nhà, đình và ghe. Con lân, cột và hoa nhận ánh sáng thật của từng chặng.
- Máy yếu dùng bản nhẹ: ảnh `-small`, `lion-small.glb`, ít hạt và ít sao hơn. Máy chạy chậm trong menu thì tự chuyển sang bản nhẹ.
- "Giảm hiệu ứng" giữ camera đứng yên và bớt chớp sáng; ai đặt máy ở chế độ giảm chuyển động thì bật sẵn.

## Máy chủ
- Luật là một file số nguyên (`src/utils/lion/engine.js`) chạy giống nhau ở web và máy chủ; máy chủ chạy lại ván từ các lần chạm. Sửa luật xong thì chạy `node scripts/sync-game-engine.mjs`.
- Mốc quà, cách phát mã và luật mỗi tuần dùng chung với hai game cũ. Phát mã vẫn tắt mặc định.
- Bảng xếp hạng tuần tách riêng cho từng game (`GET /api/game/board?game=lion`).

## Đo điểm (bot chơi 3 mức, sau khi có vật cản, Ông Địa và hái lộc)
| Người chơi | 10% thấp | Giữa | 10% cao |
|---|---|---|---|
| Mới | 1.011 | 1.340 | 1.782 |
| Quen | 2.090 | 2.532 | 2.910 |
| Giỏi | 3.520 | 3.872 | 4.167 |

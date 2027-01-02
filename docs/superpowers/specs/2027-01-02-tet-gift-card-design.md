# Thiệp Tết đi kèm đơn quà

Chủ shop cho tự thiết kế và tự đưa lên web ngày 02/01/2027. Người mua tích "Mua làm quà" ở trang đặt hàng, viết thiệp, đặt xong thì nhận link và mã QR để gửi qua Zalo hoặc Messenger. Người nhận chạm vào bao lì xì để mở thiệp.

Thiệp là bản điện tử, miễn phí. Web không hứa in thiệp hay gói quà, và chưa có phí gói quà.

## Người nhận thấy gì
1. Bao lì xì khép, treo giữa một cảnh Tết miền Tây, có ghi "Gửi" và tên người nhận.
2. Chạm một cái: bông mai trên nắp rơi ra, nắp mở, thiệp trượt lên và lớn ra, bao lì xì lùi xuống.
3. Tên và lời chúc hiện dần từng chữ như đang viết bằng bút lông, mai rơi, tiếng đàn nhẹ.
4. Cuối cùng là nút xem lại và một dòng nhỏ dẫn về shop, kèm câu 18+ và uống có trách nhiệm.

Từ 18 giờ đến 6 giờ sáng (giờ trên máy người xem) là cảnh đêm có pháo hoa, còn lại là cảnh ngày. Người xem đổi ngày, đêm được.

## Ba mẫu
| Mã | Cảnh | Bao lì xì | Mặt thiệp |
|---|---|---|---|
| `mai` | Sân đình, hai gốc mai | Đỏ, cành mai vàng dập nổi | Giấy đỏ, hai nhánh mai |
| `song` | Chợ nổi, hoa sen đèn | Hồng bông giấy, ghe hoa dập nổi | Giấy xanh lá chuối, ghe chở mai |
| `lan` | Chợ hoa xuân | Vàng, đầu lân đỏ | Giấy vàng, đầu lân giữa hai nhánh mai |

Hoa mai vẽ cánh tròn, không khuyết đầu cánh như hoa anh đào. Chữ dùng font Charm, đủ dấu tiếng Việt.

## Cách làm
- Không dùng WebGL. Cảnh, phong bì và mặt thiệp được render sẵn từ model của game lân thành ảnh webp, mỗi lần mở chỉ tải một cảnh và một mẫu. Chuyển động là CSS; mai rơi và pháo hoa vẽ trên một canvas 2D nhỏ. Không có canvas thì thiệp vẫn đọc được.
- Nhạc tự tạo bằng Web Audio, chỉ bắt đầu sau cú chạm, tắt được, và nhớ lựa chọn tắt chung với các game.
- "Giảm chuyển động": không có mai rơi, pháo hoa hay hiệu ứng viết chữ. Chạm là thấy thiệp ngay.
- Trang thiệp: `/vi/thiep/:key` và `/en/thiep/:key`. Xem thử ở trang đặt hàng dùng đúng thành phần này.
- Phần "Mua làm quà" chỉ hiện trong mùa Tết: từ 60 ngày trước mùng Một tới 15 ngày sau.

## Riêng tư
- Khóa thiệp là 96 bit ngẫu nhiên, khác với khóa theo dõi đơn. Biết link thiệp không mở được đơn.
- API thiệp chỉ trả tên người nhận, tên người gửi, lời chúc, mẫu và năm.
- Trang thiệp đặt `noindex`; API trả `X-Robots-Tag: noindex`. Ảnh xem trước của link giống nhau cho mọi thiệp.
- Tên tối đa 40 ký tự, lời chúc tối đa 240 ký tự và 6 dòng, chỉ là chữ thường. Máy chủ bỏ ký tự ẩn và ký tự đảo chiều chữ.
- Trang thiệp không hỏi 18+, vì thiệp không có sản phẩm nào. Bấm về shop thì câu hỏi 18+ hiện như thường.

## Với shop
- Tin Telegram và trang đơn hàng của quản trị ghi đây là quà, thiệp gửi ai, ai tặng, lời chúc gì.
- Người tặng có thể để lại số của mình khi hàng giao thẳng cho người nhận. Khi đó tin Telegram ghi rõ gọi người tặng, để không lộ quà.
- Đơn không có thiệp chạy như cũ.

## Chưa làm
- Sửa thiệp sau khi đặt. Tin Telegram đã gửi thì không đổi theo, nên cần một cách báo lại cho shop.
- Gói quà có phí.

## Bổ sung: thiệp miễn phí cho mọi người

Chủ shop muốn người không đặt hàng cũng gửi được thiệp. Trang `/vi/thiep` (có trên Google) là nơi viết, lối vào ở trang chủ, trang sản phẩm và cuối mỗi tấm thiệp.

- Cùng ba mẫu, cùng kiểu link với thiệp của đơn quà. Viết xong, chọn "Chọn quà" thì tấm thiệp có sẵn ở trang đặt hàng.
- Thiệp nằm ở bảng `cards`, tự xóa hai tháng sau Tết. Thiệp của đơn hàng nằm trong đơn như trước.
- Vì ai cũng viết được dưới tên shop: không nhận link và số điện thoại, mỗi địa chỉ mạng 15 tấm một giờ, cả web 600 tấm một giờ.
- Người nhận báo xấu được. Lần đầu shop nhận tin Telegram, đủ 3 người thì web tự gỡ. Shop xem ở `/admin/cards`; trang này chỉ hiện thiệp bị báo, hoặc thiệp mà shop có link, không cho đọc thư của mọi người.
- Link thiệp đã viết được nhớ trên máy của người viết.

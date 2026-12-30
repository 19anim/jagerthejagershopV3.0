# Làm mới trang 2D và cửa hàng 3D

Trạng thái: chờ duyệt. Bản mẫu nằm trong `mockups/`, code chính của web chưa bị sửa.

## Mục tiêu

- Trang trí theo mùa xuất hiện ở cả trang 2D và 3D, admin chỉ chọn mùa một lần.
- Trang 3D bỏ con phố, người đi bộ và cách đi bằng phím. Thay bằng một phòng trưng bày vòng cung tông tối, có điểm nhấn theo mùa ở giữa, bấm là tới.
- Trang 2D mới hơn: thanh menu gọn, ảnh sản phẩm là ảnh chụp thật, dùng tốt trên điện thoại.
- Cả web dùng một tông tối, không có chế độ sáng.
- Tên trong giao diện và trên chai 3D là "Thuốc ho con hươu". Ảnh chụp thật giữ nguyên nhãn gốc trên chai.

Không nằm trong đợt này: đổi quy trình đặt hàng, đường dẫn trang. Trang quản trị và backend chỉ sửa hai chỗ: chọn sản phẩm cho từng mùa và cho phép sản phẩm không có dung tích.

## Ảnh sản phẩm trên trang 2D

- Mọi trang 2D dùng ảnh chụp thật trong trường `image` của sản phẩm. Không dùng chai dựng 3D ở trang chủ, danh sách, chi tiết hay giỏ hàng.
- Ngoại lệ duy nhất: ảnh dẫn vào cửa hàng 3D là ảnh chụp màn hình của chính cửa hàng đó.
- Ảnh thiếu hoặc lỗi thì hiện logo shop và dòng "Ảnh đang cập nhật", không để khung vỡ.
- Ảnh hiển thị khung 4:5, cắt đầy khung.
- Ảnh trong bản mẫu: 20ml, 700ml, 1000ml và hai chai nội địa Đức lấy từ web của shop. Cam, Winter, Coldbrew, Scharf, Manifest là ảnh báo chí của hãng, chỉ để xem thử. Trước khi lên web cần ảnh shop tự chụp hoặc được phép dùng.

## Chai dựng 3D

Chỉ dùng trong cửa hàng 3D.


- Dựng trong Blender (`mockups/blender/bottle.py`) theo dáng chai gốc. Mọi dòng dùng chung một dáng, chỉ khác màu kính, màu rượu, nắp và nhãn.
- Nhãn vẽ bằng `mockups/label.js`: khung viền có chữ, huy hiệu tròn viền vàng chứa logo của shop, băng ngang ghi "Thuốc ho con hươu" bằng chữ gothic. Không dùng tên Jagermeister, đầu hươu có thánh giá hay câu chữ trên nhãn gốc.
- Bảy kiểu: gốc, nội địa Đức, cam, Winter, Coldbrew, Scharf, Manifest. Manifest là kính trong, chữ khắc thẳng lên kính, không có giấy nhãn.
- Cửa hàng 3D dùng một model GLB chung khoảng 1 MB cho mọi chai, thay cho khoảng 1,4 MB mỗi chai như hiện nay.
- Rượu chưa có kiểu riêng (Spice, Winterkräuter, Coolpack, bản giới hạn) chỉ bán ở trang 2D cho tới khi có model.
- Bảng thông tin khi bấm vào chai có ảnh thật nhỏ của sản phẩm, vì nhãn trên chai khách nhận khác nhãn trên chai 3D.

## Giao diện chung

- Tông tối cố định, lấy từ xanh đậm sẵn có của shop: nền `#0c1511`, khối nội dung `#14211b`, viền `#2c4036`, chữ `#f3efe3`, chữ phụ `#b3c0b6`.
- Một màu nhấn cam `#ec6a1f`, chữ trên nút cam là `#170b03`.
- Chữ tiêu đề Bricolage Grotesque, chữ thường Be Vietnam Pro. Hai font đều đủ dấu tiếng Việt và được lưu trong dự án.
- Nút bo tròn hẳn, thẻ và ảnh bo 20px.
- Mùa chỉ đổi màu và hình trang trí ở hero, đầu trang sản phẩm và khu theo mùa trong 3D. Nút, chữ, bố cục giữ nguyên.

## Trang 2D

- Thanh menu cao 72px, trên điện thoại các mục chính nằm ở thanh dưới màn hình.
- Trang chủ gồm năm phần: hero theo mùa với chai 700ml thật, danh mục, bán chạy nhất, dòng đặc biệt, lối vào cửa hàng 3D.
- Tên, dung tích và giá nằm dưới ảnh, không đè lên chai.
- Trang sản phẩm: ô tìm kiếm, hàng nút chọn danh mục, lưới 4 cột (điện thoại 2 cột), nút thêm vào giỏ không còn bị tràn.
- Trang chi tiết, giỏ hàng, đăng nhập và tài khoản nhận cùng màu, chữ và nút. Luồng xử lý giữ nguyên.
- Giữ tiếng Việt và tiếng Anh, chế độ chọn 2D/3D, hỏi tuổi 18.

### Bộ lọc

Bản mẫu 2D chưa có phần này, trừ ô tìm kiếm, "Còn hàng" và sắp xếp.

- Tìm không cần dấu, và nhận cả tên cũ: gõ "jager" vẫn ra "Thuốc ho con hươu".
- Lọc dung tích bằng nút bấm: mini (dưới 100ml), 100-350ml, 700ml, 1 lít. Chỉ hiện ở các danh mục rượu.
- Mục "Tất cả" chia sẵn theo từng danh mục, không đổ một danh sách dài.
- Bỏ ô chọn "Bán chạy", giữ trong phần sắp xếp: sản phẩm được đánh dấu bán chạy đứng trước, sau đó theo số đã bán.
- Lựa chọn lọc nằm trên đường dẫn, nên quay lại hoặc gửi link vẫn giữ nguyên.
- Trường `vol` của sản phẩm ở backend đổi thành không bắt buộc, vì Zippo và nón không có dung tích.

### Danh mục

- Lấy toàn bộ từ API, không viết cứng trong code. Admin thêm danh mục nào thì trang chủ và trang sản phẩm tự có danh mục đó.
- Trang chủ hiện một hàng ô vuông ngay dưới hero, điện thoại xếp 3 cột. Mỗi ô có ảnh, tên và số sản phẩm. Nhiều hơn 9 danh mục thì xuống hàng.
- Danh mục chưa có ảnh hoặc ảnh lỗi thì hiện biểu tượng chọn theo `slug`, danh mục lạ dùng biểu tượng chung.
- Danh mục chưa có sản phẩm vẫn hiện, ghi "Sắp có hàng". Bấm vào có nút nhắn shop.
- Đường dẫn `/products`, `/products/all` và `/products/<danh mục>` giữ nguyên.
- Ở cửa hàng 3D, mọi danh mục không phải rượu gộp vào khu "Quà & phụ kiện", nên thêm danh mục không làm phòng dài ra.

| Danh mục | Trên web hiện nay | Hàng trong menu |
|---|---|---|
| Vị gốc (Original) | 6 sản phẩm | đủ |
| Đặc biệt (Special) | 2 sản phẩm | thêm Winter, Winter retro, Coldbrew, Manifest, Coolpack, Scharf, Spice, Winterkräuter |
| Bản giới hạn (Limited) | trống | Save the night, Halloween 2022 |
| Bộ quà (Pack) | trống | 24 chai mini, retro kèm sách, kèm vòi rót điện tử |
| Ly (Glass) | trống | 10 loại |
| Đầu rót (Pourer) | trống | đầu hươu sừng to, sừng nhỏ |
| Hộp thiếc (Tinbox) | trống | chưa có |
| Zippo | chưa có danh mục | chưa có |
| Lưu niệm | chưa có danh mục | túi giữ nhiệt, nón xô |

## Cửa hàng 3D

### Bố cục

Phòng vòng cung, tường và sàn xanh gần đen. Năm vòm sáng ôm quanh một bục tròn ở giữa. Khách đứng một chỗ, máy quay lướt tới khu được chọn.

| Khu | Lấy hàng từ đâu | Chất liệu vòm |
|---|---|---|
| Vị gốc | danh mục Original | gỗ sồi, chai đặt trên thùng rượu |
| Bán chạy | sản phẩm đánh dấu `isBestSeller` | cam |
| Theo mùa | danh sách admin chọn cho mùa đó | màu của mùa |
| Đặc biệt | danh mục Special và Limited | kim loại đen, viền đèn |
| Quà & phụ kiện | mọi danh mục còn lại | tủ gỗ |

- Tối đa năm khu, không tăng theo số danh mục. Hết mùa thì khu theo mùa ẩn đi, còn bốn khu.
- Khu có nhiều hơn 6 chai thì chia trang trong khu đó.
- Khu quà: mỗi danh mục có một món tượng trưng trên kệ. Bấm vào thì mở danh sách ảnh thật, giá và nút thêm vào giỏ. Danh mục trống không hiện. Danh mục mới chưa có món tượng trưng thì dùng hộp quà.

### Trải nghiệm

- Cảnh mở đầu dài khoảng 4 giây: các vòm lần lượt sáng lên, khu theo mùa sáng cuối, rồi máy quay lướt tới đó. Chỉ chạy lần đầu ghé, bấm hoặc nhấn phím bất kỳ để bỏ qua. Cảnh chỉ bắt đầu khi máy đã chạy mượt, tối đa chờ 4 giây.
- Nút "Toàn cảnh" lùi ra xem cả phòng. Bấm vòm, bấm thẻ, vuốt hoặc phím mũi tên để đổi khu.
- Đèn sáng theo khu khách đang xem, các khu khác dịu xuống.
- Bấm một chai: máy quay lại gần, sương giá phủ dần lên kính trong khoảng 3 giây, hơi lạnh tỏa quanh bệ. Kéo để xoay chai. Bảng bên cạnh có ảnh thật, giá, tồn kho, số lượng và nút thêm vào giỏ.
- Không có người đi lại, không đi bằng phím, không tự bật nhạc.

### Máy yếu và khả năng tiếp cận

- Mức chất lượng thấp (`quality.js`) tắt phản chiếu, bóng mềm, sương giá và cảnh mở đầu, đồng thời giảm số hoa và lá thông.
- Máy không có WebGL được chuyển về trang 2D.
- Khi người dùng bật giảm chuyển động: không có cảnh mở đầu, camera nhảy thẳng tới khu, không có hoa hay tuyết rơi, chai không tự đung đưa.

## Mùa

| Mùa | Màu | Điểm nhấn giữa phòng 3D | Trang trí 2D và vòm theo mùa |
|---|---|---|---|
| Tết | đỏ sẫm | cây mai và linh vật của năm | hoa mai, lồng đèn vàng, linh vật, cánh mai rơi |
| Noel | xanh thông sẫm | cây thông | dây thông, quả châu, tuyết |
| Trung thu | xanh đêm | trăng lớn | đèn ông sao |
| Halloween | tím than | cây khô, bí ngô sáng đèn | bí ngô, cành khô |
| Không có mùa | nâu cam sẫm | chai khổng lồ xoay chậm | không |

- Căn phòng giữ nguyên quanh năm. Mỗi mùa là một mục trong một tệp: màu, điểm nhấn, trang trí, thứ rơi trong không khí. Mùa chưa có điểm nhấn riêng thì dùng chai khổng lồ.
- Cả hai trang đọc mùa từ `useShop3dTheme` (cài đặt của admin, nếu để tự động thì theo ngày). Nếu API lỗi thì tính theo ngày, trang vẫn chạy.
- Tết và Noel đã có bản mẫu. Trung thu và Halloween làm cùng cách sau khi bản này được duyệt.

### Linh vật Tết

- Tết 2027 (Đinh Mùi) là con dê: tượng dê vàng dựng trong Blender (`mockups/blender/goat.py`), một model cho 3D và một ảnh cắt nền cho hero 2D.
- Linh vật chọn theo năm âm lịch của Tết đang diễn ra, đọc từ bảng ngày Tết có sẵn trong `themes.js`. Tết 2028 cần thêm con khỉ.
- Năm chưa có model thì chỉ hiện cây mai và lồng đèn, không dùng lại linh vật của năm cũ.

### Sản phẩm của khu theo mùa

- Trong trang quản trị, cạnh chỗ chọn mùa có thêm danh sách để tick sản phẩm cho từng mùa, tối đa 6. Lưu vào `ShopSettings` theo mùa.
- Chỉ tick được sản phẩm có model 3D. Sản phẩm bị xóa hoặc hết hàng thì tự bỏ khỏi khu.
- Mùa chưa tick sản phẩm nào thì tự lấy tối đa 3 chai: Vị gốc 1 lít, 700ml và 20ml.
- Bản mẫu đang chọn cứng ba chai này cho Tết; Noel dùng 1 lít, Winter 700ml và 20ml.

## Thay đổi trong code

- Thêm: `src/components/season/` (trang trí 2D), `src/components/showroom3d/` (cửa hàng mới), `src/utils/bottle-art.js` (chỉ cho 3D, nối sản phẩm với kiểu chai qua `shop3dModel`; bản nội địa Đức dùng chung model với vị gốc nên nhận thêm theo tên), model và nhãn trong `src/assets/bottles/`, linh vật trong `src/assets/season/`.
- Sửa: `navigator`, `homePage`, `bestSeller-Slider`, `categories`, `productCard`, `allProducts`, `productDetail`, `footer`, `index.css`, cấu hình Tailwind, phần chọn mùa trong trang quản trị.
- Backend: `product.model.js` (`vol` không bắt buộc), `shopSetting.model.js` và API cài đặt (danh sách sản phẩm theo mùa).
- Xóa khi cửa hàng mới chạy ổn: `src/components/shop3d/world/` phần phố, người, nội thất cũ, `walk-controls`, `touch-joystick`, cùng các tệp GLB không còn dùng.

## Thứ tự làm

1. Trang 2D, bộ lọc và mùa cho trang 2D (Tết trước). Tết 2027 tự bật từ 16/01/2027.
2. Cửa hàng 3D mới thay trang cũ, và phần tick sản phẩm theo mùa.
3. Trung thu, Halloween, dọn tệp cũ.

Mỗi bước là một nhánh riêng và có thể đưa lên web độc lập.

## Kiểm tra

- Vitest: nối sản phẩm với kiểu chai, chọn mùa, linh vật theo năm, danh sách theo mùa và danh sách mặc định, chia khu, bộ lọc, ảnh thay thế khi ảnh lỗi.
- Xem thật ở 1440px và 375px cho từng mùa: không tràn ngang, chữ đạt tương phản AA, dùng được bằng bàn phím.
- 3D đạt ít nhất 30 khung hình mỗi giây trên điện thoại tầm trung. Bản mẫu chỉ mới đo trên máy tính có RTX 2070 Super (Tết khoảng 80, Noel khoảng 60), chưa đo trên điện thoại thật. Cây thông Noel là phần nặng nhất, cần giảm số lá.

## Việc shop cần quyết định

- Ba sản phẩm đang hỏng ảnh trên web: Original 200ml, Orange 20ml, Orange 1000ml. Cần tải ảnh lại trong trang quản trị.
- Cần ảnh shop tự chụp cho năm chai dòng đặc biệt, ly, đầu rót, bộ quà và đồ lưu niệm.
- Tạo danh mục Zippo và Lưu niệm, nhập sản phẩm trong menu vào trang quản trị. Hàng mới trong bản mẫu dùng giá theo menu, số lượng tồn là số giả.
- Ảnh danh mục Limited đang hỏng. Pourer, Glass và Tinbox đang dùng chung một ảnh chai, nên thay.
- Đổi tên danh mục trong trang quản trị sang tên tiếng Việt ở bảng trên, vì web đang ghi "Jagermeister Original", "Jagermeister Glass".
- Tên sản phẩm trong cơ sở dữ liệu vẫn là "Jagermeister ...". Muốn đổi thì sửa trong trang quản trị.
- Menu mới ghi 700ml 400k và 1000ml 500k, web đang bán 430k và 530k. Cần chốt giá đúng.
- Kiểu nhãn càng giống bản gốc thì rủi ro nhãn hiệu càng cao, dù đã đổi tên và logo. Nên hỏi người hiểu luật trước khi dùng cho quảng cáo.

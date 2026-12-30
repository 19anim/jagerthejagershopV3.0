# Làm mới trang 2D: kế hoạch thực hiện (bước 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang 2D có giao diện tối mới, bộ lọc mới và trang trí theo mùa (Tết, Noel) đọc cùng cài đặt với cửa hàng 3D.

**Architecture:** Màu và font là token dùng chung (CSS variable + Tailwind), nên trang tài khoản, giỏ hàng và quản trị đổi theo mà không sửa luồng. Trang chủ và trang sản phẩm dùng chung một hook lấy sản phẩm và các hàm thuần. Hình trang trí nằm riêng trong `components/season`, chỉ hero và đầu trang sản phẩm dùng tới.

**Tech Stack:** React 18, react-router 6, Tailwind 3, Vite 5, Vitest 4, @fontsource (font nằm trong bản build).

**Spec:** `docs/superpowers/specs/2026-12-29-shop-redesign-2d-3d-design.md`. Bản mẫu hình ảnh: `mockups/home.jsx`, `mockups/home.css`.

## Global Constraints

- Nền `#0c1511`, khối `#14211b`, viền `#2c4036`, chữ `#f3efe3`, chữ phụ `#b3c0b6`, nhấn `#ec6a1f`, chữ trên nút cam `#170b03`. Không có chế độ sáng.
- Tiêu đề Bricolage Grotesque, chữ thường Be Vietnam Pro, lưu trong dự án.
- Nút bo tròn hẳn, thẻ và ảnh bo 20px, ô nhập bo 14px. Thanh menu 72px.
- Trang 2D chỉ dùng ảnh chụp thật. Ảnh dẫn vào cửa hàng 3D là ảnh chụp chính cửa hàng đang chạy.
- Danh mục lấy từ API. Đường dẫn `/products`, `/products/all`, `/products/<slug>`, `/products/<slug>/<product>` giữ nguyên.
- Không đổi luồng đặt hàng, đăng nhập. Giữ vi/en, chọn 2D/3D, hỏi tuổi.
- Không dùng dấu gạch ngang dài trong giao diện. Tôn trọng `prefers-reduced-motion`.
- Lệnh: `npm test`, `npx eslint src --ext js,jsx --max-warnings 0`, `npm run build`.

---

### Task 1: Hàm thuần cho sản phẩm, danh mục, linh vật

**Files:** Modify `src/utils/product.utils.js`, `src/utils/shop3d/themes.js` + test. Create `src/utils/category.utils.js` + test.

**Interfaces (Produces):**
- `normalizeText(text) -> string`: bỏ dấu, `đ` thành `d`, chữ thường.
- `volumeMl(vol) -> number | null`: "700ml", "70cl", "0.7L", "1 lít".
- `VOLUME_GROUPS = ["mini", "medium", "700", "1000"]`, `volumeGroup(product) -> nhóm | null`.
- `productTitle(product) -> string`: "Jagermeister Original 700ml" thành "Thuốc ho con hươu". `categoryTitle(category) -> string`: bỏ chữ "Jagermeister".
- `filterAndSortProducts(products, { searchTerm, category, volume, inStockOnly, sortBy })`. `DEFAULT_PRODUCT_SORT = "best-selling"`.
- `readFilters(URLSearchParams) -> filters`, `writeFilter(URLSearchParams, key, value) -> URLSearchParams` với tham số `q`, `vol`, `stock`, `sort`.
- `categoryKind(category) -> string`, `categoryIcon(category)`, `isDrinkCategory(category)`, `groupByCategory(products, categories) -> [{ category, products }]`.
- `tetYear(now) -> number`, `tetAnimal(now) -> string` (`"goat"` cho 2027).

- [ ] Viết test: tìm "jager", "thuoc ho", "noi dia duc"; nhóm dung tích ở các mốc 99/100/350/700/1000; ly 40ml không lọt vào nhóm mini; bán chạy: `isBestSeller` trước rồi `soldAmount`; URL đọc/ghi và bỏ giá trị mặc định; gom nhóm giữ thứ tự API, bỏ nhóm rỗng, hàng không danh mục vẫn hiện; `tetYear` trước/trong/sau Tết; dê 2027, khỉ 2028.
- [ ] Chạy test, thấy lỗi. Viết code. Chạy lại, đạt.

### Task 2: Token, font, nút, thẻ, ô nhập

**Files:** Modify `tailwind.config.js`, `src/index.css`, `src/App.css`, `src/main.jsx`, `package.json`.

- [ ] Thêm hai gói @fontsource, bỏ `@import` Google Fonts.
- [ ] Token Tailwind: `mainOrange`, `mainGreen` (thành màu khối), `surface`, `raise`, `edge`, `soft`, `onAccent`; font `heading`, `body`.
- [ ] `.brand-button`, `.brand-button-outline`, `.brand-panel`, `.account-nav-link`, `.field` theo quy tắc bo góc ở trên.

### Task 3: Khung trang

**Files:** Modify `navigator`, `footer`, `user-icon`, `age-gate`, `shop-mode-selector`, `cart-dropdown`, `cart-item`, `loading-spinner`. Create `src/components/menu/menu.component.jsx` + test, `src/components/navigator/navigator.css`. Delete `signin-icon`, `cart-icon` (không nơi nào dùng).

**Interfaces:** `<Menu label>` mở bằng bấm hoặc bàn phím, đóng khi bấm ra ngoài, Escape hoặc chọn mục (menu cũ chỉ mở khi rê chuột nên không dùng được trên điện thoại).

- [ ] Test `Menu`, rồi viết. Menu chính nằm thanh dưới màn hình khi rộng dưới 768px.

### Task 4: Trang trí theo mùa

**Files:** Create `src/components/season/season-decor.component.jsx`, `season.css`, `season-decor.test.jsx`, `src/assets/season/*.webp` (chép từ `mockups/art`).

**Interfaces:** `<HeroDecor theme now />`, `<HeaderDecor theme />`. Vùng cha đặt `data-season={theme}` để nhận `--hero`, `--glow`.

- [ ] Test: Tết 2027 có dê, Tết 2028 không có linh vật nhưng còn mai và lồng đèn, Noel có dây thông, mùa chưa có hình thì không vẽ gì.

### Task 5: Trang chủ

**Files:** Create `src/hooks/useProducts.hook.js`, `src/components/product-photo/` + test, `src/components/category-tiles/`, `src/components/add-button/`, `src/components/home/`, `src/assets/home/`. Modify `homePage.page.jsx`. Delete `bestSeller-Slider`, `category-item`.

**Interfaces:** `useProducts() -> { products, isLoading, hasError }`; `<ProductPhoto product variant />` hiện "Ảnh đang cập nhật" khi thiếu hoặc lỗi; `<AddButton product />`.

- [ ] Test ảnh thay thế, rồi viết. Lưới dòng đặc biệt có đúng số ô bằng số sản phẩm (1 đến 5).

### Task 6: Trang sản phẩm và bộ lọc

**Files:** Create `src/pages/catalogue.page.jsx` + test, `src/components/catalogue/catalogue.css`. Modify `productsPage.page.jsx`, `product-discovery-controls` + test, `productCard`, `categories`. Delete `allProducts.page.jsx`, `productPerCategory.page.jsx`, `useFetchProductsPerCategory.hook.jsx`.

- [ ] Test với API giả: mở `/vi/products/all?q=jager&vol=700` ra đúng hàng; bấm nhóm dung tích đổi đường dẫn; danh mục ly không có nút dung tích; danh mục trống có nút nhắn shop; "Tất cả" có tiêu đề theo danh mục.

### Task 7: Chi tiết, giỏ hàng, đăng nhập, tài khoản, quản trị

**Files:** Modify `productDetail.page.jsx`, `cartCheckout/*`, `placeOrder`, `orderHistory/*`, `auth-related/*`, `userInfor/*`, trang và form quản trị. Chỉ đổi lớp CSS và chữ hiển thị.

- [ ] Thay màu viết cứng bằng token, bỏ chữ in hoa toàn bộ ở tiêu đề, bỏ dòng nhãn nhỏ trên tiêu đề ở trang khách.

### Task 8: Dung tích không bắt buộc

**Files:** BE `src/model/product.model.js` (nhánh `feat/optional-volume`), FE `admin-product-form`.

- [ ] `vol: { type: String, default: "" }`; ô dung tích trong form không còn `required`. Kiểm bằng `validateSync()` không cần kết nối CSDL.

### Task 9: Kiểm tra

- [ ] Test, lint, build.
- [ ] Xem thật ở 1440px và 375px với `?theme=tet`, `christmas`, `none`: trang chủ, tất cả, một danh mục, danh mục trống, chi tiết, giỏ, đăng nhập. `scrollWidth` không vượt chiều rộng, không lỗi console.

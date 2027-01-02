// The words of page-head.js: what each kind of page is called in search results and link previews.
export const ADULTS = { vi: "Chỉ dành cho người từ 18 tuổi trở lên.", en: "For people aged 18 and over only." };
export const DELIVERY = {
  vi: "Giao tận nơi ở TP. Hồ Chí Minh, gửi đi toàn quốc.",
  en: "Delivered to your door in Ho Chi Minh City, shipped nationwide.",
};

// [title, description, picture]. A picture is public/share/<name>-<vi|en>.jpg, or a full path of its own.
export const TEXT = {
  vi: {
    home: ["Thuốc ho con hươu, giao tận nơi", `Rượu thảo mộc Đức, từ chai 20ml bỏ túi tới chai 1 lít cho cả bàn. ${DELIVERY.vi}`, "home"],
    products: ["Tất cả sản phẩm", `Xem đủ các chai đang bán, giá và tình trạng còn hàng. ${DELIVERY.vi}`, "products"],
    shop3d: ["Cửa hàng 3D", "Dạo quanh cửa hàng ngay trên điện thoại, bấm vào từng chai để xem cận cảnh.", "shop3d"],
    bulk: ["Đặt số lượng lớn", `Cần nhiều chai cho công ty hay buổi tiệc: cho shop biết số chai và ngày cần, shop gọi lại báo giá. ${DELIVERY.vi}`, "products"],
    challenge: ["Bạn được mời thách đấu", "Lân của bạn mình đã lên Mai Hoa Thung rồi. Bấm vào xem ai leo cao hơn.", "challenge"],
    cardMaker: ["Gửi thiệp Tết miễn phí", "Chọn mẫu, viết lời chúc rồi gửi link qua Zalo hay Messenger. Người nhận chạm vào bao lì xì để mở.", "/thiep-tet.jpg"],
    card: ["Bạn có một tấm thiệp Tết", "Chạm để mở.", "/thiep-tet.jpg"],
    order: ["Theo dõi đơn hàng", "Mở để xem đơn đang tới đâu.", "home"],
    cart: ["Giỏ hàng", DELIVERY.vi, "home"],
    account: ["Tài khoản", DELIVERY.vi, "home"],
    admin: ["Quản lý cửa hàng", "Trang dành cho cửa hàng.", "home"],
    unknownProduct: ["Không tìm thấy sản phẩm", `Món này không có trong cửa hàng. ${DELIVERY.vi}`, "products"],
    unknownCategory: ["Không tìm thấy danh mục", DELIVERY.vi, "products"],
    unsettled: ["Sản phẩm", DELIVERY.vi, "products"],
  },
  en: {
    home: ["Stag herbal liqueur, delivered", `German herbal liqueur, from a 20ml pocket bottle to a full litre for the table. ${DELIVERY.en}`, "home"],
    products: ["All products", `Every bottle on sale, with prices and stock. ${DELIVERY.en}`, "products"],
    shop3d: ["3D store", "Walk around the store on your phone and click any bottle to look closer.", "shop3d"],
    bulk: ["Order in bulk", `Many bottles for a company or a party: tell us how many and when, we call back with a price. ${DELIVERY.en}`, "products"],
    challenge: ["You have been challenged", "Your friend's lion is already up on the high posts. Open to see who climbs higher.", "challenge"],
    cardMaker: ["Send a free Tết card", "Pick a card, write a wish and send the link by Zalo or Messenger. It opens like a red envelope.", "/thiep-tet.jpg"],
    card: ["You have a Tết card", "Tap to open.", "/thiep-tet.jpg"],
    order: ["Track an order", "Open to see where the order is.", "home"],
    cart: ["Cart", DELIVERY.en, "home"],
    account: ["Account", DELIVERY.en, "home"],
    admin: ["Shop admin", "For the shop only.", "home"],
    unknownProduct: ["Product not found", `The shop does not have this one. ${DELIVERY.en}`, "products"],
    unknownCategory: ["Category not found", DELIVERY.en, "products"],
    unsettled: ["Products", DELIVERY.en, "products"],
  },
};

// The mini game the shop has switched on, as in utils/game/choice.js.
export const GAME_TEXT = {
  vi: {
    lion: ["Lân lên Mai Hoa Thung", "Giữ để lấy đà, thả để lân phóng sang cột kế. Leo tới đỉnh giao thừa hái lộc."],
    night: ["Ca đêm ở tiệm", "Trực quầy từ nửa đêm tới 6 giờ sáng. Khách thật thì mở cửa, thứ giả làm khách thì sập cửa."],
    tet: ["Hươu chạy hội", "Chạy, nhảy và gom lộc đầu năm cùng chú hươu của shop."],
    christmas: ["Hươu đón Noel", "Chạy, nhảy và gom quà Noel cùng chú hươu của shop."],
    midautumn: ["Hươu rước đèn", "Chạy, nhảy và rước đèn Trung thu cùng chú hươu của shop."],
    halloween: ["Hươu đêm Halloween", "Chạy, nhảy qua đêm hóa trang cùng chú hươu của shop."],
  },
  en: {
    lion: ["Lion dance on the high posts", "Hold to build power, let go to leap to the next post. Climb all the way to New Year's Eve."],
    night: ["Night shift at the shop", "Mind the counter from midnight to 6 am. Open for real customers, shut out the things that only look like one."],
    tet: ["The stag's Tết run", "Run, jump and gather New Year luck with the shop's stag."],
    christmas: ["The stag's Christmas run", "Run, jump and gather presents with the shop's stag."],
    midautumn: ["The stag's lantern run", "Run, jump and carry the lanterns with the shop's stag."],
    halloween: ["The stag's Halloween run", "Run and jump through Halloween night with the shop's stag."],
  },
};
export const GAME_KINDS = Object.keys(GAME_TEXT.vi);
export const DEFAULT_GAME = "lion";

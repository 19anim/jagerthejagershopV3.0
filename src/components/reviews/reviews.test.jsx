import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import OrderReviews from "./order-reviews.component";
import ProductReviews, { ProductRating } from "./product-reviews.component";
import { CardRating } from "./stars.component";
import AdminReviewsPage from "../../pages/adminReviews.page";
import { LocaleProvider } from "../../context/locale.context";
import { reviewApi } from "../../services/review.api";

vi.mock("../../services/review.api", () => ({ reviewApi: { product: vi.fn(), order: vi.fn(), save: vi.fn(), list: vi.fn(), moderate: vi.fn(), reply: vi.fn() } }));

const show = (ui, at = "/vi") => render(<MemoryRouter initialEntries={[at]}><LocaleProvider>{ui}</LocaleProvider></MemoryRouter>);
const bottle = { _id: "p1", name: "Jagermeister Original 700ml", vol: "700ml", image: "" };
const glass = { _id: "p2", name: "Ly 40ml", vol: "40ml", image: "" };
const written = { stars: 4, name: "Tuấn", text: "Ngon.", status: "PENDING", hideReason: null, reply: "", writtenAt: "2027-01-02T03:00:00Z", editUntil: "2027-02-01T03:00:00Z", canChange: true };
const problem = (message) => () => Promise.reject({ response: { data: { errorMessage: message } } });

beforeEach(() => Object.values(reviewApi).forEach((one) => one.mockReset()));

describe("reviews on a delivered order", () => {
  const source = { trackingKey: "abcdefghij_-1234" };
  const row = (name) => screen.getByRole("heading", { name }).closest("li");
  const star = (name, n) => fireEvent.click(within(row(name)).getByRole("radio", { name: `${n} trên 5 sao` }));

  it("asks for stars first, then for the words, and remembers the nickname for the next product", async () => {
    reviewApi.order.mockResolvedValue({ isDelivered: true, items: [{ product: bottle, review: null }, { product: glass, review: null }] });
    reviewApi.save.mockImplementation(async (_source, _id, draft) => ({ ...written, ...draft }));
    show(<OrderReviews source={source} />);
    await screen.findByRole("heading", { name: "Bạn thấy hàng thế nào?" });
    expect(screen.queryByLabelText("Biệt danh")).toBeNull();
    star(/Ly/, 5);
    fireEvent.change(within(row(/Ly/)).getByLabelText(/Nhận xét/), { target: { value: "Đang viết dở" } });
    star(/con hươu/, 2);
    const first = within(row(/con hươu/));
    fireEvent.change(first.getByLabelText("Biệt danh"), { target: { value: "Tuấn" } });
    fireEvent.change(first.getByLabelText(/Nhận xét/), { target: { value: "Ngọt quá" } });
    fireEvent.click(first.getByRole("button", { name: "Gửi đánh giá" }));
    expect(await first.findByText(/Shop đọc qua rồi sẽ đăng/)).toBeInTheDocument();
    expect(reviewApi.save).toHaveBeenCalledWith(source, "p1", { stars: 2, name: "Tuấn", text: "Ngọt quá" });
    const second = within(row(/Ly/));
    expect(second.getByLabelText("Biệt danh")).toHaveValue("Tuấn");
    expect(second.getByLabelText(/Nhận xét/)).toHaveValue("Đang viết dở");
    fireEvent.click(second.getByRole("button", { name: "Gửi đánh giá" }));
    await waitFor(() => expect(reviewApi.save).toHaveBeenLastCalledWith(source, "p2", { stars: 5, name: "Tuấn", text: "Đang viết dở" }));
  });

  it("keeps what was typed when the server refuses it", async () => {
    reviewApi.order.mockResolvedValue({ isDelivered: true, items: [{ product: bottle, review: null }] });
    reviewApi.save.mockImplementation(problem("Đừng ghi số điện thoại."));
    show(<OrderReviews source={source} />);
    await screen.findByRole("heading", { name: /con hươu/ });
    star(/con hươu/, 1);
    fireEvent.change(screen.getByLabelText(/Nhận xét/), { target: { value: "0900000001" } });
    fireEvent.change(screen.getByLabelText("Biệt danh"), { target: { value: "An" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi đánh giá" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Đừng ghi số điện thoại.");
    expect(screen.getByLabelText(/Nhận xét/)).toHaveValue("0900000001");
  });

  it("can be changed while the time lasts, and says that it goes back to the shop", async () => {
    reviewApi.order.mockResolvedValue({ isDelivered: true, items: [{ product: bottle, review: { ...written, status: "APPROVED", reply: "Cảm ơn bạn" } }] });
    show(<OrderReviews source={source} />);
    expect(await screen.findByText("Đang hiện trên trang sản phẩm.")).toBeInTheDocument();
    expect(screen.getByText("Cảm ơn bạn")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Sửa đánh giá \(tới 1\/2\/2027\)/ }));
    expect(screen.getByLabelText(/Nhận xét/)).toHaveValue("Ngon.");
    expect(screen.getByText(/tạm rời khỏi trang sản phẩm/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(screen.queryByLabelText(/Nhận xét/)).toBeNull();
  });

  it("is honest about a hidden review, and closed after the time", async () => {
    reviewApi.order.mockResolvedValue({ isDelivered: true, items: [{ product: bottle, review: { ...written, status: "HIDDEN", hideReason: "SPAM", canChange: false } }] });
    show(<OrderReviews source={source} />);
    expect(await screen.findByText("Shop không đăng đánh giá này, lý do: rác hoặc quảng cáo.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows nothing before the order is delivered", async () => {
    reviewApi.order.mockResolvedValue({ isDelivered: false, items: [] });
    const { container } = show(<OrderReviews source={source} />);
    await waitFor(() => expect(reviewApi.order).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});

describe("reviews of a product", () => {
  const review = (n, some) => ({ _id: `r${n}`, stars: 5, name: `Khách ${n}`, text: "Tốt", reply: "", writtenAt: "2027-01-02T03:00:00Z", ...some });
  const product = { ...bottle, rating: { average: 4.5, count: 2 } };

  it("shows nothing at all without a real one", () => {
    const { container } = show(<><CardRating /><CardRating rating={{ count: 0, average: 0 }} /><ProductRating /><ProductReviews product={bottle} /></>);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the average, the number, the words as plain text and the shop's answer", async () => {
    reviewApi.product.mockResolvedValue({ rating: product.rating, hasMore: false, reviews: [review(1, { text: "<img src=x onerror=alert(1)>", reply: "Shop xin lỗi" }), review(2, { text: "", stars: 4 })] });
    const { container } = show(<><CardRating rating={product.rating} /><ProductRating rating={product.rating} /><ProductReviews product={product} /></>);
    expect(await screen.findByText("<img src=x onerror=alert(1)>")).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("Shop xin lỗi")).toBeInTheDocument();
    expect(screen.getAllByText("4,5")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /2 đánh giá/ })).toHaveAttribute("href", "#danh-gia");
  });

  it("adds the next ones without showing any twice", async () => {
    reviewApi.product.mockResolvedValueOnce({ rating: product.rating, hasMore: true, reviews: [review(1), review(2)] }).mockResolvedValueOnce({ rating: product.rating, hasMore: false, reviews: [review(2), review(3)] });
    show(<ProductReviews product={product} />);
    fireEvent.click(await screen.findByRole("button", { name: "Xem thêm đánh giá" }));
    expect(await screen.findByText("Khách 3")).toBeInTheDocument();
    expect(reviewApi.product).toHaveBeenLastCalledWith("p1", 2);
    expect(screen.getAllByText(/^Khách/)).toHaveLength(3);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("AdminReviewsPage", () => {
  const one = (n, some) => ({ ...written, _id: `r${n}`, name: `Khách ${n}`, version: 1, product: bottle, order: { _id: "o1", code: "ABC123" }, ...some });
  const open = (reviews, at = "/admin/reviews") => {
    reviewApi.list.mockResolvedValue({ reviews, counts: { PENDING: 2, APPROVED: 1, HIDDEN: 0 }, page: 1, pages: 1 });
    show(<AdminReviewsPage />, at);
    return screen.findByText(reviews[0].name);
  };
  const tab = (name) => screen.getByRole("button", { name: new RegExp(`^${name}`) });
  const rowOf = (n) => within(screen.getByText(`Khách ${n}`).closest("li"));

  it("publishes the version that was read, whatever the stars", async () => {
    await open([one(1, { stars: 1, version: 3 }), one(2, { stars: 5 })]);
    reviewApi.moderate.mockResolvedValue(one(1, { status: "APPROVED" }));
    fireEvent.click(rowOf(1).getByRole("button", { name: "Đăng lên web" }));
    await waitFor(() => expect(screen.queryByText("Khách 1")).toBeNull());
    expect(reviewApi.moderate).toHaveBeenCalledWith("r1", { version: 3, status: "APPROVED" });
    expect(tab("Chờ đọc")).toHaveTextContent("1");
    expect(tab("Đang hiện")).toHaveTextContent("2");
    expect(screen.queryByRole("combobox")).toBeNull(); // nothing to sort or filter by stars with
  });

  it("hides only with one of the reasons", async () => {
    await open([one(1)]);
    reviewApi.moderate.mockResolvedValue(one(1, { status: "HIDDEN", hideReason: "ABUSE" }));
    fireEvent.click(rowOf(1).getByRole("button", { name: "Ẩn" }));
    expect(reviewApi.moderate).not.toHaveBeenCalled();
    fireEvent.click(rowOf(1).getByRole("button", { name: "Chửi bới, xúc phạm" }));
    await waitFor(() => expect(reviewApi.moderate).toHaveBeenCalledWith("r1", { version: 1, status: "HIDDEN", reason: "ABUSE" }));
  });

  it("answers in public, and says so when the buyer has just changed the review", async () => {
    await open([one(1, { status: "APPROVED" })], "/admin/reviews?status=APPROVED");
    expect(reviewApi.list).toHaveBeenCalledWith("APPROVED", 1);
    reviewApi.reply.mockResolvedValue(one(1, { status: "APPROVED", reply: "Cảm ơn bạn" }));
    fireEvent.click(rowOf(1).getByRole("button", { name: "Trả lời" }));
    fireEvent.change(rowOf(1).getByLabelText(/Câu trả lời/), { target: { value: "Cảm ơn bạn" } });
    fireEvent.click(rowOf(1).getByRole("button", { name: "Lưu" }));
    expect(await screen.findByText("Cảm ơn bạn", { selector: "p" })).toBeInTheDocument();
    reviewApi.moderate.mockImplementation(problem("Khách vừa sửa đánh giá này."));
    fireEvent.click(rowOf(1).getByRole("button", { name: "Ẩn" }));
    fireEvent.click(rowOf(1).getByRole("button", { name: "Rác hoặc quảng cáo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Khách vừa sửa đánh giá này.");
  });
});

import axios from "axios";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminOffersPage from "./adminOffers.page";
import { LocaleProvider } from "../context/locale.context";
import { offersApi } from "../services/offers.api";

vi.mock("axios");
vi.mock("../services/offers.api", () => ({ offersApi: { live: vi.fn(), combos: vi.fn(), saveCombo: vi.fn(), deleteCombo: vi.fn(), saveQuantityPrices: vi.fn() } }));

const big = { _id: "p700", name: "Chai 700ml", priceInInteger: 430000, stock: 9, quantityPrices: [{ from: 6, price: 400000 }] };
const small = { _id: "p20", name: "Chai 20ml", priceInInteger: 60000, stock: 9 };
const combo = { _id: "k1", name: "Quà biếu", price: 500000, startDay: null, endDay: "2027-02-05", enabled: true, items: [{ product: "p700", quantity: 1 }, { product: "p20", quantity: 2 }], state: "LIVE" };

const open = async (combos = []) => {
  offersApi.combos.mockResolvedValue(combos);
  render(<MemoryRouter initialEntries={["/vi"]}><LocaleProvider><AdminOffersPage /></LocaleProvider></MemoryRouter>);
  await screen.findByRole("heading", { name: "Giá theo số lượng" });
  await waitFor(() => expect(screen.getByRole("button", { name: "Tạo combo" })).toBeEnabled());
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const plus = (name) => fireEvent.click(within(screen.getByText(name, { selector: "li span" }).closest("li")).getByRole("button", { name: /Tăng/ }));

describe("AdminOffersPage", () => {
  beforeEach(() => {
    axios.get.mockReset().mockResolvedValue({ data: [big, small] });
    Object.values(offersApi).forEach((one) => one.mockReset());
    offersApi.saveCombo.mockResolvedValue([combo]);
  });

  it("warns about the law and starts with nothing on sale", async () => {
    await open();
    expect(screen.getByText(/Luật 44\/2019/)).toBeInTheDocument();
    expect(screen.getByText("Chưa có combo nào.")).toBeInTheDocument();
  });

  it("shows the normal total and the discount while the owner types, then saves", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Tạo combo" }));
    expect(screen.getByText("Chọn ít nhất 2 chai.")).toBeInTheDocument();
    plus("Chai 700ml");
    plus("Chai 20ml");
    plus("Chai 20ml");
    expect(screen.getByText("Mua lẻ 550.000 VNĐ.")).toBeInTheDocument();
    type(/^Tên combo/, "Quà biếu");
    type("Giá combo (đ)", "600000");
    expect(screen.getByText(/đắt hơn mua lẻ 50\.000 VNĐ/)).toBeInTheDocument();
    type("Giá combo (đ)", "50000");
    expect(screen.getByText(/thiếu số 0/)).toBeInTheDocument();
    type("Giá combo (đ)", "495000");
    expect(screen.getByText("Mua lẻ 550.000 VNĐ. Combo rẻ hơn 55.000 VNĐ, tức 10%.")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Lưu" })[0]);
    expect(await screen.findByText("Đang bán")).toBeInTheDocument();
    expect(offersApi.saveCombo).toHaveBeenCalledWith({ _id: undefined, name: "Quà biếu", price: 495000, startDay: null, endDay: null, enabled: true, items: [{ product: "p700", quantity: 1 }, { product: "p20", quantity: 2 }] });
  });

  it("lists, changes and deletes a combo", async () => {
    await open([combo]);
    expect(screen.getByText("1 x Chai 700ml, 2 x Chai 20ml")).toBeInTheDocument();
    expect(screen.getByText(/tới hết 05\/02\/2027/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sửa" }));
    expect(screen.getByLabelText("Giá combo (đ)")).toHaveValue(500000);
    fireEvent.click(screen.getByLabelText("Cho khách thấy"));
    offersApi.saveCombo.mockResolvedValue([{ ...combo, enabled: false, state: "OFF" }]);
    fireEvent.click(screen.getAllByRole("button", { name: "Lưu" })[0]);
    expect(await screen.findByText("Đang tắt")).toBeInTheDocument();
    expect(offersApi.saveCombo).toHaveBeenCalledWith(expect.objectContaining({ _id: "k1", enabled: false, endDay: "2027-02-05" }));

    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Xóa" }));
    expect(offersApi.deleteCombo).not.toHaveBeenCalled();
    offersApi.deleteCombo.mockResolvedValue([]);
    fireEvent.click(screen.getByRole("button", { name: "Xóa" }));
    expect(await screen.findByText("Chưa có combo nào.")).toBeInTheDocument();
    expect(offersApi.deleteCombo).toHaveBeenCalledWith("k1");
    confirm.mockRestore();
  });

  it("keeps the form open with the server's reason", async () => {
    offersApi.saveCombo.mockImplementation(() => Promise.reject({ response: { data: { errorMessage: "Giá chưa đúng." } } }));
    await open([combo]);
    fireEvent.click(screen.getByRole("button", { name: "Sửa" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Lưu" })[0]);
    expect(await screen.findByText("Giá chưa đúng.")).toBeInTheDocument();
    expect(screen.getByLabelText("Giá combo (đ)")).toHaveValue(500000);
  });

  it("sets quantity prices for the chosen product", async () => {
    await open();
    expect(screen.getByText(/^6 chai là 2\.400\.000/)).toHaveTextContent("rẻ hơn mua lẻ 180.000 VNĐ (7%)");
    type(/^Sản phẩm/, "p20");
    expect(screen.getByText("Sản phẩm này chưa có giá theo số lượng.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm mức giá" }));
    type("Từ mấy chai", "10");
    type("Giá mỗi chai (đ)", "60000");
    expect(screen.getByText(/không thấp hơn giá lẻ/)).toBeInTheDocument();
    type("Giá mỗi chai (đ)", "54000");
    offersApi.saveQuantityPrices.mockResolvedValue({ quantityPrices: [{ from: 10, price: 54000 }] });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(await screen.findByText("Đã lưu.")).toBeInTheDocument();
    expect(offersApi.saveQuantityPrices).toHaveBeenCalledWith("p20", [{ from: 10, price: 54000 }]);
    expect(screen.getByRole("option", { name: "Chai 20ml (1 mức)" })).toBeInTheDocument();
  });
});

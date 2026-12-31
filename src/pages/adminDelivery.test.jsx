import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminDeliveryPage from "./adminDelivery.page";
import { LocaleProvider } from "../context/locale.context";
import { deliveryApi } from "../services/delivery.api";

vi.mock("../services/delivery.api", () => ({ deliveryApi: { config: vi.fn(), saveConfig: vi.fn() } }));

const ghn = { cityFirst: 29000, cityStep: 2500, southFirst: 34000, southStep: 2500, farFirst: 39000, farStep: 5000, surcharge: 10 };
const provinces = [{ name: "Đồng Nai", old: "Bình Phước", zone: "south", fee: 37000 }, { name: "Hà Nội", old: "", zone: "far", fee: 43000 }];
const slow = { to5: 19636, to10: 21600, to15: 30436, to20: 36327, perKm: 3927, from: 8, until: 14 };
const rates = { firstKm: 2, firstFee: 13711, perKm: 4742, maxKm: 20, slow, ghn };
const wards = (fee) => [
  { name: "Phường Bến Thành", old: "Bến Thành", district: "Quận 1", km: 6.1, fee },
  { name: "Xã Củ Chi", old: "Tân Phú Trung", district: "Huyện Củ Chi", km: 28.1, by: "GHN", fee: 32000 },
];
const open = async () => {
  render(<MemoryRouter initialEntries={["/vi"]}><LocaleProvider><AdminDeliveryPage /></LocaleProvider></MemoryRouter>);
  await screen.findByText("Phí từng phường, xã");
};
const save = () => fireEvent.submit(document.querySelector("form"));

describe("AdminDeliveryPage", () => {
  beforeEach(() => {
    deliveryApi.config.mockReset().mockResolvedValue({ rates, wards: wards(33000), provinces });
    deliveryApi.saveConfig.mockReset().mockImplementation(async (next) => ({ rates: next, wards: wards(48000), provinces }));
  });

  it("fills in Grab's prices and shows the new fees after saving", async () => {
    await open();
    expect(screen.getByText("33.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText(/1 trong 2 phường, xã/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Xa hơn mức này/), { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: "GrabExpress Ưu Tiên" }));
    save();
    expect(deliveryApi.saveConfig).toHaveBeenCalledWith({ firstKm: 2, firstFee: 19636, perKm: 6873, maxKm: 25, slow, ghn });
    expect(await screen.findByText("48.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText("Đã lưu.")).toBeInTheDocument();
  });

  it("saves the prices and the closing time of the 4-hour delivery", async () => {
    await open();
    fireEvent.change(screen.getByLabelText("Ngừng nhận lúc (giờ)"), { target: { value: "13" } });
    fireEvent.change(screen.getByLabelText("Đến 5 km (đ)"), { target: { value: "18000" } });
    save();
    expect(deliveryApi.saveConfig).toHaveBeenCalledWith({ ...rates, slow: { ...slow, until: 13, to5: 18000 } });
    expect(await screen.findByText("Đã lưu.")).toBeInTheDocument();
  });

  it("saves GHN's prices next to them", async () => {
    await open();
    expect(screen.getByText("GHN từ 32.000 VNĐ")).toBeInTheDocument();
    const south = within(screen.getByRole("group", { name: "Miền Nam và Tây Nguyên" }));
    expect(south.getByText("Đồng Nai")).toBeInTheDocument();
    fireEvent.change(south.getByLabelText("Giá 0,5 kg đầu (đ)"), { target: { value: "29000" } });
    fireEvent.change(screen.getByLabelText(/Phụ phí xăng dầu/), { target: { value: "0" } });
    save();
    expect(deliveryApi.saveConfig).toHaveBeenCalledWith({ ...rates, ghn: { ...ghn, southFirst: 29000, surcharge: 0 } });
    expect(await screen.findByText("Đã lưu.")).toBeInTheDocument();
  });

  it("finds a ward by its old district", async () => {
    await open();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "cu chi" } });
    expect(screen.queryByText("Phường Bến Thành")).toBeNull();
    expect(screen.getByText("Xã Củ Chi")).toBeInTheDocument();
  });

  it("shows the server's reason when saving is refused", async () => {
    deliveryApi.saveConfig.mockImplementation(() => Promise.reject({ response: { data: { errorMessage: "Bảng giá giao hàng không hợp lệ." } } }));
    await open();
    save();
    expect(await screen.findByText("Bảng giá giao hàng không hợp lệ.")).toBeInTheDocument();
  });
});

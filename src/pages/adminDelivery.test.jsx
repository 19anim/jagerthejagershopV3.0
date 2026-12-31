import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminDeliveryPage from "./adminDelivery.page";
import { LocaleProvider } from "../context/locale.context";
import { deliveryApi } from "../services/delivery.api";

vi.mock("../services/delivery.api", () => ({ deliveryApi: { config: vi.fn(), saveConfig: vi.fn() } }));

const rates = { firstKm: 2, firstFee: 13711, perKm: 4742, maxKm: 20 };
const wards = (fee) => [
  { name: "Phường Bến Thành", old: "Bến Thành", district: "Quận 1", km: 6.1, fee },
  { name: "Xã Củ Chi", old: "Tân Phú Trung", district: "Huyện Củ Chi", km: 28.1, fee: null },
];
const open = async () => {
  render(<MemoryRouter initialEntries={["/vi"]}><LocaleProvider><AdminDeliveryPage /></LocaleProvider></MemoryRouter>);
  await screen.findByText("Phí từng phường, xã");
};
const save = () => fireEvent.submit(document.querySelector("form"));

describe("AdminDeliveryPage", () => {
  beforeEach(() => {
    deliveryApi.config.mockReset().mockResolvedValue({ rates, wards: wards(33000) });
    deliveryApi.saveConfig.mockReset().mockImplementation(async (next) => ({ rates: next, wards: wards(48000) }));
  });

  it("fills in Grab's prices and shows the new fees after saving", async () => {
    await open();
    expect(screen.getByText("33.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText(/1 trong 2 phường, xã/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Xa hơn mức này/), { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: "GrabExpress Ưu Tiên" }));
    save();
    expect(deliveryApi.saveConfig).toHaveBeenCalledWith({ firstKm: 2, firstFee: 19636, perKm: 6873, maxKm: 25 });
    expect(await screen.findByText("48.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText("Đã lưu.")).toBeInTheDocument();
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

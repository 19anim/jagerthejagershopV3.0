import { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EstimatedTransferFee from "./estimatedTransferFee.component";
import OrderSummary from "./orderSummary.component";
import { CartProvider } from "../../context/cart.context";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { deliveryApi } from "../../services/delivery.api";
import { findProvince, isCity, searchWards } from "../../utils/ward.utils";

vi.mock("../../services/delivery.api", () => ({ deliveryApi: { config: vi.fn(), estimate: vi.fn(), schedule: vi.fn() } }));

const wards = [
  { name: "Phường Bến Thành", old: "Bến Thành, Phạm Ngũ Lão", district: "Quận 1", km: 6.1, fee: 33000 },
  { name: "Phường Sài Gòn", old: "Bến Nghé, Đa Kao", district: "Quận 1", km: 4.8, fee: 27000 },
  { name: "Phường Vườn Lài", old: "P.1, 2, 4, 9, 10", district: "Quận 10", km: 6, fee: 33000 },
  { name: "Xã Củ Chi", old: "Tân Phú Trung", district: "Huyện Củ Chi", km: 28.1, by: "GHN", fee: 32000 },
  { name: "Đặc khu Côn Đảo", old: "Côn Đảo", district: "Huyện Côn Đảo", km: 217.1, by: "GHN", fee: null },
];
const provinces = [{ name: "TP. Hồ Chí Minh", old: "Bình Dương, Bà Rịa - Vũng Tàu" }, { name: "Hà Nội", old: "" }, { name: "Tây Ninh", old: "Long An" }];
const person = { receipentName: "Khách", phoneNumber: "0900000001", address: "12 Lê Lợi", ward: "", district: "Quận 1" };
let latest;
const Shop = ({ start }) => {
  const [userInfor, setUserInfor] = useState({ ...person, ...start });
  latest = userInfor;
  return <UserContext.Provider value={{ userInfor, setUserInfor, isLoggedIn: false }}><CartProvider><EstimatedTransferFee /><OrderSummary /></CartProvider></UserContext.Provider>;
};
const open = async (start) => {
  render(<MemoryRouter initialEntries={["/vi/cartCheckout"]}><LocaleProvider><Shop start={start} /></LocaleProvider></MemoryRouter>);
  await waitFor(() => expect(deliveryApi.config).toHaveBeenCalled());
  await act0();
};
const act0 = () => waitFor(() => {});
const field = () => screen.getByRole("combobox", { name: "Phường / xã" });
const type = (value) => fireEvent.change(field(), { target: { value } });
const names = () => within(screen.getByRole("listbox")).getAllByRole("option").map((one) => one.querySelector("b").textContent);
const orderButton = () => screen.getByRole("button", { name: "Tiến hành đặt hàng" });

describe("searchWards", () => {
  const find = (query) => searchWards(wards, query).map(({ name }) => name);
  it("finds new names, old names and old districts without tone marks", () => {
    expect(find("ben thanh")).toEqual(["Phường Bến Thành"]);
    expect(find("bến nghé")).toEqual(["Phường Sài Gòn"]);
    expect(find("ben")).toEqual(["Phường Bến Thành", "Phường Sài Gòn"]);
    expect(find("cu chi")).toEqual(["Xã Củ Chi"]);
  });
  it("does not take district 1 for district 10 or for an old ward 1", () => {
    for (const query of ["Quận 1", "q1", "Q.1", "quan 1 "]) expect(find(query)).toEqual(["Phường Bến Thành", "Phường Sài Gòn"]);
    expect(find("p4 q10")).toEqual(["Phường Vườn Lài"]);
    expect(find("p3 q10")).toEqual([]);
  });
});

describe("provinces", () => {
  it("knows the city however it was typed, and provinces by old names", () => {
    for (const city of ["", undefined, "Hồ Chí Minh", "TP.HCM", "Sài Gòn"]) expect(isCity(city)).toBe(true);
    expect(isCity("Hà Nội")).toBe(false);
    expect(findProvince(provinces, "ha noi").name).toBe("Hà Nội");
    expect(findProvince(provinces, "Tỉnh Long An").name).toBe("Tây Ninh");
    expect(findProvince(provinces, "vũng tàu").name).toBe("TP. Hồ Chí Minh");
    expect(findProvince(provinces, "abc")).toBeUndefined();
  });
});

describe("delivery at checkout", () => {
  beforeEach(() => {
    localStorage.setItem("cart_items", JSON.stringify([{ _id: "p1", name: "Chai nhỏ", priceInInteger: 60000, stock: 9, quantity: 2 }]));
    deliveryApi.config.mockReset().mockResolvedValue({ wards, provinces });
    deliveryApi.schedule.mockReset().mockRejectedValue(new Error("an older server"));
    deliveryApi.estimate.mockReset().mockImplementation(async ({ city, ward: name }, items) => {
      if (city === "Hà Nội") return { deliveryPrice: 43000 + items[0].quantity * 1000, isPending: false, by: "GHN", grams: 500, quote: "signed Hà Nội" };
      const { fee, by = "GRAB" } = wards.find((ward) => ward.name === name);
      return { deliveryPrice: fee ?? 0, isPending: fee === null, by, grams: null, quote: `signed ${name}` };
    });
  });

  describe("within 4 hours", () => {
    const answer = (open) => ({ deliveryPrice: 33000, isPending: false, by: "GRAB", grams: null, quote: "fast", slow: { deliveryPrice: 22000, isPending: false, by: "GRAB_4H", grams: null, quote: "slow", open, from: 8, until: 14 } });
    const fast = () => screen.findByRole("radio", { name: /Giao nhanh/ });
    const slow = () => screen.findByRole("radio", { name: /Giao trong 4 tiếng/ });

    it("is cheaper, and stays chosen when the ward changes", async () => {
      deliveryApi.estimate.mockResolvedValue(answer(true));
      await open({ ward: "Phường Bến Thành" });
      expect(await fast()).toBeChecked();
      expect(screen.getByText("153.000 VNĐ")).toBeInTheDocument();
      fireEvent.click(await slow());
      expect(screen.getByText("142.000 VNĐ")).toBeInTheDocument();
      type("ben nghe");
      fireEvent.click(await screen.findByRole("option", { name: /Phường Sài Gòn/ }));
      expect(await slow()).toBeChecked();
      fireEvent.click(await fast());
      expect(screen.getByText("153.000 VNĐ")).toBeInTheDocument();
    });

    it("cannot be chosen outside its hours, and says which they are", async () => {
      deliveryApi.estimate.mockResolvedValue(answer(false));
      await open({ ward: "Phường Bến Thành" });
      expect(await slow()).toBeDisabled();
      expect(screen.getByText("Chỉ nhận đơn từ 8h đến 14h")).toBeInTheDocument();
      expect(await fast()).toBeChecked();
    });
  });

  it("asks for the fee as soon as a ward is picked", async () => {
    await open();
    expect(orderButton()).toBeDisabled();
    expect(screen.getByText("Chọn phường / xã nhận hàng để biết phí giao.")).toBeInTheDocument();
    type("ben thanh");
    fireEvent.click(await screen.findByRole("option", { name: /Phường Bến Thành/ }));
    expect(latest).toMatchObject({ ward: "Phường Bến Thành", district: "", city: "TP. Hồ Chí Minh", address: "12 Lê Lợi" });
    expect(field()).toHaveValue("Phường Bến Thành");
    expect(await screen.findByText("153.000 VNĐ")).toBeInTheDocument();
    expect(orderButton()).toBeEnabled();
  });

  it("works with the keyboard alone", async () => {
    await open();
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(await within(await screen.findByRole("listbox")).findAllByRole("option")).toHaveLength(5);
    type("q1");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    const second = within(screen.getByRole("listbox")).getAllByRole("option")[1];
    expect(field()).toHaveAttribute("aria-activedescendant", second.id);
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(latest.ward).toBe("Phường Sài Gòn");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field()).toHaveValue("Phường Sài Gòn");
  });

  it("starts a new search when typing over a picked ward", async () => {
    await open();
    field().focus();
    type("nghe");
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(field()).toHaveValue("Phường Sài Gòn");
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, "Phường Sài Gòn".length]);
  });

  it("sends to another province with GHN, by weight", async () => {
    await open();
    fireEvent.change(await screen.findByLabelText("Tỉnh / thành phố"), { target: { value: "Hà Nội" } });
    expect(latest).toMatchObject({ city: "Hà Nội", ward: "", district: "" });
    expect(await screen.findByText("165.000 VNĐ")).toBeInTheDocument(); // 120.000 + 45.000
    expect(screen.getByText(/Gửi qua GHN/)).toBeInTheDocument();
    expect(deliveryApi.estimate).toHaveBeenLastCalledWith({ city: "Hà Nội", ward: "" }, [expect.objectContaining({ _id: "p1", quantity: 2 })]);
    expect(orderButton()).toBeDisabled();
    expect(screen.getByText("Điền phường / xã nhận hàng để đặt hàng.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Phường / xã"), { target: { value: "Cầu Giấy" } });
    expect(orderButton()).toBeEnabled();
    expect(deliveryApi.estimate).toHaveBeenCalledTimes(1);
  });

  it("puts an address from before the merger in its province of today", async () => {
    await open({ city: "Long An", ward: "Tân An" });
    await waitFor(() => expect(latest.city).toBe("Tây Ninh"));
    expect(latest.ward).toBe("Tân An");
  });

  it("shows the lowest fee for a far ward", async () => {
    await open();
    type("cu chi");
    expect(await screen.findByRole("option", { name: /từ 32\.000 VNĐ/ })).toBeInTheDocument();
  });

  it("lets an island order without a fee", async () => {
    await open({ ward: "Đặc khu Côn Đảo" });
    expect(await screen.findByText(/shop sẽ gọi báo phí giao/)).toBeInTheDocument();
    expect(screen.getByText("Chưa gồm phí giao hàng")).toBeInTheDocument();
    expect(screen.getAllByText("120.000 VNĐ").length).toBeGreaterThan(0);
    expect(orderButton()).toBeEnabled();
  });

  it("offers the new ward for an old saved name", async () => {
    await open({ ward: "Bến Nghé" });
    expect(await screen.findByText(/đã đổi tên từ ngày 1\/7\/2025/)).toBeInTheDocument();
    expect(deliveryApi.estimate).not.toHaveBeenCalled();
    fireEvent.click(field());
    expect(names()).toEqual(["Phường Sài Gòn"]);
  });

  it("keeps the picked ward when typing leads nowhere", async () => {
    await open({ ward: "Phường Sài Gòn" });
    type("zzz");
    expect(await screen.findByText(/Không tìm thấy phường/)).toBeInTheDocument();
    fireEvent.blur(field());
    expect(field()).toHaveValue("Phường Sài Gòn");
    expect(latest.ward).toBe("Phường Sài Gòn");
  });

  it("only uses the answer for the ward picked last", async () => {
    let answerFirst;
    deliveryApi.estimate.mockImplementationOnce(() => new Promise((resolve) => { answerFirst = resolve; }));
    await open({ ward: "Phường Bến Thành" });
    type("ben nghe");
    fireEvent.click(await screen.findByRole("option", { name: /Phường Sài Gòn/ }));
    expect(await screen.findByText("147.000 VNĐ")).toBeInTheDocument();
    answerFirst({ deliveryPrice: 33000, isPending: false, quote: "late" });
    await act0();
    expect(screen.getByText("147.000 VNĐ")).toBeInTheDocument();
  });

  it("needs a name, a real phone number and an address", async () => {
    await open({ ward: "Phường Sài Gòn", phoneNumber: "123" });
    await screen.findByText("147.000 VNĐ");
    expect(orderButton()).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Số điện thoại"), { target: { value: "090 000 0001" } });
    expect(orderButton()).toBeEnabled();
  });

  it("can try again when the shop does not answer", async () => {
    deliveryApi.estimate.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    await open({ ward: "Phường Sài Gòn" });
    expect(await screen.findByText(/Không thể tính phí/)).toBeInTheDocument();
    expect(orderButton()).toBeDisabled();
    fireEvent.click(within(screen.getByText(/Không thể tính phí/)).getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("147.000 VNĐ")).toBeInTheDocument();
  });

  it("can load the list again", async () => {
    deliveryApi.config.mockReset().mockImplementationOnce(() => Promise.reject(new Error("offline"))).mockResolvedValue({ wards, provinces });
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    await waitFor(() => expect(screen.queryByText(/Không tải được danh sách/)).toBeNull());
    fireEvent.click(field());
    expect(await within(await screen.findByRole("listbox")).findAllByRole("option")).toHaveLength(5);
  });
});

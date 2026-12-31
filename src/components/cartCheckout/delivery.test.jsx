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
import { searchWards } from "../../utils/ward.utils";

vi.mock("../../services/delivery.api", () => ({ deliveryApi: { config: vi.fn(), estimate: vi.fn() } }));

const wards = [
  { name: "Phường Bến Thành", old: "Bến Thành, Phạm Ngũ Lão", district: "Quận 1", km: 6.1, fee: 33000 },
  { name: "Phường Sài Gòn", old: "Bến Nghé, Đa Kao", district: "Quận 1", km: 4.8, fee: 27000 },
  { name: "Phường Vườn Lài", old: "P.1, 2, 4, 9, 10", district: "Quận 10", km: 6, fee: 33000 },
  { name: "Xã Củ Chi", old: "Tân Phú Trung", district: "Huyện Củ Chi", km: 28.1, fee: null },
];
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
const names = () => screen.queryAllByRole("option").map((one) => one.querySelector("b").textContent);
const orderLink = () => screen.queryByRole("link", { name: "Đặt hàng" });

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

describe("delivery at checkout", () => {
  beforeEach(() => {
    localStorage.setItem("cart_items", JSON.stringify([{ _id: "p1", name: "Chai nhỏ", priceInInteger: 60000, stock: 9, quantity: 2 }]));
    deliveryApi.config.mockReset().mockResolvedValue({ wards });
    deliveryApi.estimate.mockReset().mockImplementation(async (name) => {
      const { fee } = wards.find((ward) => ward.name === name);
      return { deliveryPrice: fee ?? 0, isPending: fee === null, quote: `signed ${name}` };
    });
  });

  it("asks for the fee as soon as a ward is picked", async () => {
    await open();
    expect(orderLink()).toBeNull();
    expect(screen.getByText("Chọn phường / xã nhận hàng để biết phí giao.")).toBeInTheDocument();
    type("ben thanh");
    fireEvent.click(await screen.findByRole("option", { name: /Phường Bến Thành/ }));
    expect(latest).toMatchObject({ ward: "Phường Bến Thành", district: "", city: "TP. Hồ Chí Minh", address: "12 Lê Lợi" });
    expect(field()).toHaveValue("Phường Bến Thành");
    expect(await screen.findByText("153.000 VNĐ")).toBeInTheDocument();
    expect(orderLink()).toBeInTheDocument();
  });

  it("works with the keyboard alone", async () => {
    await open();
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(await screen.findAllByRole("option")).toHaveLength(4);
    type("q1");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    const second = screen.getAllByRole("option")[1];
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

  it("lets a far ward order without a fee", async () => {
    await open({ ward: "Xã Củ Chi" });
    expect(await screen.findByText(/shop sẽ gọi báo phí giao/)).toBeInTheDocument();
    expect(screen.getByText("Chưa gồm phí giao hàng")).toBeInTheDocument();
    expect(screen.getAllByText("120.000 VNĐ").length).toBeGreaterThan(0);
    expect(orderLink()).toBeInTheDocument();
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
    expect(orderLink()).toBeNull();
    fireEvent.change(screen.getByLabelText("Số điện thoại"), { target: { value: "090 000 0001" } });
    expect(orderLink()).toBeInTheDocument();
  });

  it("can try again when the shop does not answer", async () => {
    deliveryApi.estimate.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    await open({ ward: "Phường Sài Gòn" });
    expect(await screen.findByText(/Không thể tính phí/)).toBeInTheDocument();
    expect(orderLink()).toBeNull();
    fireEvent.click(within(screen.getByText(/Không thể tính phí/)).getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("147.000 VNĐ")).toBeInTheDocument();
  });

  it("can load the list again", async () => {
    deliveryApi.config.mockReset().mockImplementationOnce(() => Promise.reject(new Error("offline"))).mockResolvedValue({ wards });
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    await waitFor(() => expect(screen.queryByText(/Không tải được danh sách/)).toBeNull());
    fireEvent.click(field());
    expect(await screen.findAllByRole("option")).toHaveLength(4);
  });
});

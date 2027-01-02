import { useState } from "react";
import axios from "axios";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EstimatedTransferFee from "../cartCheckout/estimatedTransferFee.component";
import OrderSummary from "../cartCheckout/orderSummary.component";
import OrderItem from "../orderHistory/orderItem.component";
import OrderProgress from "../orderHistory/orderProgress.component";
import ScheduleNotice from "./schedule-notice.component";
import AdminSchedulePage from "../../pages/adminSchedule.page";
import { CartProvider } from "../../context/cart.context";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { refreshSchedule } from "../../hooks/useSchedule.hook";
import { deliveryApi } from "../../services/delivery.api";
import { bookedSlot, bookedText, dayText, weekPlace } from "../../utils/schedule/days";

vi.mock("axios");
vi.mock("../../services/delivery.api", () => ({ deliveryApi: { config: vi.fn(), estimate: vi.fn(), schedule: vi.fn(), scheduleSettings: vi.fn(), saveScheduleSettings: vi.fn() } }));

const PARTS = [{ key: "morning", from: 8, until: 12 }, { key: "afternoon", from: 13, until: 17 }];
const ALL = PARTS.map(({ key }) => key);
const neutral = { today: "2027-02-01", enabled: false, parts: [], days: [], closed: [], reopensOn: null, lastOrder: null, notice: null };
const open = {
  ...neutral, enabled: true, parts: PARTS,
  days: [
    { day: "2027-02-01", reason: null, parts: ["afternoon"] }, { day: "2027-02-02", reason: null, parts: ALL }, { day: "2027-02-03", reason: null, parts: ALL },
    { day: "2027-02-04", reason: null, parts: ALL }, { day: "2027-02-05", reason: "OFF", parts: [] }, { day: "2027-02-06", reason: "OFF", parts: [] },
  ],
  closed: [{ from: "2027-02-05", to: "2027-02-10", isNear: true }],
};
const lastOrder = { day: "2027-01-28", tet: "2027-02-06", isPast: false, isNear: true };
const fast = { deliveryPrice: 33000, isPending: false, by: "GRAB", grams: null, quote: "fast" };
const slow = { deliveryPrice: 22000, isPending: false, by: "GRAB_4H", grams: null, quote: "slow", open: true, isDayOff: false, from: 8, until: 14 };
const product = { _id: "p1", name: "Chai nhỏ", priceInInteger: 60000, stock: 9 };

const page = (children, path = "/vi") => render(<MemoryRouter initialEntries={[path]}><LocaleProvider>{children}</LocaleProvider></MemoryRouter>);
const Shop = ({ start }) => {
  const [userInfor, setUserInfor] = useState({ receipentName: "Khách", phoneNumber: "0900000001", address: "12 Lê Lợi", ward: "Phường Bến Thành", ...start });
  return <UserContext.Provider value={{ userInfor, setUserInfor, isLoggedIn: false }}><CartProvider><EstimatedTransferFee /><OrderSummary /></CartProvider></UserContext.Provider>;
};
const checkout = async (start) => {
  page(<Shop start={start} />, "/vi/cartCheckout");
  await waitFor(() => expect(orderButton()).toBeEnabled());
};
const orderButton = () => screen.getByRole("button", { name: "Tiến hành đặt hàng" });
const radio = (name) => screen.getByRole("radio", { name });
const sent = () => axios.post.mock.calls.at(-1)[1].order;

beforeEach(() => {
  localStorage.setItem("cart_items", JSON.stringify([{ ...product, quantity: 2 }]));
  deliveryApi.config.mockReset().mockResolvedValue({ wards: [{ name: "Phường Bến Thành", old: "", district: "Quận 1", km: 6, fee: 33000 }], provinces: [{ name: "TP. Hồ Chí Minh", old: "" }, { name: "Hà Nội", old: "" }] });
  deliveryApi.estimate.mockReset().mockImplementation(async ({ city }) => (city === "Hà Nội" ? { ...fast, by: "GHN", grams: 500, quote: "ghn" } : { ...fast, slow }));
  deliveryApi.schedule.mockReset().mockResolvedValue(open);
  axios.get.mockReset().mockResolvedValue({ data: product });
  axios.post.mockReset().mockResolvedValue({ data: { trackingKey: "abcdefghij_-1234" } });
});

describe("the words for a day", () => {
  const t = (key) => ({ dayAndPart: "{day}, {part} ({hours})", dayHours: "{from}h đến {until}h", dayPart_morning: "Buổi sáng" })[key];
  it("names it in both languages, whatever the visitor's clock", () => {
    expect([dayText("2027-02-04", "vi"), dayText("2027-02-04", "en"), dayText("2027-02-07", "vi")]).toEqual(["Thứ Năm 4/2", "Thursday 4 February", "Chủ Nhật 7/2"]);
    expect([weekPlace("2027-02-01"), weekPlace("2027-02-07")]).toEqual([0, 6]);
    expect(bookedText({ day: "2027-02-04", part: "morning", from: 8, until: 12 }, t, "vi")).toBe("Thứ Năm 4/2, buổi sáng (8h đến 12h)");
  });
  it("only makes a slot of a day and a part that are open", () => {
    expect(bookedSlot(open, { day: "2027-02-04", part: "morning" })).toEqual({ day: "2027-02-04", part: "morning", from: 8, until: 12 });
    for (const wrong of [null, { day: "", part: "" }, { day: "2027-02-01", part: "morning" }, { day: "2027-02-05", part: "morning" }, { day: "2027-02-04", part: "evening" }]) expect(bookedSlot(open, wrong)).toBeNull();
    expect(bookedSlot(null, { day: "2027-02-04", part: "morning" })).toBeNull();
  });
});

describe("the day at checkout", () => {
  it("does not appear before the owner has opened it, or with an older server", async () => {
    for (const answer of [() => Promise.resolve(neutral), () => Promise.resolve("<html>"), () => Promise.reject(new Error("404"))]) {
      deliveryApi.schedule.mockImplementation(answer);
      await act(refreshSchedule);
      const { unmount } = page(<Shop />, "/vi/cartCheckout");
      await waitFor(() => expect(orderButton()).toBeEnabled());
      expect(screen.queryByText("Khi nào giao?")).toBeNull();
      expect(radio(/Giao trong 4 tiếng/)).toBeEnabled();
      unmount();
    }
  });

  it("is as soon as possible unless the buyer asks for another", async () => {
    await checkout();
    expect(await screen.findByRole("radio", { name: /Giao sớm nhất/ })).toBeChecked();
    expect(radio(/Giao trong 4 tiếng/)).toBeEnabled();
    fireEvent.click(orderButton());
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    expect(sent().deliveryDay).toBeUndefined();
  });

  it("sends the chosen day and part, at the price of the fast delivery", async () => {
    await checkout();
    fireEvent.click(radio(/Giao trong 4 tiếng/));
    expect(screen.getByText("142.000 VNĐ")).toBeInTheDocument();
    fireEvent.click(radio(/Chọn ngày giao/));
    expect(screen.queryByRole("radio", { name: /Giao trong 4 tiếng/ })).toBeNull();
    expect(screen.getByText("153.000 VNĐ")).toBeInTheDocument();
    expect(orderButton()).toBeDisabled();
    expect(screen.getByText("Chọn ngày và buổi giao hàng.")).toBeInTheDocument();
    fireEvent.click(radio("Thứ Năm 4/2"));
    expect(orderButton()).toBeDisabled();
    fireEvent.click(radio(/Buổi sáng/));
    expect(screen.getByText("Thứ Năm 4/2, buổi sáng (8h đến 12h)")).toBeInTheDocument();
    fireEvent.click(orderButton());
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    expect(sent()).toMatchObject({ deliveryQuote: "fast", total: (153000).toLocaleString(), deliveryDay: { day: "2027-02-04", part: "morning", from: 8, until: 12 } });
  });

  it("goes back to the 4-hour choice together with as soon as possible", async () => {
    await checkout();
    fireEvent.click(radio(/Giao trong 4 tiếng/));
    fireEvent.click(radio(/Chọn ngày giao/));
    fireEvent.click(radio(/Giao sớm nhất/));
    expect(radio(/Giao trong 4 tiếng/)).toBeChecked();
    expect(screen.getByText("142.000 VNĐ")).toBeInTheDocument();
  });

  it("does not offer days off or parts that have begun, and says why", async () => {
    await checkout();
    fireEvent.click(radio(/Chọn ngày giao/));
    expect(radio("Thứ Sáu 5/2, shop nghỉ")).toBeDisabled();
    expect(screen.getByText("Shop nghỉ từ Thứ Sáu 5/2 đến hết Thứ Tư 10/2.")).toBeInTheDocument();
    fireEvent.click(radio("Thứ Hai 1/2")); // only the afternoon is left, so it is chosen too
    expect(radio(/Buổi sáng.*Đã qua giờ/)).toBeDisabled();
    expect(radio(/Buổi chiều/)).toBeChecked();
    expect(orderButton()).toBeEnabled();
  });

  it("says when today is over", async () => {
    deliveryApi.schedule.mockResolvedValue({ ...open, days: [{ day: "2027-02-01", reason: "LATE", parts: [] }, ...open.days.slice(1)] });
    await checkout();
    fireEvent.click(radio(/Chọn ngày giao/));
    expect(radio("Thứ Hai 1/2, hết giờ hẹn")).toBeDisabled();
    expect(screen.getByText("Hôm nay đã hết giờ hẹn.")).toBeInTheDocument();
  });

  it("asks again for the days when the shop has changed them in the meantime", async () => {
    await checkout();
    fireEvent.click(radio(/Chọn ngày giao/));
    fireEvent.click(radio("Thứ Năm 4/2"));
    fireEvent.click(radio(/Buổi sáng/));
    const days = open.days.map((one) => (one.day === "2027-02-04" ? { ...one, reason: "OFF", parts: [] } : one));
    deliveryApi.schedule.mockResolvedValue({ ...open, days, closed: [{ from: "2027-02-04", to: "2027-02-10", isNear: true }] });
    axios.post.mockRejectedValue({ response: { status: 409, data: { errorMessage: "Shop nghỉ Thứ Năm 4/2. Vui lòng chọn ngày khác." } } });
    fireEvent.click(orderButton());
    expect(await screen.findByText("Shop nghỉ Thứ Năm 4/2. Vui lòng chọn ngày khác.")).toBeInTheDocument();
    expect(await screen.findByRole("radio", { name: "Thứ Năm 4/2, shop nghỉ" })).toBeDisabled();
    expect(screen.getByText(/bạn chọn lại giúp shop/)).toBeInTheDocument();
    expect(orderButton()).toBeDisabled();
    fireEvent.click(radio("Thứ Tư 3/2"));
    expect(screen.queryByText(/Vui lòng chọn ngày khác/)).toBeNull();
    expect(radio(/Buổi sáng/)).toBeChecked();
    expect(orderButton()).toBeEnabled();
  });

  it("asks again when the buyer comes back to the page", async () => {
    await checkout();
    const before = deliveryApi.schedule.mock.calls.length;
    fireEvent(document, new Event("visibilitychange"));
    await waitFor(() => expect(deliveryApi.schedule.mock.calls.length).toBe(before + 1));
  });

  it("promises no day with GHN, only an estimate for Tết", async () => {
    deliveryApi.schedule.mockResolvedValue({ ...open, lastOrder });
    await checkout();
    fireEvent.click(radio(/Chọn ngày giao/));
    fireEvent.click(radio("Thứ Năm 4/2"));
    fireEvent.click(radio(/Buổi sáng/));
    fireEvent.change(screen.getByLabelText("Tỉnh / thành phố"), { target: { value: "Hà Nội" } });
    fireEvent.change(screen.getByLabelText("Phường / xã"), { target: { value: "Cầu Giấy" } });
    expect(await screen.findByText(/Đặt muộn nhất Thứ Năm 28\/1 để hàng kịp tới trước Tết \(6\/2\)\. Đây là ước tính/)).toBeInTheDocument();
    expect(screen.queryByText("Khi nào giao?")).toBeNull();
    await waitFor(() => expect(orderButton()).toBeEnabled());
    fireEvent.click(orderButton());
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    expect(sent().deliveryDay).toBeUndefined();
  });

  it("says from when orders go out again on a day off, even without days to choose", async () => {
    deliveryApi.schedule.mockResolvedValue({ ...neutral, reopensOn: "2027-02-11" });
    deliveryApi.estimate.mockResolvedValue({ ...fast, slow: { ...slow, open: false, isDayOff: true } });
    await checkout();
    expect(await screen.findByText(/được giao từ Thứ Năm 11\/2/)).toBeInTheDocument();
    expect(radio(/chưa nhận giao 4 tiếng/)).toBeDisabled();
  });
});

describe("the notice", () => {
  const show = async (answer, path) => {
    deliveryApi.schedule.mockResolvedValue(answer);
    await act(refreshSchedule);
    return page(<ScheduleNotice />, path).container;
  };
  it("is empty without the owner's settings, or while nothing is near", async () => {
    expect(await show(neutral)).toBeEmptyDOMElement();
    expect(await show({ ...open, closed: [{ ...open.closed[0], isNear: false }], lastOrder: { ...lastOrder, isNear: false } })).toBeEmptyDOMElement();
  });
  it("has the owner's words, the days off and the last order day", async () => {
    const container = await show({ ...open, lastOrder, notice: { vi: "Giao tới hết 29 Tết", en: "Until the 29th" } });
    expect([...container.querySelectorAll("p")].map((line) => line.textContent)).toEqual([
      "Giao tới hết 29 Tết", "Shop nghỉ từ Thứ Sáu 5/2 đến hết Thứ Tư 10/2.", "Gửi đi tỉnh: đặt muộn nhất Thứ Năm 28/1 để kịp tới trước Tết (ước tính).",
    ]);
    const english = await show({ ...open, closed: [{ from: "2027-02-05", to: "2027-02-05", isNear: true }], notice: { vi: "a", en: "Until the 29th" } }, "/en");
    expect([...english.querySelectorAll("p")].map((line) => line.textContent)).toEqual(["Until the 29th", "The shop is closed on Friday 5 February."]);
  });
});

describe("the day on an order", () => {
  const order = { _id: "64b000000000000000abc123", createdAt: "2027-02-01T03:00:00Z", status: "CREATED", items: [], total: "153.000", shippingMethod: "GRAB", phone: "090****001" };
  const deliveryDay = { day: "2027-02-04", part: "morning", from: 8, until: 12 };
  it("is on the tracking page and in the lists, and older orders have none", () => {
    page(<><OrderProgress order={{ ...order, deliveryDay }} /><OrderItem orderItem={{ ...order, deliveryDay }} /></>);
    expect(screen.getAllByText("Thứ Năm 4/2, buổi sáng (8h đến 12h)")).toHaveLength(2);
    expect(screen.getByText("Hẹn 4/2")).toBeInTheDocument();
  });
  it("is missing from older orders", () => {
    page(<><OrderProgress order={{ ...order, deliveryDay: null }} /><OrderItem orderItem={order} /></>);
    expect(screen.queryByText(/Hẹn/)).toBeNull();
  });
});

describe("AdminSchedulePage", () => {
  const settings = {
    enabled: false, daysAhead: 14, closed: [], lastOrderDay: "", notice: { vi: "", en: "", until: "" },
    parts: [{ key: "morning", on: true, from: 8, until: 12 }, { key: "afternoon", on: true, from: 13, until: 17 }, { key: "evening", on: true, from: 18, until: 21 }],
  };
  const saved = () => deliveryApi.saveScheduleSettings.mock.calls.at(-1)[0];
  const save = () => fireEvent.submit(document.querySelector("form"));
  beforeEach(async () => {
    deliveryApi.scheduleSettings.mockReset().mockResolvedValue(settings);
    deliveryApi.saveScheduleSettings.mockReset().mockImplementation(async (body) => body);
    page(<AdminSchedulePage />);
    await screen.findByText("Ngày shop nghỉ");
  });

  it("starts neutral and saves what the owner sets", async () => {
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(screen.queryByLabelText("Hẹn trước được bao nhiêu ngày")).toBeNull();
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.change(screen.getByLabelText("Hẹn trước được bao nhiêu ngày"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Buổi tối" }));
    fireEvent.change(within(screen.getByRole("group", { name: "Buổi sáng" })).getByLabelText("Từ (giờ)"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm đợt nghỉ" }));
    fireEvent.change(screen.getByLabelText("Nghỉ từ ngày"), { target: { value: "2027-02-05" } });
    expect(screen.getByLabelText("Đến hết ngày")).toHaveValue("2027-02-05");
    fireEvent.change(screen.getByLabelText("Đến hết ngày"), { target: { value: "2027-02-10" } });
    fireEvent.change(screen.getByLabelText("Ngày đặt cuối cho đơn gửi GHN"), { target: { value: "2027-01-28" } });
    fireEvent.change(screen.getByLabelText("Tiếng Việt"), { target: { value: "Giao tới 29 Tết" } });
    fireEvent.change(screen.getByLabelText("Hiện đến hết ngày"), { target: { value: "2027-02-04" } });
    save();
    expect(await screen.findByText("Đã lưu.")).toBeInTheDocument();
    expect(saved()).toEqual({
      enabled: true, daysAhead: 30, closed: [{ from: "2027-02-05", to: "2027-02-10" }], lastOrderDay: "2027-01-28", notice: { vi: "Giao tới 29 Tết", en: "", until: "2027-02-04" },
      parts: [{ key: "morning", on: true, from: 9, until: 12 }, { key: "afternoon", on: true, from: 13, until: 17 }, { key: "evening", on: false, from: 18, until: 21 }],
    });
  });

  it("removes the right days off", async () => {
    const add = () => fireEvent.click(screen.getByRole("button", { name: "Thêm đợt nghỉ" }));
    add();
    add();
    const first = screen.getAllByLabelText("Nghỉ từ ngày");
    fireEvent.change(first[0], { target: { value: "2027-02-05" } });
    fireEvent.change(first[1], { target: { value: "2027-04-30" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Xóa đợt nghỉ" })[0]);
    save();
    await screen.findByText("Đã lưu.");
    expect(saved().closed).toEqual([{ from: "2027-04-30", to: "2027-04-30" }]);
  });

  it("shows the server's reason when saving is refused", async () => {
    deliveryApi.saveScheduleSettings.mockRejectedValue({ response: { data: { errorMessage: "Ngày đặt cuối phải nằm trong 60 ngày trước Tết." } } });
    save();
    expect(await screen.findByText("Ngày đặt cuối phải nằm trong 60 ngày trước Tết.")).toBeInTheDocument();
  });
});

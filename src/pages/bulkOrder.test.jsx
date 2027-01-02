import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BulkOrderPage from "./bulkOrder.page";
import { LocaleProvider } from "../context/locale.context";
import { UserContext } from "../context/user.context";
import { offersApi } from "../services/offers.api";

vi.mock("../services/offers.api", () => ({ offersApi: { sendBulk: vi.fn() } }));

const open = (userInfor = {}) => render(<MemoryRouter initialEntries={["/vi"]}><LocaleProvider><UserContext.Provider value={{ userInfor }}><BulkOrderPage /></UserContext.Provider></LocaleProvider></MemoryRouter>);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const send = () => fireEvent.submit(document.querySelector("form"));

describe("BulkOrderPage", () => {
  beforeEach(() => offersApi.sendBulk.mockReset().mockResolvedValue({ ok: true }));

  it("sends how many, when and whom to call, then says what happens next", async () => {
    open();
    expect(screen.getByText(/Chỉ bán cho người từ 18 tuổi/)).toBeInTheDocument();
    type("Số chai", "60");
    type("Ngày cần hàng", "2027-01-25");
    type("Tên của bạn hoặc công ty", "Công ty An");
    type("Số điện thoại", "0900000001");
    send();
    expect(await screen.findByText("Shop sẽ gọi số 0900000001 để báo giá và hẹn giao.")).toBeInTheDocument();
    expect(offersApi.sendBulk).toHaveBeenCalledWith({ quantity: 60, day: "2027-01-25", name: "Công ty An", phone: "0900000001", note: "" });
  });

  it("fills in what the shop knows", () => {
    open({ receipentName: "An", phoneNumber: 900000001 });
    expect(screen.getByLabelText("Tên của bạn hoặc công ty")).toHaveValue("An");
    expect(screen.getByLabelText("Số điện thoại")).toHaveValue("0900000001");
  });

  it("keeps the words and says why it was not sent", async () => {
    offersApi.sendBulk.mockImplementationOnce(() => Promise.reject({ response: { data: { errorMessage: "Bạn đã gửi nhiều lần." } } })).mockImplementationOnce(() => Promise.reject(new Error("offline")));
    open({ receipentName: "An" });
    type("Số chai", "60");
    send();
    expect(await screen.findByText("Bạn đã gửi nhiều lần.")).toBeInTheDocument();
    expect(screen.getByLabelText("Số chai")).toHaveValue(60);
    send();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Chưa gửi được."));
  });
});

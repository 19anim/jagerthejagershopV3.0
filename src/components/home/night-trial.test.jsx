import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import NightTrial from "./night-trial.component";
import { LocaleProvider } from "../../context/locale.context";
import { VISITORS } from "../../utils/night/engine";

const open = (props) =>
  render(
    <MemoryRouter initialEntries={["/vi"]}>
      <LocaleProvider><NightTrial {...props} /></LocaleProvider>
    </MemoryRouter>
  );
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));

describe("NightTrial", () => {
  it("counts right answers and leads to the real game", () => {
    open({ firstTicket: { score: 500 } });
    expect(screen.queryByRole("link")).toBeNull();
    click("Bán");
    expect(screen.getByRole("status")).toHaveTextContent("Khách thật. Bán được một chai.");
    click("Khách tiếp theo");
    click("Sập cửa");
    click("Khách tiếp theo");
    click("Bán"); // lets the creature in
    expect(screen.getByRole("status")).toHaveTextContent("Nó vào được rồi.");
    click("Xem kết quả");
    expect(screen.getByRole("status")).toHaveTextContent("Đúng 2 trên 3 lượt.");
    expect(screen.getByRole("status")).toHaveTextContent("đủ 500 điểm là có vé đầu tiên");
    expect(screen.getByRole("link", { name: "Chơi ngay" })).toHaveAttribute("href", "/vi/game");
  });

  it("promises no ticket while the shop gives no codes", () => {
    open({ firstTicket: null });
    ["Sập cửa", "Khách tiếp theo", "Bán", "Khách tiếp theo", "Sập cửa", "Xem kết quả"].forEach(click);
    expect(screen.getByRole("status")).toHaveTextContent(`Đúng 1 trên 3 lượt. Ca thật có ${VISITORS} lượt khách`);
    expect(screen.getByRole("status")).not.toHaveTextContent("vé");
  });
});

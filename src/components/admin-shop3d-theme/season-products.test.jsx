import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SeasonProducts from "./season-products.component";
import { LocaleProvider } from "../../context/locale.context";
import { settingsApi } from "../../services/settings.api";

vi.mock("../../services/settings.api", () => ({ settingsApi: { getShop3dTheme: vi.fn(), setSeasonProducts: vi.fn() } }));
const mocks = vi.hoisted(() => ({ products: [] }));
vi.mock("../../hooks/useProducts.hook", () => ({ useProducts: () => ({ products: mocks.products, isLoading: false }) }));

const bottles = Array.from({ length: 7 }, (_, i) => ({ _id: `b${i}`, name: `Chai ${i}`, shop3dModel: "bottle-700ml.glb", stock: i, image: "" }));
mocks.products = [...bottles, { _id: "zippo", name: "Zippo", shop3dModel: "", stock: 5, image: "" }];

const open = async (season = "tet") => {
  render(<MemoryRouter initialEntries={["/vi"]}><LocaleProvider><SeasonProducts /></LocaleProvider></MemoryRouter>);
  fireEvent.change(screen.getByLabelText("Mùa"), { target: { value: season } });
  await waitFor(() => expect(screen.getByLabelText("Chai 1")).toBeEnabled());
};
const box = (name) => screen.getByLabelText(name);
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu" }));

describe("SeasonProducts", () => {
  beforeEach(() => {
    vi.mocked(settingsApi.getShop3dTheme).mockReset().mockResolvedValue({ seasonProducts: { tet: ["b1", "deleted"] } });
    vi.mocked(settingsApi.setSeasonProducts).mockReset().mockResolvedValue({});
  });

  it("lists only products with a 3D bottle, ticked as saved", async () => {
    await open();
    expect(screen.queryByLabelText("Zippo")).toBeNull();
    expect(box("Chai 1")).toBeChecked();
    expect(box("Chai 2")).not.toBeChecked();
  });

  it("saves the ticked products for that season, without deleted ones", async () => {
    await open();
    fireEvent.click(box("Chai 3"));
    save();
    expect(settingsApi.setSeasonProducts).toHaveBeenCalledWith("tet", ["b1", "b3"]);
    expect(await screen.findByText("Đã lưu sản phẩm của mùa này.")).toBeInTheDocument();
  });

  it("keeps each season's list apart", async () => {
    await open("christmas");
    expect(box("Chai 1")).not.toBeChecked();
    fireEvent.click(box("Chai 4"));
    save();
    expect(settingsApi.setSeasonProducts).toHaveBeenCalledWith("christmas", ["b4"]);
  });

  it("stops at six", async () => {
    await open();
    ["Chai 2", "Chai 3", "Chai 4", "Chai 5", "Chai 6"].forEach((name) => fireEvent.click(box(name)));
    expect(box(/^Chai 0/)).toBeDisabled();
    fireEvent.click(box("Chai 6"));
    expect(box(/^Chai 0/)).toBeEnabled();
  });

  it("keeps the ticks and says so when saving fails", async () => {
    vi.mocked(settingsApi.setSeasonProducts).mockImplementation(() => Promise.reject(new Error("403")));
    await open();
    fireEvent.click(box("Chai 2"));
    save();
    expect(await screen.findByText("Không lưu được sản phẩm của mùa này.")).toBeInTheDocument();
    expect(box("Chai 2")).toBeChecked();
  });

  it("does not let the admin save over a list that could not be loaded", async () => {
    vi.mocked(settingsApi.getShop3dTheme).mockImplementation(() => Promise.reject(new Error("500")));
    render(<MemoryRouter initialEntries={["/vi"]}><LocaleProvider><SeasonProducts /></LocaleProvider></MemoryRouter>);
    expect(await screen.findByText("Không tải được danh sách đã lưu.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lưu" })).toBeDisabled();
  });
});

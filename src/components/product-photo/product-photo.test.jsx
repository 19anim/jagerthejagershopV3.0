import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ProductPhoto from "./product-photo.component";
import { LocaleProvider } from "../../context/locale.context";

const ui = (props) => (
  <MemoryRouter initialEntries={["/vi"]}><LocaleProvider><ProductPhoto alt="Chai 700ml" {...props} /></LocaleProvider></MemoryRouter>
);

describe("ProductPhoto", () => {
  it("shows the photo", () => {
    render(ui({ image: "https://example.com/a.jpg" }));
    expect(screen.getByAltText("Chai 700ml")).toHaveAttribute("src", "https://example.com/a.jpg");
  });

  it("says the photo is coming when it is missing", () => {
    render(ui({ image: "" }));
    expect(screen.getByText("Ảnh đang cập nhật")).toBeInTheDocument();
  });

  it("replaces a broken photo, and tries again when the photo changes", () => {
    const { rerender } = render(ui({ image: "https://example.com/broken.jpg" }));
    fireEvent.error(screen.getByAltText("Chai 700ml"));
    expect(screen.getByText("Ảnh đang cập nhật")).toBeInTheDocument();
    rerender(ui({ image: "https://example.com/new.jpg" }));
    expect(screen.getByAltText("Chai 700ml")).toHaveAttribute("src", "https://example.com/new.jpg");
  });

  it("uses the given fallback", () => {
    render(ui({ image: "", fallback: <b>icon</b> }));
    expect(screen.getByText("icon")).toBeInTheDocument();
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Menu from "./menu.component";

const open = () => {
  render(<><Menu label="Quản trị"><a href="#orders">Đơn hàng</a></Menu><p>Bên ngoài</p></>);
  const button = screen.getByRole("button", { name: "Quản trị" });
  fireEvent.click(button);
  return button;
};

describe("Menu", () => {
  it("opens on click and closes when a link is chosen", () => {
    const button = open();
    expect(button).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByText("Đơn hàng"));
    expect(screen.queryByText("Đơn hàng")).not.toBeInTheDocument();
  });

  it("closes on Escape and gives the focus back", () => {
    const button = open();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes when pressing outside, not inside", () => {
    open();
    fireEvent.pointerDown(screen.getByText("Đơn hàng"));
    expect(screen.getByText("Đơn hàng")).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByText("Bên ngoài"));
    expect(screen.queryByText("Đơn hàng")).not.toBeInTheDocument();
  });
});

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeaderDecor, HeroDecor } from "./season-decor.component";
import { THEMES } from "../../utils/shop3d/themes";

const hero = (theme, day = "2027-02-01") =>
  render(<HeroDecor theme={theme} now={new Date(`${day}T12:00:00+07:00`)} />).container;

describe("season decor", () => {
  it("shows the goat for Tết 2027", () => {
    expect(hero("tet").querySelector(".season-mascot")).toHaveAttribute("data-animal", "goat");
  });

  it("keeps the tree and lanterns but no mascot in a year without art", () => {
    const container = hero("tet", "2028-01-20");
    expect(container.querySelector(".season-mascot")).toBeNull();
    expect(container.querySelector(".season-mai")).not.toBeNull();
    expect(container.querySelectorAll(".season-lantern")).toHaveLength(2);
  });

  it("hangs garlands at Christmas, with no Tết art", () => {
    const container = hero("christmas");
    expect(container.querySelectorAll(".season-garland")).toHaveLength(2);
    expect(container.querySelector(".season-mai")).toBeNull();
  });

  it("shows the moon at Mid-Autumn and pumpkins at Halloween", () => {
    expect(hero("midautumn").querySelector(".season-moon")).not.toBeNull();
    expect(hero("halloween").querySelectorAll(".season-pumpkin")).toHaveLength(2);
  });

  it.each(THEMES)("decorates the catalogue header for %s", (theme) => {
    expect(render(<HeaderDecor theme={theme} />).container.querySelector("img")).toHaveClass(`season-corner-${theme}`);
  });

  it("draws nothing without a season", () => {
    expect(hero(null)).toBeEmptyDOMElement();
    expect(render(<HeaderDecor theme={null} />).container).toBeEmptyDOMElement();
  });

  it("is hidden from screen readers", () => {
    expect(hero("tet").firstChild).toHaveAttribute("aria-hidden", "true");
  });
});

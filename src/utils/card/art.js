// The pictures of the cards by design. They are rendered from the models of the lion game.
const files = import.meta.glob("../../assets/thiep/*.webp", { query: "?url", import: "default", eager: true });
const of = (name) => files[`../../assets/thiep/${name}.webp`];

export const SEAL = of("bong-mai");
export const artOf = (design) => ({ envelope: of(`bao-${design}`), flap: of(`nap-${design}`), paper: of(`thiep-${design}`) });
export const viewOf = (design, night) => {
  const hour = night ? "dem" : "ngay";
  return { wide: of(`canh-${design}-${hour}-ngang`), tall: of(`canh-${design}-${hour}-doc`) };
};
export const INKS = { mai: "#ffe2a0", song: "#ffe2a0", lan: "#8a0f0c" };

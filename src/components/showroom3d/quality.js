// Two quality tiers. Picked once from the device (or ?quality=), and dropped to
// "low" by the performance monitor if the frame rate sags; never raised mid-visit.
export const QUALITY = {
  high: { tier: "high", dpr: [1, 1.75], shadowMapSize: 2048, reflections: true, softShadows: true, realGlass: true, frost: true, intro: true, fillLights: true, foliage: 1 },
  low: { tier: "low", dpr: [1, 1.25], shadowMapSize: 1024, reflections: false, softShadows: false, realGlass: false, frost: false, intro: false, fillLights: false, foliage: 0.4 },
};

export const detectTier = (env) => {
  if (!env) return "high";
  const forced = new URLSearchParams(env.location?.search || "").get("quality");
  if (forced === "low" || forced === "high") return forced;
  if (env.matchMedia?.("(pointer: coarse)")?.matches) return "low";
  const memory = env.navigator?.deviceMemory;
  if (typeof memory === "number" && memory <= 4) return "low";
  return "high";
};

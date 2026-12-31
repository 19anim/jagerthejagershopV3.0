import { THEMES } from "../shop3d/themes";

// What the shop can choose as its mini game: the running game in one of its seasons, the night shift, or
// the lion dance for Lunar New Year.
export const NIGHT = "night";
export const LION = "lion";
export const GAMES = [LION, NIGHT, ...THEMES];

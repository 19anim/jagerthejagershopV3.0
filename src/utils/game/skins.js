// What the running game looks like in each season. The rules in engine.js are the same for all.
import bauble from "../../assets/game/bauble.webp";
import bench from "../../assets/game/bench.webp";
import blossom from "../../assets/game/blossom.webp";
import candy from "../../assets/game/candy.webp";
import candycane from "../../assets/game/candycane.webp";
import chung from "../../assets/game/chung.webp";
import drum from "../../assets/game/drum.webp";
import envelope from "../../assets/game/envelope.webp";
import fan from "../../assets/game/fan.webp";
import fence from "../../assets/game/fence.webp";
import firecracker from "../../assets/game/firecracker.webp";
import firtree from "../../assets/game/firtree.webp";
import ghost from "../../assets/game/ghost.webp";
import gift from "../../assets/game/gift.webp";
import gingerbread from "../../assets/game/gingerbread.webp";
import goldstar from "../../assets/game/goldstar.webp";
import jack from "../../assets/game/jack.webp";
import jar from "../../assets/game/jar.webp";
import kumquat from "../../assets/game/kumquat.webp";
import lantern from "../../assets/game/lantern.webp";
import logs from "../../assets/game/logs.webp";
import lotus from "../../assets/game/lotus.webp";
import magnet from "../../assets/game/magnet.webp";
import mooncake from "../../assets/game/mooncake.webp";
import potion from "../../assets/game/potion.webp";
import pottedbamboo from "../../assets/game/pottedbamboo.webp";
import rabbit from "../../assets/game/rabbit.webp";
import sceneChristmas from "../../assets/game/scene-christmas.webp";
import sceneHalloween from "../../assets/game/scene-halloween.webp";
import sceneMidautumn from "../../assets/game/scene-midautumn.webp";
import spider from "../../assets/game/spider.webp";
import starlantern from "../../assets/game/starlantern.webp";
import tomb from "../../assets/game/tomb.webp";
import village from "../../assets/game/village.webp";
import moon from "../../assets/season/full-moon.webp";

// `art`: [picture, drawn height] for every kind in the engine. `skies`: top, middle and bottom colour
// of the sky, one row after another as the run goes on. `tint` dims the houses behind the runner.
export const SKINS = {
  tet: {
    art: {
      low: [jar, 54], tall: [kumquat, 84], wide: [firecracker, 42], hang: [lantern, 90],
      small: [envelope, 48], big: [blossom, 46], magnet: [fan, 60], heart: [chung, 50],
    },
    scene: village,
    skies: [["#12060d", "#3b0d15", "#8a3418"], ["#0b0716", "#2c0d2b", "#7a2230"], ["#130512", "#4a0c1e", "#a8412a"], ["#1a0a1c", "#5a1f2c", "#c06a34"]],
    hills: "#2b0a10",
    tint: "rgb(30 6 12 / 0.34)",
    paving: { base: "#32120d", stones: ["#5b2a1c", "#63301f", "#532518", "#5f2c1d"], edge: ["#c2683a", "#8d4527"] },
    drift: { kind: "petal", colour: "#e88a98" }, // pink, so nobody takes them for a prize
    fireworks: true,
    glow: "255 198 90",
  },
  christmas: {
    art: {
      low: [gift, 56], tall: [firtree, 90], wide: [logs, 46], hang: [bauble, 80],
      small: [candycane, 50], big: [goldstar, 48], magnet: [magnet, 54], heart: [gingerbread, 54],
    },
    scene: sceneChristmas,
    skies: [["#050b18", "#0f2238", "#2f5468"], ["#040814", "#142040", "#3d4a7a"], ["#04100f", "#0d3030", "#2f6f62"], ["#0a0c1e", "#2a2546", "#7a5a72"]],
    hills: "#0c1a2b",
    tint: "rgb(6 14 28 / 0.26)",
    paving: { base: "#26384c", stones: ["#4d6379", "#566d84", "#465b70", "#526980"], edge: ["#eef4fb", "#b9cbdd"] },
    drift: { kind: "snow", colour: "#f4f8ff" },
    glow: "190 226 255",
  },
  midautumn: {
    art: {
      low: [drum, 54], tall: [pottedbamboo, 90], wide: [bench, 48], hang: [starlantern, 98],
      small: [mooncake, 44], big: [lotus, 40], magnet: [fan, 60], heart: [rabbit, 62],
    },
    scene: sceneMidautumn,
    skies: [["#050a1c", "#13204a", "#4a3a5e"], ["#040818", "#101c4a", "#2f4a78"], ["#06101e", "#12344a", "#3f6a70"], ["#0c0a22", "#2c1f52", "#8a4f5c"]],
    hills: "#0d1430",
    tint: "rgb(8 10 34 / 0.24)",
    paving: { base: "#2a1c1c", stones: ["#4f3a34", "#584239", "#47332f", "#533e36"], edge: ["#c79a5a", "#84613a"] },
    drift: { kind: "lantern", colour: "#ffb45a" },
    moon,
    glow: "255 214 130",
  },
  halloween: {
    art: {
      low: [jack, 52], tall: [tomb, 86], wide: [fence, 46], hang: [spider, 84],
      small: [candy, 34], big: [ghost, 52], magnet: [magnet, 54], heart: [potion, 58],
    },
    scene: sceneHalloween,
    skies: [["#0b0618", "#2c1650", "#a84a26"], ["#080512", "#221246", "#5e2f7a"], ["#070a10", "#1c2a3c", "#4a7a4c"], ["#120614", "#4a1438", "#b8562a"]],
    hills: "#1a0f30",
    tint: "rgb(10 4 24 / 0.1)",
    paving: { base: "#1c1526", stones: ["#3b3048", "#443852", "#342a40", "#40344d"], edge: ["#7a6a92", "#51456a"] },
    drift: { kind: "leaf", colour: "#d8702a" },
    moon,
    glow: "255 160 70",
  },
};

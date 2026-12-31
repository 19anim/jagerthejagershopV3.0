// The real bottle of every volume, in millimetres. Pure data: no three.js.
// Heights and widths come from the glassworks (Wiegand-Glas: 100ml, 700ml), retailers' product data and wholesale
// carton sizes; the outlines were traced from the maker's cut-out photos. Shops round depths to 5 mm, so depth and
// wall were set within those limits to hold the volume and to weigh what the real glass does.
//
// size     height with cap, width, depth
// corner   radius of the four upright edges, seen from above
// foot     radius of the rounded bottom edge
// outline  [height, half width] from the shoulder up to the neck; below it the sides are straight
// neck     outer radius of the glass under the cap
// wall, base   thickness of the glass
// fill     height the liquid reaches
// label    [half width, bottom, top]
// cap      kind (see showroom3d/bottle-geometry.js), radius, height
const FORMS = {
  "20ml": {
    size: [85, 33.5, 18], corner: 4, foot: 2.6, neck: 7.2, wall: 2.25, base: 5, fill: 65.5, label: [11.3, 8.2, 56],
    outline: [[56, 16.75], [57.5, 16.7], [58.8, 16.5], [60.2, 16.15], [61.4, 15.65], [62.5, 14.95], [63.5, 14.05], [64.3, 13], [64.9, 11.8], [65.5, 10.55], [66.1, 9.4], [66.9, 8.4], [68, 7.65], [69.3, 7.27], [71, 7.2]],
    cap: { kind: "short", r: 9, h: 11.8 },
  },
  "40ml": {
    size: [100, 44, 22.5], corner: 5.5, foot: 3.5, neck: 9.3, wall: 2.6, base: 6, fill: 79, label: [14, 9.7, 67],
    outline: [[63, 22], [65.4, 21.9], [67.1, 21.65], [68.8, 21.25], [70.3, 20.65], [71.8, 19.85], [73.2, 18.8], [74.3, 17.5], [75.3, 16.05], [76.2, 14.55], [77, 13.1], [77.8, 11.75], [78.9, 10.55], [80.3, 9.75], [82, 9.35], [84, 9.3]],
    cap: { kind: "short", r: 11.2, h: 14.9 },
  },
  "100ml": {
    size: [134, 54, 28.5], corner: 7.5, foot: 3.2, neck: 9.3, wall: 2.7, base: 6.5, fill: 111.8, label: [19.2, 14.8, 96],
    outline: [[95.5, 27], [97.8, 26.8], [99.7, 26.4], [101.7, 25.75], [103.5, 24.85], [105.2, 23.7], [106.6, 22.3], [107.9, 20.65], [109, 18.85], [109.9, 17], [110.8, 15.1], [111.5, 13.3], [112.3, 11.65], [113.5, 10.3], [115.5, 9.45], [117.5, 9.3]],
    cap: { kind: "short", r: 11.3, h: 14.9 },
  },
  "200ml": {
    size: [165, 78, 36], corner: 13.5, foot: 8, neck: 12.8, wall: 3.4, base: 8, fill: 128, label: [25, 14.5, 106.1],
    outline: [[100, 39], [104.5, 38.8], [107.2, 38.2], [109.9, 37.25], [112.4, 35.95], [114.6, 34.25], [116.5, 32.25], [118, 29.95], [119.4, 27.5], [120.5, 24.95], [121.6, 22.4], [122.7, 19.95], [123.8, 17.75], [125.4, 15.65], [127.6, 13.95], [130, 13], [132, 12.8]],
    cap: { kind: "tall", r: 14.6, h: 33.5 },
  },
  "350ml": {
    size: [185, 74, 49], corner: 10, foot: 5, neck: 12.7, wall: 3, base: 8, fill: 141, label: [24.5, 17.9, 120.4],
    outline: [[118, 37], [120.2, 36.9], [123, 36.6], [125.8, 35.9], [128.4, 34.8], [130.8, 33.3], [132.8, 31.4], [134.3, 29.2], [135.6, 26.75], [136.8, 24.2], [138, 21.65], [139.2, 19.2], [140.6, 17], [142.4, 15.05], [144.8, 13.55], [148, 12.7]],
    cap: { kind: "tall", r: 14.7, h: 34.8 },
  },
  "700ml": {
    size: [226, 91.5, 64], corner: 13, foot: 6.5, neck: 12.7, wall: 3.6, base: 10, fill: 177.5, label: [32.7, 21, 156.4],
    outline: [[153.7, 45.75], [157.3, 45.65], [160.7, 45.05], [163.9, 43.85], [166.9, 42.05], [169.5, 39.8], [171.6, 37.1], [173.4, 34.05], [174.8, 30.75], [175.9, 27.4], [177, 24.1], [178.3, 20.95], [179.9, 18.1], [182.1, 15.65], [185, 13.75], [188.8, 12.75], [191, 12.7]],
    cap: { kind: "tall", r: 14.8, h: 35 },
  },
  "1000ml": {
    size: [256, 100, 68], corner: 12, foot: 6.5, neck: 12.6, wall: 3.5, base: 10.5, fill: 204.8, label: [37.9, 24.5, 181.2],
    outline: [[178, 50], [182, 49.85], [185.8, 48.95], [189.4, 47.3], [192.7, 45.05], [195.5, 42.3], [197.8, 39.05], [199.7, 35.5], [201.2, 31.75], [202.5, 28], [203.7, 24.3], [205.2, 20.9], [207.3, 17.85], [210, 15.35], [213.6, 13.5], [218, 12.65], [220, 12.6]],
    cap: { kind: "tall", r: 14.7, h: 35.2 },
  },
  // Manifest has its own litre bottle: squarer shoulders, a heavy clear base and a long black cap.
  "manifest-1000ml": {
    size: [254, 102.5, 69], corner: 10.5, foot: 7.5, neck: 14.4, wall: 3.3, base: 14, fill: 196.5, label: [38, 17, 175],
    outline: [[176, 51.25], [179.4, 51.15], [182.5, 50.6], [185.4, 49.35], [187.9, 47.6], [190.2, 45.5], [192, 43.05], [193.7, 40.35], [195.1, 37.4], [196.3, 34.3], [197.4, 31.15], [198.5, 28], [199.5, 24.9], [200.6, 21.9], [201.8, 19.1], [203.3, 16.8], [205.5, 15.1], [208, 14.4]],
    cap: { kind: "long", r: 15.2, h: 46 },
  },
};

export const formOf = (model) => FORMS[model] || FORMS[model.split("-")[1]];

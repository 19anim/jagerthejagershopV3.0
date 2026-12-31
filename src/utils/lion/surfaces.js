// What the models of the lion dance are made of: the pictures that go with them, and the few things a
// plain material cannot do (clothes in many colours from one sheet, lamps within a sheet, people who move).
import { Color, DoubleSide, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2 } from "three";

const loader = new TextureLoader();
const load = async (url, { picture = false, tiled = false }) => {
  const map = await loader.loadAsync(url);
  map.flipY = false;
  map.anisotropy = 4;
  if (picture) map.colorSpace = SRGBColorSpace;
  if (tiled) map.wrapS = map.wrapT = RepeatWrapping;
  return map;
};

/** { crowd: { colour, relief, tiled } } with addresses -> the same with textures. */
export const loadSheets = async (sheets) => Object.fromEntries(await Promise.all(Object.entries(sheets).map(async ([name, { colour, relief, tiled, lit }]) => [
  name, { lit, map: await load(colour, { picture: true, tiled }), normalMap: relief ? await load(relief, { tiled }) : null },
])));

// The see-through part of a sheet says what a spot is: cloth to dye (1), as painted (0.6), a lamp (0.2).
const readCodes = (shader) => {
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <color_fragment>", `
      float dye = clamp((diffuseColor.a - 0.65) / 0.3, 0.0, 1.0), lamp = clamp((0.5 - diffuseColor.a) / 0.25, 0.0, 1.0);
      diffuseColor.a = 1.0;
      #ifdef USE_COLOR
        diffuseColor.rgb *= mix(vec3(1.0), vColor, dye);
      #endif`)
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * lamp * 2.4;");
};

// People hop to the drum, and what they hold up sways.
const HOP = `
  #include <begin_vertex>
  #ifdef USE_INSTANCING
    float own = fract(sin(float(gl_InstanceID) * 12.9 + 4.1) * 4375.5), beat = time * (4.6 + own * 1.4) + own * 6.3;
    float unit = 1.0 / max(length(instanceMatrix[1].xyz), 0.001);
    transformed.x += sin(beat * 0.5) * _sway * 0.11 * unit;
    transformed.y += (abs(sin(beat)) * 0.07 * own + _sway * 0.03 * sin(beat)) * unit;
    transformed.x += sin(beat * 0.5 + 0.6) * 0.03 * clamp(position.y * length(modelMatrix[1].xyz), 0.0, 2.0) * unit;
  #endif`;

export const crowdMaterial = ({ map, normalMap }, time, low) => {
  const one = new MeshStandardMaterial({ map, normalMap: low ? null : normalMap, normalScale: new Vector2(1, 1), roughness: 0.62, envMapIntensity: 0.5 });
  one.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = `uniform float time;\nattribute float _sway;\n${shader.vertexShader}`.replace("#include <begin_vertex>", HOP);
    readCodes(shader);
  };
  one.customProgramCacheKey = () => "crowd";
  return one;
};

// Things of the fair: lanterns whose silk is dyed (0.1), lamps (0.35), and what the wind moves.
const WIND = `
  #include <begin_vertex>
  #ifdef USE_INSTANCING
    vec4 wAt = modelMatrix * instanceMatrix * vec4(position, 1.0);
    float grow = 1.0 / max(length(instanceMatrix[1].xyz), 0.001);
  #else
    vec4 wAt = modelMatrix * vec4(position, 1.0);
    float grow = 1.0;
  #endif
  float gust = 0.6 + 0.4 * sin(time * 0.7 + wAt.x * 0.21 + wAt.z * 0.13);
  float wave = sin(time * 2.6 + wAt.x * 1.9 + wAt.y * 1.1 + wAt.z * 1.7), flutter = sin(time * 6.1 - position.x * 5.2 + wAt.y * 1.3);
  transformed += vec3(0.05 * wave, 0.012 * wave, 0.06 * wave + 0.05 * flutter) * _sway * gust * grow * STRENGTH;`;
const inTheWind = (one, time, strength, key, more) => {
  one.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = `uniform float time;\nattribute float _sway;\n${shader.vertexShader}`.replace("#include <begin_vertex>", WIND.replace("STRENGTH", strength.toFixed(2)));
    more?.(shader);
  };
  one.customProgramCacheKey = () => key;
  return one;
};
const fairMaterial = ({ map }, time) => inTheWind(new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.55, envMapIntensity: 0.55 }), time, 2.4, "fair", (shader) => {
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <color_fragment>", `
      float silk = clamp((0.22 - diffuseColor.a) / 0.1, 0.0, 1.0), lamp = clamp((0.5 - diffuseColor.a) / 0.12, 0.0, 1.0);
      diffuseColor.a = 1.0;
      #ifdef USE_COLOR
        diffuseColor.rgb *= mix(vec3(1.0), vColor, silk);
      #endif`)
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * lamp * glow;")
    .replace("void main() {", "uniform float glow;\nvoid main() {");
});
// Twigs are cards: cut out, lit softly from both sides, a little light comes through the petals.
const floraMaterial = ({ map }, time) => inTheWind(new MeshLambertMaterial({ map, side: DoubleSide, alphaTest: 0.42 }), time, 1.6, "flora", (shader) => {
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * through;")
    .replace("void main() {", "uniform float through;\nvoid main() {");
});

// Buildings carry their light in their picture (stored 2.5 times darker); only fireworks still brighten them.
const litMaterial = ({ map }, flash) => {
  const one = new MeshBasicMaterial({ map, color: new Color(2.5, 2.5, 2.5), alphaTest: 0.5 });
  one.onBeforeCompile = (shader) => {
    shader.uniforms.flash = flash;
    shader.fragmentShader = `uniform vec3 flash;\n${shader.fragmentShader}`.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= 1.0 + flash;");
  };
  one.customProgramCacheKey = () => "carries its light";
  return one;
};

const withUniform = (one, name, uniform) => {
  const before = one.onBeforeCompile;
  one.onBeforeCompile = (shader) => {
    shader.uniforms[name] = uniform;
    before(shader);
  };
  return one;
};

/** The materials of a model by name, made once: with a sheet when there is one, bright when it is a lamp. */
export const createMaterials = (sheets, { low = false, time = { value: 0 }, flash = { value: new Color(0, 0, 0) }, glow = { value: 1.6 }, through = { value: 0.12 } } = {}) => {
  const made = {};
  const kind = (material) => {
    const { name } = material;
    if (made[name]) return made[name];
    const sheet = sheets[name];
    if (name === "crowd" || name === "extras") made[name] = crowdMaterial(sheet, time, low);
    else if (name === "tet") made[name] = withUniform(fairMaterial(sheet, time), "glow", glow);
    else if (name === "flora") made[name] = withUniform(floraMaterial(sheet, time), "through", through);
    else if (sheet?.lit) made[name] = litMaterial(sheet, flash);
    else if (name === "lit" || name === "silk") made[name] = new MeshBasicMaterial({ vertexColors: true, color: new Color(2, 1.95, 1.9) });
    else {
      made[name] = Object.assign(material.clone(), { envMapIntensity: 0.5, vertexColors: true });
      if (sheet) Object.assign(made[name], { map: sheet.map, normalMap: low ? null : sheet.normalMap });
      if (["petal", "leaf", "cloth"].includes(name)) made[name].side = DoubleSide;
    }
    return made[name];
  };
  kind.dispose = () => Object.values(made).forEach((one) => one.dispose());
  return kind;
};

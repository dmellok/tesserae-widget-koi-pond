// Koi Pond — a full-bleed, top-down generative koi pond for Tesserae.
//
// The pond is deterministic: the seed option fixes its identity (how many koi,
// their varieties and spot patterns, where the lily pads grow), and fish
// positions are smooth functions of wall-clock time. Every refresh the same
// fish have drifted a little further along their wander loops — persistent,
// but alive. Optionally each koi represents a Home Assistant entity: its
// value sets the fish's size, and binary "off" states sink it deeper.

//
// Live movement: when Tesserae shows the dashboard in a browser that stays open
// (live mode, ?live=1) the same pond swims. Positions are the same functions of
// time, the clock simply runs continuously and faster, and each frame moves the
// elements already drawn. Anywhere else the widget is a still, as before.

// Pond-minutes that pass per real second while live. A still pond drifts in
// real time (a koi takes half an hour to wander its loop), which is right for a
// panel that repaints every few minutes and far too slow to watch.
const LIVE_RATE = 0.6;
// One running clock for every pond on the page, kept across re-renders so a
// data refresh (the host re-renders the widget) never makes the koi jump.
let liveClock = null;
function liveMinutes(startMin) {
  if (!liveClock) liveClock = { m0: startMin, t0: performance.now() };
  return liveClock.m0 + ((performance.now() - liveClock.t0) / 1000) * LIVE_RATE;
}

export default function (shadow, ctx) {
  const o = (ctx.cell && ctx.cell.options) || {};
  const data = ctx.data || {};
  const fragment = (ctx.cell && ctx.cell.fragment) || "full";

  // ---------- time (server clock if present, else browser) ----------
  const nowMin = typeof data.now_min === "number" ? data.now_min : Date.now() / 60000;
  const hour = typeof data.hour === "number" ? data.hour : new Date().getHours();

  const SPEEDS = { calm: 0.35, gentle: 1, lively: 2.6 };
  const speed = SPEEDS[o.motion] || SPEEDS.gentle;
  // ctx.live is the host's flag; the window flag covers hosts that have live
  // mode but do not pass it to widgets yet.
  const reducedMotion =
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const live =
    !reducedMotion &&
    typeof requestAnimationFrame === "function" &&
    (ctx.live === true || (typeof window !== "undefined" && !!window.__TESSERAE_LIVE));
  const T = (live ? liveMinutes(nowMin) : nowMin) * speed;

  // ---------- palettes ----------
  // Each scheme keeps the koi slots (white/red/orange/black/gold) so the same
  // pond re-skins cleanly. `outline` is for light water where fish need edges;
  // `glow` adds soft caustic highlights on dark water.
  const PALETTES = {
    night: {
      // after the tiny-LCD pond: near-black water, flat green pads, koi as
      // pale line drawings, sparse bubbles. `flat` skips veins/shadows/spots.
      water: ["#0c130f", "#05080a"], ripple: "#e6efe9", glow: 0,
      pad: ["#3f9d72", "#35895f", "#4aae80"], padVein: "#05080a",
      petal: ["#eaf2ec", "#cfe0d6"], core: "#3f9d72",
      koi: { white: "#e6efe9", red: "#d4573b", orange: "#e08a3c", black: "#47524d", gold: "#e3b34c" },
      outline: ["#e6efe9", 4], label: ["#e6efe9", "#05080a"], shadowO: 0, flat: true,
    },
    sunset: {
      water: ["#e8875a", "#c9603b"], ripple: "#ffe8d1", glow: 0.08,
      pad: ["#4a6741", "#3c5636", "#5a7850"], padVein: "#2c4028",
      petal: ["#fff1e6", "#f2b5a0"], core: "#f2c14e",
      koi: { white: "#fff3e4", red: "#801f13", orange: "#9c3a12", black: "#2e1c14", gold: "#ffe29a" },
      outline: null, label: ["#fff3e4", "#c9603b"], shadowO: 0.18,
    },
    lagoon: {
      water: ["#0fa3a3", "#0b7d80"], ripple: "#e0fbf7", glow: 0.09,
      pad: ["#0f5c4d", "#0a4a3e", "#14705c"], padVein: "#062e26",
      petal: ["#fdfdfd", "#ffd166"], core: "#ff8552",
      koi: { white: "#f7f5ef", red: "#d1495b", orange: "#ef7b45", black: "#0d2b2b", gold: "#f2c14e" },
      outline: null, label: ["#f7f5ef", "#0b7d80"], shadowO: 0.2,
    },
    ukiyo: {
      water: ["#1d3a5f", "#12263f"], ripple: "#d9e2ec", glow: 0.07,
      pad: ["#3d5a4c", "#2f4a3e", "#4a6b58"], padVein: "#1e2f26",
      petal: ["#f2ecdc", "#d9a5a5"], core: "#c9a227",
      koi: { white: "#f2ecdc", red: "#c1443c", orange: "#d97b4f", black: "#0c1420", gold: "#d9b26a" },
      outline: null, label: ["#f2ecdc", "#12263f"], shadowO: 0.25,
    },
    matcha: {
      water: ["#e3e8cf", "#d4dcba"], ripple: "#7a8a5e", glow: 0,
      pad: ["#8fa671", "#7d9660", "#a0b482"], padVein: "#55663d",
      petal: ["#ffffff", "#e8b4bc"], core: "#d9a227",
      koi: { white: "#fdfcf7", red: "#c0392b", orange: "#e07020", black: "#3a3f2e", gold: "#d9a227" },
      outline: ["#5f6b48", 2.5], whiteAlt: "#b8bd97", label: ["#3a3f2e", "#e3e8cf"], shadowO: 0.12,
    },
    vaporwave: {
      water: ["#4b2a7b", "#321b5c"], ripple: "#f7c8f0", glow: 0.1,
      pad: ["#18b3a6", "#12958b", "#22c7b8"], padVein: "#0a5c55",
      petal: ["#ffe6f7", "#ff7edb"], core: "#fff859",
      koi: { white: "#fdf5ff", red: "#ff2e97", orange: "#ff7edb", black: "#180d33", gold: "#fff859" },
      outline: null, label: ["#fdf5ff", "#321b5c"], shadowO: 0.3,
    },
    midnight: {
      water: ["#101418", "#07090c"], ripple: "#c9b458", glow: 0.05,
      pad: ["#2c3226", "#232a1e", "#363d2e"], padVein: "#12160e",
      petal: ["#e8e2cf", "#c9b458"], core: "#c9b458",
      koi: { white: "#e8e2cf", red: "#a63c22", orange: "#c9762e", black: "#3d3830", gold: "#d4af37" },
      outline: null, label: ["#e8e2cf", "#07090c"], shadowO: 0.15,
    },
    ember: {
      water: ["#241d1a", "#161211"], ripple: "#f2a65a", glow: 0.06,
      pad: ["#4a3b2a", "#3b2f22", "#594734"], padVein: "#241d14",
      petal: ["#f2d0a4", "#e08e45"], core: "#f2a65a",
      koi: { white: "#f2e3cf", red: "#e04f1f", orange: "#f2801f", black: "#3d2b23", gold: "#f2c14e" },
      outline: null, label: ["#f2e3cf", "#161211"], shadowO: 0.25,
    },
    porcelain: {
      water: ["#f2f4f0", "#e2e8e4"], ripple: "#33507a", glow: 0,
      pad: ["#7a95b8", "#6884a8", "#8ca6c7"], padVein: "#33507a",
      petal: ["#ffffff", "#c7d3e8"], core: "#33507a",
      koi: { white: "#fdfdfd", red: "#33507a", orange: "#5f7ea8", black: "#1d2f4f", gold: "#8ca6c7" },
      outline: ["#33507a", 3], whiteAlt: "#a9bcd6", label: ["#1d2f4f", "#f2f4f0"], shadowO: 0.08,
    },
    natural: {
      water: ["#20505f", "#16404c"], ripple: "#dcebe4", glow: 0.09,
      pad: ["#3e7c4f", "#2e663f", "#4f8f5c"], padVein: "#225030",
      petal: ["#f7e3ea", "#ec9db6"], core: "#e8b34b",
      koi: { white: "#f2ede1", red: "#c2401f", orange: "#dd7326", black: "#1d1c1a", gold: "#dfa63e" },
      outline: null, label: ["#ffffff", "#16404c"], shadowO: 0.22,
    },
    dusk: {
      water: ["#1c2140", "#101228"], ripple: "#9fb0dc", glow: 0.08,
      pad: ["#31566a", "#27424e", "#3a6478"], padVein: "#182b34",
      petal: ["#f2cdd6", "#d98ba4"], core: "#e8b34b",
      koi: { white: "#e9e4d8", red: "#d4593a", orange: "#e08a3c", black: "#0d0d16", gold: "#e3b34c" },
      outline: null, label: ["#e9e4d8", "#101228"], shadowO: 0.3,
    },
    sakura: {
      water: ["#f6e7ec", "#edd2da"], ripple: "#c98ba0", glow: 0,
      pad: ["#b7cdb0", "#a2c09e", "#c9dcc1"], padVein: "#7d9a7d",
      petal: ["#ffffff", "#eeb7c8"], core: "#eec36a",
      koi: { white: "#ffffff", red: "#d14f6e", orange: "#e8927c", black: "#5c4a54", gold: "#eec36a" },
      outline: ["#93707d", 2.5], whiteAlt: "#efd3bc", label: ["#5c4a54", "#f6e7ec"], shadowO: 0.12,
    },
    ink: {
      water: ["#f4f1e8", "#e6e1d2"], ripple: "#4a4a4a", glow: 0,
      pad: ["#c9c4b2", "#b5b09c", "#d6d2c2"], padVein: "#6d685a",
      petal: ["#ffffff", "#dcd6c6"], core: "#8a8578",
      koi: { white: "#fbfaf5", red: "#5f5f5f", orange: "#8f8f8f", black: "#242424", gold: "#b3afa2" },
      outline: ["#2b2b2b", 3], whiteAlt: "#b3ab92", label: ["#242424", "#f4f1e8"], shadowO: 0.1,
    },
    gray: {
      water: ["#585858", "#3d3d3d"], ripple: "#cfcfcf", glow: 0.07,
      pad: ["#7c7c7c", "#8f8f8f", "#6a6a6a"], padVein: "#4a4a4a",
      petal: ["#efefef", "#c7c7c7"], core: "#9a9a9a",
      koi: { white: "#f2f2f2", red: "#242424", orange: "#c6c6c6", black: "#101010", gold: "#dddddd" },
      outline: null, label: ["#f2f2f2", "#3d3d3d"], shadowO: 0.28,
    },
    bwry: {
      water: ["#ffffff", "#ffffff"], ripple: "#000000", glow: 0,
      pad: ["#ffd400", "#ffd400", "#ffd400"], padVein: "#000000",
      petal: ["#ffffff", "#ffffff"], core: "#ffd400",
      koi: { white: "#ffffff", red: "#d40000", orange: "#d40000", black: "#000000", gold: "#ffd400" },
      outline: ["#000000", 4], whiteAlt: "#ffd400", label: ["#000000", "#ffffff"], shadowO: 0,
    },
  };
  const pal = Object.assign({}, PALETTES[o.palette] || PALETTES.night);
  if (o.borderless) {
    // no strokes anywhere; line-drawn (flat) koi become full-colour variety
    // koi, and light palettes swap the white koi for a tone that reads unstroked
    if (pal.whiteAlt) pal.koi = Object.assign({}, pal.koi, { white: pal.whiteAlt });
    pal.outline = null;
  }
  if (o.gradients === false) {
    // solid-colour mode for panels that dither gradients badly: flat water,
    // no caustic glow, and no soft shadows (they're radial gradients too)
    pal.solidWater = true;
    pal.glow = 0;
    pal.shadowO = 0;
  }

  // ---------- seeded PRNG ----------
  function fnv(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }
  function mulberry(a) {
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const seedStr = String(o.seed || "still-water");
  const pondSeed = fnv(seedStr);
  const TAU = Math.PI * 2;
  const f = (n) => Math.round(n * 100) / 100;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------- roster ----------
  const haFish = Array.isArray(data.fish) ? data.fish : [];
  let count;
  if (haFish.length) {
    count = haFish.length;
  } else {
    const n = parseInt(o.fish, 10);
    if (n > 0) count = Math.min(n, 16);
    else {
      const r = mulberry(pondSeed ^ 0x5eed)();
      count = 6 + Math.floor(r * 5); // 6..10
    }
  }
  const crowd = count > 9 ? Math.sqrt(9 / count) : 1;

  const VARIETIES = [
    ["kohaku", 28], ["sanke", 14], ["showa", 10], ["tancho", 10],
    ["ogon", 12], ["shiro", 9], ["karasu", 9], ["hi", 8],
  ];
  function pickVariety(r) {
    let total = 0;
    for (const v of VARIETIES) total += v[1];
    let x = r * total;
    for (const v of VARIETIES) { x -= v[1]; if (x <= 0) return v[0]; }
    return "kohaku";
  }

  const defs = [];
  const layers = { glow: [], rings: [], fishShadow: [], fish: [], fishRing: [], padShadow: [], pad: [], flower: [], label: [] };

  // ---------- water ----------
  defs.push(
    `<linearGradient id="kpw" x1="0" y1="0" x2="0.7" y2="1">` +
    `<stop offset="0" stop-color="${pal.water[0]}"/><stop offset="1" stop-color="${pal.water[1]}"/>` +
    `</linearGradient>`,
    `<radialGradient id="kpg"><stop offset="0" stop-color="${pal.ripple}" stop-opacity="${pal.glow}"/>` +
    `<stop offset="1" stop-color="${pal.ripple}" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="kps"><stop offset="0" stop-color="#000000" stop-opacity="${pal.shadowO}"/>` + /* identity: underwater shadows are always black */
    `<stop offset="0.7" stop-color="#000000" stop-opacity="${pal.shadowO * 0.6}"/>` + /* identity */
    `<stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient>` /* identity */
  );

  if (pal.glow > 0) {
    const gr = mulberry(pondSeed ^ 0x910c);
    for (let i = 0; i < 4; i++) {
      const gx = 150 + gr() * 900, gy = 150 + gr() * 900, r = 220 + gr() * 260;
      layers.glow.push(`<circle cx="${f(gx)}" cy="${f(gy)}" r="${f(r)}" fill="url(#kpg)"/>`);
    }
  }

  // ---------- ambient rain-rings (relocate every ~9 minutes) ----------
  const ringBucket = Math.floor(nowMin / 9);
  const rr = mulberry((pondSeed ^ ringBucket) >>> 0);
  for (let i = 0; i < 4; i++) {
    const rx = 80 + rr() * 1040, ry = 80 + rr() * 1040, r0 = 18 + rr() * 46;
    layers.rings.push(
      `<g class="kr">` +
      `<circle cx="${f(rx)}" cy="${f(ry)}" r="${f(r0)}" fill="none" stroke="${pal.ripple}" stroke-opacity="0.22" stroke-width="2.5"/>` +
      `<circle cx="${f(rx)}" cy="${f(ry)}" r="${f(r0 * 1.7)}" fill="none" stroke="${pal.ripple}" stroke-opacity="0.1" stroke-width="2"/>` +
      `</g>`
    );
  }

  // ---------- bubble clusters (sparse dots drifting up somewhere) ----------
  const br = mulberry(pondSeed ^ 0xb0bb);
  const bubbleClusters = pal.flat ? 3 : 2;
  for (let b = 0; b < bubbleClusters; b++) {
    const bx = 140 + br() * 920, by = 140 + br() * 920, n = 4 + Math.floor(br() * 5);
    for (let j = 0; j < n; j++) {
      layers.rings.push(
        `<circle cx="${f(bx + (br() - 0.5) * 140)}" cy="${f(by + (br() - 0.5) * 140)}" r="${f(2.5 + br() * 4)}" fill="${pal.ripple}" fill-opacity="${f(0.3 + br() * 0.35)}"/>`
      );
    }
  }

  // ---------- koi ----------
  const BODY_PATH =
    "M0 -58 C-13 -58 -19 -42 -19 -20 C-19 8 -10 34 -5 48 L5 48 C10 34 19 8 19 -20 C19 -42 13 -58 0 -58 Z";
  const TAIL_PATH =
    "M-5 46 C-14 60 -20 76 -13 88 C-7 80 -2 66 0 53 C2 66 7 80 13 88 C20 76 14 60 5 46 Z";

  function koiSpots(rand, variety, i) {
    if (pal.flat && !o.borderless) return { base: pal.water[0], marks: "" };
    const k = pal.koi;
    let base = k.white, spots = [];
    if (variety === "kohaku") { base = k.white; spots = [k.red, k.red, rand() > 0.5 ? k.red : null]; }
    else if (variety === "sanke") { base = k.white; spots = [k.red, k.red, k.black]; }
    else if (variety === "showa") { base = k.black; spots = [k.red, k.white, k.white]; }
    else if (variety === "tancho") { base = k.white; spots = []; }
    else if (variety === "ogon") { base = k.gold; spots = []; }
    else if (variety === "shiro") { base = k.white; spots = []; }
    else if (variety === "karasu") { base = k.black; spots = []; }
    else if (variety === "hi") { base = k.orange; spots = [rand() > 0.6 ? k.black : null]; }
    let marks = "";
    for (const c of spots) {
      if (!c) continue;
      const sx = (rand() - 0.5) * 26, sy = -44 + rand() * 84;
      const srx = 7 + rand() * 8, sry = 12 + rand() * 14, ra = rand() * 180;
      marks += `<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(srx)}" ry="${f(sry)}" fill="${c}" transform="rotate(${f(ra)} ${f(sx)} ${f(sy)})"/>`;
    }
    if (variety === "tancho") marks += `<circle cx="0" cy="-42" r="8" fill="${pal.koi.red}"/>`;
    // clip the group, not the rotated ellipses: a clip-path on a transformed
    // element rotates with it, letting spots leak past the silhouette
    if (marks) marks = `<g clip-path="url(#kc${i})">${marks}</g>`;
    return { base, marks };
  }

  // A koi's place at pond-time t: where it is on its wander loop, which way
  // it faces (the loop's own tangent, so it always swims nose first) and how
  // far its tail has swung. The still frame and every live frame both come
  // from here, so a live pond is the still one set in motion.
  function pose(k, t) {
    const x = k.cx + k.A1 * Math.sin(k.w1 * t + k.p1) + k.A2 * Math.sin(k.w2 * t + k.p2);
    const y = k.cy + k.A1 * Math.sin(k.w1 * t + k.p3) + k.A2 * Math.sin(k.w2 * t + k.p4);
    const dx = k.A1 * k.w1 * Math.cos(k.w1 * t + k.p1) + k.A2 * k.w2 * Math.cos(k.w2 * t + k.p2);
    const dy = k.A1 * k.w1 * Math.cos(k.w1 * t + k.p3) + k.A2 * k.w2 * Math.cos(k.w2 * t + k.p4);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    const rad = (angle - 90) * (Math.PI / 180);
    return {
      x, y, angle,
      sway: Math.sin(t * k.sw + k.sp) * 11,
      nx: x + Math.cos(rad) * 68 * k.size,
      ny: y + Math.sin(rad) * 68 * k.size,
    };
  }
  const fishAt = (k, p) => `translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.angle)}) scale(${f(k.size)})`;
  const labelAt = (k, p) => {
    const onRight = p.x > 600;
    return {
      x: f(clamp(p.x + (onRight ? -70 : 70) * k.size, 30, 1170)),
      y: f(clamp(p.y - 60 * k.size, 50, 1160)),
      end: onRight,
    };
  };
  const school = [];

  for (let i = 0; i < count; i++) {
    const fr = mulberry((pondSeed ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0);
    const ha = haFish[i] || null;

    // wander loop: two incommensurate sinusoids per axis
    const cx = 170 + fr() * 860, cy = 170 + fr() * 860;
    const room = Math.max(60, Math.min(cx, 1200 - cx, cy, 1200 - cy) - 70);
    const A1 = Math.min(140 + fr() * 200, room * 0.72);
    const A2 = Math.min(50 + fr() * 90, room - A1);
    const P1 = 18 + fr() * 26, P2 = 7 + fr() * 12; // minutes
    const p1 = fr() * TAU, p2 = fr() * TAU, p3 = fr() * TAU, p4 = fr() * TAU;
    const w1 = TAU / P1, w2 = TAU / P2;

    const variety = pickVariety(fr());
    let size = (0.62 + fr() * 0.38) * crowd;
    let depth = fr() * 0.55;
    let opacity = 1 - depth * 0.35;
    if (ha) {
      if (typeof ha.norm === "number") size = (0.55 + ha.norm * 0.55) * crowd;
      if (ha.on === false) { depth = 0.9; opacity = 0.45; size *= 0.85; }
      else if (ha.on === true) { depth = 0.1; opacity = 1; }
    }
    // tail sway: frequency then phase, drawn in this order so a seed keeps
    // giving the pond it always gave
    const sw = 2.1 + fr() * 1.6, sp = fr() * TAU;
    const k = { cx, cy, A1, A2, w1, w2, p1, p2, p3, p4, sw, sp, size, sh: 10 + depth * 26 };
    school.push(k);
    const p = pose(k, T);
    const sway = p.sway;

    const { base, marks } = koiSpots(fr, variety, i);
    const oStroke = pal.outline ? ` stroke="${pal.outline[0]}" stroke-width="${pal.outline[1]}"` : "";
    const finFill = pal.outline ? base : `${base}`;
    defs.push(`<clipPath id="kc${i}"><path d="${BODY_PATH}"/></clipPath>`);

    if (pal.shadowO > 0) {
      const sx = p.x + k.sh * 0.7, sy = p.y + k.sh;
      layers.fishShadow.push(
        `<ellipse class="ks" data-i="${i}" cx="${f(sx)}" cy="${f(sy)}" rx="${f(30 * size)}" ry="${f(82 * size)}" fill="url(#kps)" transform="rotate(${f(p.angle)} ${f(sx)} ${f(sy)})"/>`
      );
    }

    layers.fish.push(
      `<g class="kf" data-i="${i}" transform="${fishAt(k, p)}" opacity="${f(opacity)}">` +
      // tail (sways around the peduncle)
      `<g class="kt" transform="rotate(${f(sway)} 0 46)"><path d="${TAIL_PATH}" fill="${finFill}" fill-opacity="0.85"${oStroke}/></g>` +
      // pectoral fins
      `<path class="kl" d="M-17 -22 C-33 -19 -41 -6 -36 6 C-27 2 -20 -8 -16 -16 Z" fill="${finFill}" fill-opacity="0.75"${oStroke} transform="rotate(${f(-sway * 0.5)} -18 -16)"/>` +
      `<path class="kn" d="M17 -22 C33 -19 41 -6 36 6 C27 2 20 -8 16 -16 Z" fill="${finFill}" fill-opacity="0.75"${oStroke} transform="rotate(${f(sway * 0.5)} 18 -16)"/>` +
      // body + pattern
      `<path d="${BODY_PATH}" fill="${base}"${oStroke}/>` + marks +
      `</g>`
    );

    // bow ripples off the nose (skip for sunken data-off fish)
    if (!(ha && ha.on === false)) {
      layers.fishRing.push(
        `<g class="kb" data-i="${i}">` +
        `<circle cx="${f(p.nx)}" cy="${f(p.ny)}" r="${f(30 * size)}" fill="none" stroke="${pal.ripple}" stroke-opacity="${f(0.26 * opacity)}" stroke-width="2.5"/>` +
        `<circle cx="${f(p.nx)}" cy="${f(p.ny)}" r="${f(50 * size)}" fill="none" stroke="${pal.ripple}" stroke-opacity="${f(0.12 * opacity)}" stroke-width="2"/>` +
        `</g>`
      );
    }

    // data labels
    if (ha && !!o.labels && fragment !== "tile") {
      const l = labelAt(k, p);
      const text = (ha.name || "") + (ha.display ? "  " + ha.display : "");
      layers.label.push(
        `<text class="kx" data-i="${i}" x="${l.x}" y="${l.y}"${l.end ? ` text-anchor="end"` : ""} font-family="ui-sans-serif,system-ui,sans-serif" font-weight="700" font-size="27" ` +
        `paint-order="stroke" stroke="${pal.label[1]}" stroke-width="8" stroke-linejoin="round" fill="${pal.label[0]}">${text}</text>`
      );
    }
  }

  // ---------- lily pads ----------
  const DENSITY = { none: 0, sparse: 5, medium: 9, lush: 14 };
  const padCount = DENSITY[o.lilies] !== undefined ? DENSITY[o.lilies] : DENSITY.medium;
  const pr = mulberry(pondSeed ^ 0x11ad);
  const clusters = [];
  for (let c = 0; c < 3; c++) clusters.push([120 + pr() * 960, 120 + pr() * 960]);

  function lilyPad(px, py, r, rot, fill, k) {
    const notch = 0.62; // radians of missing wedge
    const a1 = rot, a2 = rot + notch;
    const x1 = px + r * Math.cos(a1), y1 = py + r * Math.sin(a1);
    const x2 = px + r * Math.cos(a2), y2 = py + r * Math.sin(a2);
    let s =
      `<path d="M${f(px)} ${f(py)} L${f(x2)} ${f(y2)} A${f(r)} ${f(r)} 0 1 1 ${f(x1)} ${f(y1)} Z" fill="${fill}"` +
      (pal.outline ? ` stroke="${pal.padVein}" stroke-width="${pal.outline[1]}"` : "") + `/>`;
    if (!pal.flat) {
      const veins = 6 + (k % 3);
      for (let v = 0; v < veins; v++) {
        const va = a2 + ((TAU - notch) * (v + 0.5)) / veins;
        s += `<line x1="${f(px)}" y1="${f(py)}" x2="${f(px + r * 0.85 * Math.cos(va))}" y2="${f(py + r * 0.85 * Math.sin(va))}" stroke="${pal.padVein}" stroke-opacity="0.5" stroke-width="2.4"/>`;
      }
    }
    return s;
  }

  const flowersOpen = hour >= 7 && hour < 18;
  for (let k = 0; k < padCount; k++) {
    const cl = clusters[k % clusters.length];
    const px = clamp(cl[0] + (pr() - 0.5) * 420, 70, 1130);
    const py = clamp(cl[1] + (pr() - 0.5) * 420, 70, 1130);
    const r = 40 + pr() * 46;
    const rot = pr() * TAU;
    const fill = pal.pad[k % pal.pad.length];
    if (pal.shadowO > 0)
      layers.padShadow.push(`<circle class="kp" data-k="${k}" cx="${f(px + 9)}" cy="${f(py + 12)}" r="${f(r * 1.02)}" fill="url(#kps)"/>`);
    layers.pad.push(`<g class="kp" data-k="${k}">${lilyPad(px, py, r, rot, fill, k)}</g>`);

    // some pads carry a lotus: open by day, a closed bud by night
    if (pr() < 0.3) {
      const fx = px + (pr() - 0.5) * r * 0.5, fy = py + (pr() - 0.5) * r * 0.5;
      if (flowersOpen) {
        let fl = "";
        for (let p = 0; p < 8; p++) {
          const pa = (p / 8) * 360 + rot * 20;
          fl += `<ellipse cx="0" cy="-19" rx="9" ry="20" fill="${pal.petal[0]}" transform="rotate(${f(pa)})"${pal.outline ? ` stroke="${pal.padVein}" stroke-width="1.5"` : ""}/>`;
        }
        for (let p = 0; p < 6; p++) {
          const pa = (p / 6) * 360 + 30 + rot * 20;
          fl += `<ellipse cx="0" cy="-12" rx="7" ry="14" fill="${pal.petal[1]}" transform="rotate(${f(pa)})"/>`;
        }
        fl += `<circle r="6.5" fill="${pal.core}"/>`;
        layers.flower.push(`<g class="kp" data-k="${k}"><g transform="translate(${f(fx)} ${f(fy)}) scale(${f(r / 42)})">${fl}</g></g>`);
      } else {
        // closed bud, top-down: a tight star of pointed petals over a core
        const bstroke = pal.outline ? ` stroke="${pal.padVein}" stroke-width="1.2"` : "";
        let bud = "";
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * 360 + rot * 20;
          bud += `<path d="M0 2 C6 -3 7 -13 0 -21 C-7 -13 -6 -3 0 2 Z" fill="${pal.petal[1]}"${bstroke} transform="rotate(${f(pa)})"/>`;
        }
        for (let p = 0; p < 3; p++) {
          const pa = (p / 3) * 360 + 36 + rot * 20;
          bud += `<path d="M0 1 C4 -2 5 -9 0 -15 C-5 -9 -4 -2 0 1 Z" fill="${pal.petal[0]}" transform="rotate(${f(pa)})"/>`;
        }
        bud += `<circle r="3" fill="${pal.core}"/>`;
        layers.flower.push(`<g class="kp" data-k="${k}"><g transform="translate(${f(fx)} ${f(fy)}) scale(${f(r / 42)})">${bud}</g></g>`);
      }
    }
  }

  // ---------- assemble ----------
  const svg =
    `<svg viewBox="0 0 1200 1200" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">` +
    `<defs>${defs.join("")}</defs>` +
    `<rect width="1200" height="1200" fill="${pal.solidWater ? pal.water[0] : "url(#kpw)"}"/>` +
    layers.glow.join("") + layers.rings.join("") +
    layers.fishShadow.join("") + layers.fish.join("") + layers.fishRing.join("") +
    layers.padShadow.join("") + layers.pad.join("") + layers.flower.join("") +
    layers.label.join("") +
    `</svg>`;

  shadow.innerHTML =
    `<style>.w{position:relative;box-sizing:border-box;width:100%;height:100%;` +
    `container-type:size;overflow:hidden;background:${pal.solidWater ? pal.water[0] : pal.water[1]};line-height:0;}` +
    `.w svg{display:block;}</style>` +
    `<div class="w">${svg}</div>`;

  if (!live) return;

  // ---------- live movement ----------
  // Move what is already drawn; nothing is rebuilt per frame. The loop ends by
  // itself when the host re-renders the widget (this markup is replaced and a
  // new render starts its own loop on the shared clock).
  const host = shadow.querySelector(".w");
  const by = (sel) => {
    const m = new Map();
    host.querySelectorAll(sel).forEach((el) => m.set(Number(el.dataset.i), el));
    return m;
  };
  const shadows = by(".ks"), bodies = by(".kf"), labels = by(".kx");
  const bows = new Map();
  by(".kb").forEach((g, i) => bows.set(i, g.querySelectorAll("circle")));
  const fins = school.map((_, i) => {
    const g = bodies.get(i);
    return g ? [g.querySelector(".kt"), g.querySelector(".kl"), g.querySelector(".kn")] : null;
  });
  const pads = Array.from(host.querySelectorAll(".kp")).map((el) => [el, Number(el.dataset.k)]);
  const rain = Array.from(host.querySelectorAll(".kr")).map((g, i) => ({
    c: g.querySelectorAll("circle"),
    period: 6.5 + i * 1.7,
    offset: i * 2.3,
    cycle: -1,
    x: 0, y: 0, r0: 0,
  }));

  function frame() {
    if (!host.isConnected) return;
    const t = liveMinutes(nowMin) * speed;
    const secs = performance.now() / 1000;

    for (let i = 0; i < school.length; i++) {
      const k = school[i], p = pose(k, t);
      const g = bodies.get(i);
      if (g) g.setAttribute("transform", fishAt(k, p));
      const fin = fins[i];
      if (fin) {
        fin[0].setAttribute("transform", `rotate(${f(p.sway)} 0 46)`);
        fin[1].setAttribute("transform", `rotate(${f(-p.sway * 0.5)} -18 -16)`);
        fin[2].setAttribute("transform", `rotate(${f(p.sway * 0.5)} 18 -16)`);
      }
      const sh = shadows.get(i);
      if (sh) {
        const sx = f(p.x + k.sh * 0.7), sy = f(p.y + k.sh);
        sh.setAttribute("cx", sx);
        sh.setAttribute("cy", sy);
        sh.setAttribute("transform", `rotate(${f(p.angle)} ${sx} ${sy})`);
      }
      const bow = bows.get(i);
      if (bow) {
        for (const c of bow) {
          c.setAttribute("cx", f(p.nx));
          c.setAttribute("cy", f(p.ny));
        }
      }
      const lab = labels.get(i);
      if (lab) {
        const l = labelAt(k, p);
        lab.setAttribute("x", l.x);
        lab.setAttribute("y", l.y);
        if (l.end) lab.setAttribute("text-anchor", "end");
        else lab.removeAttribute("text-anchor");
      }
    }

    // lily pads ride the water: a few units of slow drift, pad, shadow and
    // flower together
    for (const [el, k] of pads) {
      el.setAttribute(
        "transform",
        `translate(${f(Math.sin(secs * 0.5 + k * 1.9) * 3)} ${f(Math.cos(secs * 0.41 + k * 1.3) * 2.4)})`
      );
    }

    // rain rings open and fade, then land somewhere new
    for (let i = 0; i < rain.length; i++) {
      const r = rain[i];
      const at = (secs + r.offset) / r.period;
      const cycle = Math.floor(at), q = at - cycle;
      if (cycle !== r.cycle) {
        r.cycle = cycle;
        const rnd = mulberry((pondSeed ^ Math.imul(cycle + 1, 0x85ebca6b) ^ (i * 0x27d4eb2f)) >>> 0);
        r.x = 80 + rnd() * 1040;
        r.y = 80 + rnd() * 1040;
        r.r0 = 18 + rnd() * 46;
        for (const c of r.c) {
          c.setAttribute("cx", f(r.x));
          c.setAttribute("cy", f(r.y));
        }
      }
      const grow = 0.35 + q * 1.5, fade = (1 - q) * (1 - q);
      r.c[0].setAttribute("r", f(r.r0 * grow));
      r.c[0].setAttribute("stroke-opacity", f(0.3 * fade));
      r.c[1].setAttribute("r", f(r.r0 * grow * 1.7));
      r.c[1].setAttribute("stroke-opacity", f(0.14 * fade));
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

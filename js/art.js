// All the drawing: stickers, film looks and the strip itself. No image files.
const Art = (() => {
  const W = 900, H = 2800, M = 44, PW = 812, PH = 609, GAP = 30;
  const TAU = Math.PI * 2;

  // Seeded random, so grain and decorations stay put between redraws.
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  /* ---------- shapes, all drawn around (0, 0) at size s ---------- */
  function heartPath(c, s) {
    c.beginPath();
    c.moveTo(0, s * 0.42);
    c.bezierCurveTo(-s * 0.62, s * 0.04, -s * 0.52, -s * 0.46, -s * 0.22, -s * 0.4);
    c.bezierCurveTo(-s * 0.08, -s * 0.38, 0, -s * 0.26, 0, -s * 0.16);
    c.bezierCurveTo(0, -s * 0.26, s * 0.08, -s * 0.38, s * 0.22, -s * 0.4);
    c.bezierCurveTo(s * 0.52, -s * 0.46, s * 0.62, s * 0.04, 0, s * 0.42);
    c.closePath();
  }

  function starPath(c, s) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? s * 0.22 : s * 0.48;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
  }

  function twinklePath(c, x, y, r) {
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y);
    c.quadraticCurveTo(x, y, x, y - r);
    c.closePath();
  }

  function bowPaths(c, s) {
    const loop = (d) => {
      c.moveTo(0, -s * 0.06);
      c.bezierCurveTo(d * s * 0.3, -s * 0.42, d * s * 0.56, -s * 0.3, d * s * 0.46, -s * 0.02);
      c.bezierCurveTo(d * s * 0.56, s * 0.24, d * s * 0.28, s * 0.22, 0, s * 0.04);
      c.closePath();
    };
    const tail = (d) => {
      c.moveTo(d * s * 0.02, 0);
      c.lineTo(d * s * 0.34, s * 0.38);
      c.lineTo(d * s * 0.19, s * 0.34);
      c.lineTo(d * s * 0.13, s * 0.46);
      c.lineTo(-d * s * 0.02, s * 0.06);
      c.closePath();
    };
    c.beginPath();
    tail(-1); tail(1); loop(-1); loop(1);
  }


  /* ---------- glitter + mirror tiles ---------- */
  function glitterTile(hues, seed = 5) {
    const t = canvas(160, 160), c = t.getContext("2d"), rand = rng(seed);
    c.fillStyle = hues[0];
    c.fillRect(0, 0, 160, 160);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = hues[1 + Math.floor(rand() * (hues.length - 1))];
      c.fillRect(rand() * 160, rand() * 160, 1 + rand() * 2.6, 1 + rand() * 2.6);
    }
    return t;
  }
  const RED = ["#b3102f", "#8a0a22", "#d61f43", "#e9455f", "#6f0619", "#ff9aab"];
  const SILVER = ["#c9c9d4", "#8d8d9c", "#f4f4fa", "#ffffff", "#aeb0c4", "#e7d9f2"];
  let redTile, silverTile;
  const glitter = (c, silver) =>
    c.createPattern(silver ? (silverTile ||= glitterTile(SILVER, 9)) : (redTile ||= glitterTile(RED)), "repeat");

  // Mirror-ball squares inside whatever `path` draws.
  function mirror(c, path, s, hue, sat) {
    c.save();
    path();
    c.clip();
    const rand = rng(hue + 11), n = 13, step = (s * 1.1) / n;
    c.fillStyle = `hsl(${hue} ${sat}% 25%)`;
    c.fillRect(-s, -s, s * 2, s * 2);
    for (let i = -n; i < n; i++) {
      for (let j = -n; j < n; j++) {
        const x = i * step, y = j * step;
        const lit = 42 + rand() * 38 - ((x + y) / s) * 22;
        const h = hue + (rand() - 0.5) * (sat < 20 ? 200 : 40);
        c.fillStyle = `hsl(${h} ${sat}% ${Math.min(96, Math.max(18, lit))}%)`;
        c.fillRect(x + step * 0.07, y + step * 0.07, step * 0.86, step * 0.86);
      }
    }
    c.restore();
  }

  const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  function glint(c, x, y, r) {
    c.beginPath();
    twinklePath(c, x, y, r);
    c.fillStyle = "#fff";
    c.fill();
  }
  const edge = (c, s, colour = "#fff", w = 0.1) => {
    c.strokeStyle = colour;
    c.lineWidth = s * w;
    c.stroke();
  };
  function leaves(c, s, x, y) {
    c.fillStyle = "#4f9a52";
    for (const a of [-1.3, -0.5, 0.35, 1.2]) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-s * 0.09, -s * 0.12, 0, -s * 0.24);
      c.quadraticCurveTo(s * 0.09, -s * 0.12, 0, 0);
      c.fill();
      c.restore();
    }
  }
  function stem(c, s, pts) {
    c.beginPath();
    c.moveTo(pts[0] * s, pts[1] * s);
    c.quadraticCurveTo(pts[2] * s, pts[3] * s, pts[4] * s, pts[5] * s);
    c.strokeStyle = "#557a2b";
    c.lineWidth = s * 0.035;
    c.stroke();
  }

  const DRAWN = {
    disco(c, s) {
      const ball = () => circle(c, 0, 0, s * 0.45);
      ball(); edge(c, s, "#fff", 0.08);
      mirror(c, ball, s, 250, 12);
      glint(c, -s * 0.2, -s * 0.22, s * 0.17);
      glint(c, s * 0.22, s * 0.12, s * 0.09);
    },
    cherries(c, s) {
      stem(c, s, [-0.2, 0.1, -0.1, -0.3, 0.12, -0.42]);
      stem(c, s, [0.2, 0.16, 0.24, -0.2, 0.12, -0.42]);
      leaves(c, s, s * 0.12, -s * 0.4);
      for (const [x, y] of [[-0.21, 0.2], [0.2, 0.25]]) {
        circle(c, x * s, y * s, s * 0.22);
        edge(c, s, "#fff", 0.07);
        c.fillStyle = glitter(c);
        c.fill();
        glint(c, (x - 0.08) * s, (y - 0.08) * s, s * 0.09);
      }
    },
    lips(c, s) {
      const outline = () => {
        c.beginPath();
        c.moveTo(-s * 0.48, -s * 0.02);
        c.bezierCurveTo(-s * 0.3, -s * 0.12, -s * 0.2, -s * 0.34, 0, -s * 0.18);
        c.bezierCurveTo(s * 0.2, -s * 0.34, s * 0.3, -s * 0.12, s * 0.48, -s * 0.02);
        c.bezierCurveTo(s * 0.24, s * 0.38, -s * 0.24, s * 0.38, -s * 0.48, -s * 0.02);
        c.closePath();
      };
      outline(); edge(c, s);
      c.fillStyle = "#d3103f"; c.fill();
      c.beginPath();
      c.moveTo(-s * 0.42, -s * 0.01);
      c.quadraticCurveTo(0, s * 0.09, s * 0.42, -s * 0.01);
      edge(c, s, "#6f0619", 0.035);
      c.fillStyle = "rgba(255,255,255,.7)";
      c.beginPath(); c.ellipse(-s * 0.1, s * 0.13, s * 0.11, s * 0.035, 0.1, 0, TAU); c.fill();
      glint(c, s * 0.2, s * 0.09, s * 0.07);
    },
    strawberry(c, s) {
      const body = () => {
        c.beginPath();
        c.moveTo(0, s * 0.47);
        c.bezierCurveTo(-s * 0.3, s * 0.36, -s * 0.52, -s * 0.06, -s * 0.34, -s * 0.22);
        c.bezierCurveTo(-s * 0.18, -s * 0.34, s * 0.18, -s * 0.34, s * 0.34, -s * 0.22);
        c.bezierCurveTo(s * 0.52, -s * 0.06, s * 0.3, s * 0.36, 0, s * 0.47);
        c.closePath();
      };
      body(); edge(c, s);
      mirror(c, body, s, 346, 78);
      for (const a of [-1.9, -0.9, 0, 0.9, 1.9]) {
        c.save(); c.translate(0, -s * 0.26); c.rotate(a);
        c.beginPath(); c.moveTo(-s * 0.07, 0); c.lineTo(0, -s * 0.22); c.lineTo(s * 0.07, 0);
        c.fillStyle = "#4f9a52"; c.fill(); c.restore();
      }
      glint(c, -s * 0.16, -s * 0.05, s * 0.11);
    },
    chilli(c, s) {
      const body = () => {
        c.beginPath();
        c.moveTo(-s * 0.3, -s * 0.24);
        c.bezierCurveTo(-s * 0.02, -s * 0.36, s * 0.04, s * 0.14, s * 0.48, s * 0.12);
        c.bezierCurveTo(s * 0.22, s * 0.48, -s * 0.44, s * 0.3, -s * 0.3, -s * 0.24);
        c.closePath();
      };
      body(); edge(c, s);
      mirror(c, body, s, 354, 82);
      stem(c, s, [-0.22, -0.25, -0.28, -0.46, -0.46, -0.44]);
      glint(c, -s * 0.18, -s * 0.06, s * 0.1);
      glint(c, s * 0.06, s * 0.22, s * 0.07);
    },
    martini(c, s) {
      const glass = () => {
        c.beginPath();
        c.moveTo(-s * 0.34, -s * 0.34); c.lineTo(s * 0.34, -s * 0.34); c.lineTo(0, s * 0.04); c.closePath();
        c.moveTo(-s * 0.02, s * 0.03); c.lineTo(s * 0.02, s * 0.03); c.lineTo(s * 0.02, s * 0.38);
        c.lineTo(s * 0.2, s * 0.44); c.lineTo(-s * 0.2, s * 0.44); c.lineTo(-s * 0.02, s * 0.38); c.closePath();
      };
      glass(); edge(c, s, "#fff", 0.09);
      c.fillStyle = "#dff3ff"; c.fill();
      c.beginPath(); c.moveTo(-s * 0.25, -s * 0.25); c.lineTo(s * 0.25, -s * 0.25); c.lineTo(0, s * 0.02); c.closePath();
      c.fillStyle = "#ff7fae"; c.fill();
      stem(c, s, [0.24, -0.47, 0.12, -0.32, -0.02, -0.14]);
      circle(c, 0, -s * 0.15, s * 0.07); c.fillStyle = glitter(c); c.fill();
      glint(c, -s * 0.18, -s * 0.29, s * 0.08);
    },
    lime(c, s) {
      circle(c, 0, 0, s * 0.43); edge(c, s);
      c.fillStyle = "#6fb52c"; c.fill();
      circle(c, 0, 0, s * 0.38); c.fillStyle = "#f4ffd6"; c.fill();
      for (let i = 0; i < 9; i++) {
        c.beginPath(); c.moveTo(0, 0);
        c.arc(0, 0, s * 0.34, (i / 9) * TAU + 0.05, ((i + 1) / 9) * TAU - 0.05); c.closePath();
        c.fillStyle = "#b5e34a"; c.fill();
      }
      glint(c, -s * 0.18, -s * 0.18, s * 0.11);
    },
    cd(c, s) {
      circle(c, 0, 0, s * 0.45); edge(c, s, "#fff", 0.07);
      const g = c.createConicGradient ? c.createConicGradient(0, 0, 0) : c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
      ["#ff8ad4", "#8ad8ff", "#c9ffb0", "#fff1a8", "#c9a6ff", "#ff8ad4"].forEach((col, i) => g.addColorStop(i / 5, col));
      c.fillStyle = g; c.fill();
      circle(c, 0, 0, s * 0.14); c.fillStyle = "rgba(255,255,255,.75)"; c.fill();
      circle(c, 0, 0, s * 0.055); c.fillStyle = "#45233f"; c.fill();
      glint(c, s * 0.2, -s * 0.24, s * 0.12);
    },
  };

  // Chunky word stickers, red glitter letters on cream.
  const WORDS = { girls: ["girls"], itgirl: ["it girl"], slay: ["slay"], main: ["main", "character"], ate: ["ate that"] };
  function word(c, lines, s) {
    let size = s * 0.42;
    c.font = `${size}px "Shrikhand", cursive`;
    const widest = Math.max(...lines.map((l) => c.measureText(l).width));
    if (widest > s) size *= s / widest;
    c.font = `${size}px "Shrikhand", cursive`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    const y = (i) => (i - (lines.length - 1) / 2) * size * 0.95;
    for (const [colour, w] of [["#fff6e8", 0.42], ["#7d0a22", 0.12]]) {
      c.strokeStyle = colour;
      c.lineWidth = size * w;
      lines.forEach((l, i) => c.strokeText(l, 0, y(i)));
    }
    c.fillStyle = glitter(c);
    lines.forEach((l, i) => c.fillText(l, 0, y(i)));
  }

  // Your own stickers and frames, if my-stickers/pack.js exists.
  const mine = { stickers: new Map(), frames: new Map() };
  async function loadPack(pack = window.MY_PACK) {
    const load = (src) => { const im = new Image(); im.src = src; return im.decode().then(() => im); };
    for (const st of pack?.stickers || []) mine.stickers.set("my:" + st.name, await load(st.src));
    for (const f of pack?.frames || []) mine.frames.set("my:" + f.name, { ...f, image: await load(f.src) });
  }

  const STICKERS = {
    heart: { fill: "#ff4f8b", path: heartPath, sparkly: true },
    star: { fill: "red", path: starPath, sparkly: true },
    bow: { fill: "#e3163f", path: bowPaths, knot: true },
    sparkle: {
      fill: "#8fd8ff",
      path(c, s) {
        c.beginPath();
        twinklePath(c, -s * 0.08, s * 0.04, s * 0.42);
        twinklePath(c, s * 0.28, -s * 0.27, s * 0.2);
        twinklePath(c, s * 0.27, s * 0.3, s * 0.13);
      },
    },
  };

  // Die-cut look: a fat white edge behind the colour.
  function sticker(c, type, s) {
    c.save();
    c.lineJoin = c.lineCap = "round";
    const image = mine.stickers.get(type);
    c.shadowColor = "rgba(40,10,35,.35)";
    c.shadowBlur = s * 0.05;
    c.shadowOffsetY = s * 0.025;
    if (image) {
      const k = s / Math.max(image.width, image.height);
      c.drawImage(image, (-image.width * k) / 2, (-image.height * k) / 2, image.width * k, image.height * k);
    } else if (DRAWN[type]) {
      DRAWN[type](c, s);
    } else if (WORDS[type]) {
      word(c, WORDS[type], s);
    } else if (STICKERS[type]) {
      const k = STICKERS[type];
      k.path(c, s);
      edge(c, s, "#fff", 0.14);
      c.shadowColor = "transparent";
      if (type === "star") {
        c.fillStyle = glitter(c, true); c.fill();
        c.scale(0.68, 0.68); k.path(c, s); c.fillStyle = glitter(c); c.fill();
      } else {
        c.fillStyle = k.fill; c.fill();
        if (k.sparkly) {
          const rand = rng(3);
          c.save(); c.clip();
          for (let i = 0; i < 70; i++) {
            circle(c, (rand() - 0.5) * s, (rand() - 0.5) * s, s * (0.015 + rand() * 0.035));
            c.fillStyle = ["#ffb3cc", "#e01060", "#ffffff", "#ff7aa8"][i % 4];
            c.fill();
          }
          c.restore();
        }
        if (k.knot) { c.beginPath(); c.ellipse(0, 0, s * 0.09, s * 0.11, 0, 0, TAU); c.fillStyle = "#8a0a22"; c.fill(); }
      }
      glint(c, -s * (type === "sparkle" ? 0.12 : 0.17), -s * (type === "sparkle" ? 0.02 : 0.15), s * 0.08);
    }
    c.restore();
  }

  const builtIn = ["disco", "cherries", "lips", "heart", "star", "bow", "sparkle", "strawberry", "chilli", "martini", "lime", "cd",
    "girls", "itgirl", "slay", "main", "ate"];

  function blossom(c, x, y, r, turn) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    for (let i = 0; i < 5; i++) {
      c.rotate(TAU / 5);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-r * 0.75, -r * 0.35, -r * 0.55, -r * 1.1, -r * 0.14, -r);
      c.lineTo(0, -r * 0.84); // notch at the petal tip
      c.lineTo(r * 0.14, -r);
      c.bezierCurveTo(r * 0.55, -r * 1.1, r * 0.75, -r * 0.35, 0, 0);
      c.fillStyle = "#fff0f5";
      c.fill();
      c.strokeStyle = "#e98bab";
      c.lineWidth = r * 0.06;
      c.stroke();
    }
    c.fillStyle = "#e4668f";
    c.beginPath(); c.arc(0, 0, r * 0.18, 0, TAU); c.fill();
    c.restore();
  }

  function petal(c, x, y, r, turn) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.beginPath();
    c.moveTo(0, r);
    c.bezierCurveTo(-r, 0, -r * 0.6, -r, 0, -r * 0.6);
    c.bezierCurveTo(r * 0.6, -r, r, 0, 0, r);
    c.fillStyle = "#f7a0bc";
    c.fill();
    c.restore();
  }

  function snowflake(c, x, y, r, turn) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.strokeStyle = "#fff";
    c.lineCap = "round";
    c.lineWidth = Math.max(2, r * 0.13);
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      c.moveTo(0, 0); c.lineTo(0, -r);
      c.moveTo(-r * 0.28, -r * 0.82); c.lineTo(0, -r * 0.56); c.lineTo(r * 0.28, -r * 0.82);
    }
    c.stroke();
    c.restore();
  }

  /* ---------- film looks (done by hand: canvas filters are missing on some phones) ---------- */
  const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  const LOOKS = {
    classic: { grain: 22, vignette: 0.32, tone(r, g, b) {
      let l = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
      l = l * 0.55 + l * l * (3 - 2 * l) * 0.45; // gentle S-curve
      const v = 8 + l * 245;
      return [v, v, v];
    } },
    film: { grain: 26, vignette: 0.22, tone(r, g, b) {
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      const mix = (v) => l + (v - l) * 0.72;
      return [34 + mix(r) * 0.9, 24 + mix(g) * 0.86, 24 + mix(b) * 0.74];
    } },
    sakura: { grain: 9, vignette: 0.06, tone: (r, g, b) => [24 + r * 0.93, 16 + g * 0.91, 24 + b * 0.89] },
    christmas: { grain: 12, vignette: 0.24, tone: (r, g, b) => [6 + r * 1.02, 6 + g * 0.97, 12 + b * 0.93] },
    carpet: { grain: 12, vignette: 0.2, tone: (r, g, b) => [12 + r * 1.02, 8 + g * 0.95, 14 + b * 0.92] },
    disco: { grain: 10, vignette: 0.12, tone: (r, g, b) => [26 + r * 0.94, 10 + g * 0.92, 30 + b * 0.92] },
  };

  function develop(shot, style, seed) {
    const look = LOOKS[style];
    const out = canvas(PW, PH);
    const c = out.getContext("2d", { willReadFrequently: true });
    c.drawImage(shot, 0, 0, PW, PH);
    const img = c.getImageData(0, 0, PW, PH);
    const d = img.data;
    const rand = rng(seed);
    for (let y = 0, i = 0; y < PH; y++) {
      const dy = (y / PH - 0.5) * 2;
      for (let x = 0; x < PW; x++, i += 4) {
        const dx = (x / PW - 0.5) * 2;
        const shade = 1 - look.vignette * Math.max(0, (dx * dx + dy * dy - 0.35) / 1.65);
        const n = (rand() - 0.5) * look.grain;
        const t = look.tone(d[i], d[i + 1], d[i + 2]);
        d[i] = clamp(t[0] * shade + n);
        d[i + 1] = clamp(t[1] * shade + n);
        d[i + 2] = clamp(t[2] * shade + n);
      }
    }
    c.putImageData(img, 0, 0);
    if (style === "film") { // warm light leak
      const leak = c.createRadialGradient(PW, 0, 0, PW, 0, PW * 0.8);
      leak.addColorStop(0, "rgba(255,120,60,.45)");
      leak.addColorStop(1, "rgba(255,120,60,0)");
      c.globalCompositeOperation = "screen";
      c.fillStyle = leak;
      c.fillRect(0, 0, PW, PH);
    }
    return out;
  }

  /* ---------- the strip ---------- */
  const PAPER = {
    classic: { paper: "#fbfaf6", ink: "#1f1c1e", word: "photo booth" },
    film: { paper: "#f1e4ca", ink: "#73492f", word: "sweet memories" },
    sakura: { paper: "#ffd3df", ink: "#96284f", word: "sakura days" },
    christmas: { paper: "#1f5c46", ink: "#fff4e0", word: "merry moments" },
    carpet: { paper: "#a80f2d", ink: "#fff1cf", word: "superstar" },
    disco: { paper: "#d9d6e6", ink: "#8a0a4a", word: "disco girls" },
  };
  const photoY = (i) => M + i * (PH + GAP);

  function footerDate(c, date, x, y, ink) {
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.font = '700 58px "Gaegu", cursive';
    const dw = c.measureText(date).width;
    c.fillText(date, x - 32, y);
    c.save();
    c.translate(x - 32 + dw / 2 + 40, y - 18);
    heartPath(c, 46);
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.lineJoin = "round";
    c.stroke();
    c.restore();
  }

  // A picture frame from your own pack: photos sit behind its windows.
  function framed(shots, f, date) {
    const k = W / f.w, fh = Math.round(f.h * k), out = canvas(W, fh + 110), c = out.getContext("2d");
    c.fillStyle = "#fff0f4";
    c.fillRect(0, 0, W, out.height);
    f.windows.forEach(([x, y, w, h], i) => {
      const photo = develop(shots[i], "carpet", 31 + i);
      const scale = Math.max((w * k) / PW, (h * k) / PH), sw = (w * k) / scale, sh = (h * k) / scale;
      c.drawImage(photo, (PW - sw) / 2, (PH - sh) / 2, sw, sh, x * k, y * k, w * k, h * k);
    });
    c.drawImage(f.image, 0, 0, W, fh);
    footerDate(c, date, W / 2, fh + 72, "#96122f");
    return out;
  }

  function strip(shots, style, date) {
    if (mine.frames.has(style)) return framed(shots, mine.frames.get(style), date);
    const out = canvas(W, H);
    const c = out.getContext("2d");
    const p = PAPER[style];
    const rand = rng(style.length * 977);

    c.fillStyle = p.paper;
    c.fillRect(0, 0, W, H);
    if (style === "carpet" || style === "disco") {
      c.fillStyle = glitter(c, style === "disco");
      c.fillRect(0, 0, W, H);
    }
    for (let i = 0; i < 4200; i++) { // paper speckle
      c.fillStyle = rand() < 0.5 ? "rgba(255,255,255,.09)" : "rgba(60,30,20,.07)";
      c.fillRect(rand() * W, rand() * H, 2, 2);
    }

    shots.forEach((shot, i) => {
      c.drawImage(develop(shot, style, 31 + i), M, photoY(i));
      c.strokeStyle = style === "classic" ? "#1f1c1e" : "rgba(255,255,255,.85)";
      c.lineWidth = style === "classic" ? 4 : 7;
      c.strokeRect(M, photoY(i), PW, PH);
    });

    if (style === "sakura") {
      // Blossoms sit on the frame corners, clear of faces.
      for (let i = 0; i < 4; i++) {
        const y = photoY(i), left = i % 2 === 0;
        const x = left ? M + 8 : W - M - 8, dir = left ? 1 : -1;
        blossom(c, x, y + 8, 58, i);
        blossom(c, x + dir * 74, y - 4, 30, i + 1);
        blossom(c, x - dir * 8, y + 84, 24, i + 2);
        blossom(c, W - x, y + PH - 14, 40, i + 3);
        petal(c, W - x - dir * 30, y + PH - 88, 15, i);
      }
      for (let i = 0; i < 34; i++) {
        const side = i % 2 ? 8 + rand() * 28 : W - 8 - rand() * 28;
        petal(c, side, rand() * H, 9 + rand() * 8, rand() * TAU);
      }
    }

    if (style === "christmas") {
      c.fillStyle = "#fff";
      for (let i = 0; i < 520; i++) { // falling snow, mostly on the paper
        const inMargin = i % 4 !== 0;
        const x = inMargin ? (rand() < 0.5 ? rand() * M : W - rand() * M) : rand() * W;
        c.globalAlpha = 0.5 + rand() * 0.5;
        c.beginPath();
        c.arc(x, rand() * H, 1.5 + rand() * (inMargin ? 5 : 3), 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {
        const y = photoY(i), left = i % 2 === 0;
        snowflake(c, left ? M + 12 : W - M - 12, y + 12, 54, 0.2 * i);
        snowflake(c, left ? M + 90 : W - M - 90, y - 2, 24, 0.5);
        snowflake(c, left ? W - M - 6 : M + 6, y + PH - 30, 36, 0.4);
      }
    }

    if (style === "carpet") {
      c.fillStyle = "#fff6e8"; // film sprocket holes
      for (let y = 30; y < photoY(4) - 30; y += 74) {
        c.fillRect(10, y, 24, 34);
        c.fillRect(W - 34, y, 24, 34);
      }
      for (let i = 0; i < 4; i++) {
        const y = photoY(i), left = i % 2 === 0;
        for (const [x, dy, size] of [[left ? M + 8 : W - M - 8, 14, 150], [left ? M + 86 : W - M - 86, -4, 62], [left ? W - M : M, PH - 20, 96]]) {
          c.save(); c.translate(x, y + dy); c.rotate(i * 0.5 + size); sticker(c, "star", size); c.restore();
        }
      }
    }
    if (style === "disco") {
      const spots = [["disco", 56, 60, 170], ["cherries", 846, 640, 160], ["disco", 850, 1330, 130], ["lips", 66, 1290, 150],
        ["strawberry", 60, 1960, 150], ["disco", 842, 2520, 160], ["heart", 838, 60, 120], ["sparkle", 70, 660, 130]];
      for (const [type, x, y, size] of spots) {
        c.save(); c.translate(x, y); c.rotate(x < 450 ? -0.25 : 0.25); sticker(c, type, size); c.restore();
      }
    }

    // footer: what this strip is, the date and a ♡
    const top = photoY(4) - GAP;
    c.fillStyle = p.ink;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.font = '92px "Shrikhand", cursive';
    c.fillText(p.word, W / 2, top + 108, 610); // narrowed if it would hit the corners
    footerDate(c, date, W / 2, top + 180, p.ink);
    if (style === "christmas") {
      snowflake(c, 76, top + 120, 34, 0);
      snowflake(c, W - 76, top + 120, 34, 0);
    } else if (style === "carpet" || style === "disco") {
      for (const x of [110, W - 110]) {
        c.save(); c.translate(x, top + 110); sticker(c, style === "disco" ? "disco" : "star", 120); c.restore();
      }
    } else if (style === "sakura") {
      blossom(c, 100, top + 120, 48, 0.3);
      blossom(c, W - 100, top + 120, 48, 1.1);
    }
    return out;
  }

  // Little doodle strip in the machine's window.
  function sample(el) {
    const c = el.getContext("2d");
    c.fillStyle = "#fffdf7";
    c.fillRect(0, 0, 200, 560);
    ["disco", "cherries", "lips", "heart"].forEach((type, i) => {
      c.fillStyle = ["#ff8fb3", "#ffd3df", "#45233f", "#b3102f"][i];
      c.fillRect(14, 14 + i * 126, 172, 116);
      c.save();
      c.translate(100, 74 + i * 126);
      sticker(c, type, 82);
      c.restore();
    });
  }

  return { W, H, M, PW, PH, sticker, strip, sample, canvas, builtIn, mine, loadPack, glitterTile, RED };
})();

// The booth: camera, countdown, printing, stickers, download.
(() => {
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), video = $("video"), view = $("strip"), vctx = view.getContext("2d");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let session = 0;      // bumping this cancels whatever the booth was doing
  let stream = null;
  let shots = [];       // four canvases, kept in memory only
  let style = "carpet";
  let stickers = [];    // { type, x, y, size, turn } in strip pixels
  let selected = null;
  let base = null;      // strip without stickers
  const cache = {};
  let date = "";

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const show = (name) => { stage.dataset.screen = name; };

  /* ---------- camera ---------- */
  function stopCamera() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  }

  function card(title, text, button, action) {
    $("cardTitle").textContent = title;
    $("cardText").textContent = text;
    $("cardGo").textContent = button;
    $("cardGo").onclick = () => { Sound.unlock(); action(); };
    $("card").hidden = false;
    $("status").textContent = "";
    $("cardGo").focus();
  }

  const PROBLEMS = {
    NotAllowedError: ["the camera is blocked", "Click the camera or lock icon next to the web address, set Camera to Allow, then try again. On a phone, check your browser's settings for this site."],
    NotFoundError: ["no camera found", "Plug in or switch on a webcam, then try again."],
    NotReadableError: ["your camera is busy", "Another app or tab is using it. Close that, then try again."],
    Unsupported: ["this browser can't open the camera", "Open the booth in Chrome, Safari, Edge or Firefox, over https or from your own computer."],
  };

  async function enterBooth() {
    Sound.unlock();
    const mine = ++session;
    document.querySelector(".machine").classList.add("opening");
    await sleep(reduceMotion.matches ? 0 : 450);
    if (mine !== session) return;
    show("shoot");
    $("card").hidden = true;
    $("count").textContent = "";
    $("status").textContent = "";
    lamps(0);

    if (!navigator.mediaDevices?.getUserMedia) return cameraProblem("Unsupported");
    let allowed = false;
    try { allowed = (await navigator.permissions.query({ name: "camera" })).state === "granted"; } catch { /* not supported everywhere */ }
    if (mine !== session) return;
    if (allowed) return shoot(mine);
    card("can the booth see you, bestie?",
      "It takes 4 photos. They're made and kept right here in your browser and never uploaded.",
      "allow camera", () => shoot(mine));
  }

  function cameraProblem(name) {
    stopCamera();
    const [title, text] = PROBLEMS[name] || ["the camera didn't start", "Check that it's connected, then try again."];
    card(title, text, "try again", () => shoot(++session));
  }

  async function openCamera(mine) {
    $("card").hidden = true;
    $("status").textContent = "waiting for your camera…";
    const got = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
    });
    if (mine !== session) { got.getTracks().forEach((t) => t.stop()); return false; }
    stream = got;
    video.srcObject = got;
    got.getVideoTracks()[0].addEventListener("ended", () => {
      if (stream === got) { session++; cameraProblem("Lost"); }
    });
    await video.play();
    while (!video.videoWidth && mine === session) await sleep(50);
    return mine === session;
  }

  function lamps(n) {
    [...$("lamps").children].forEach((l, i) => l.classList.toggle("on", i < n));
  }

  // Centre crop to 4:3 and mirror, so the photo matches the preview.
  function snap() {
    const c = Art.canvas(Art.PW, Art.PH), x = c.getContext("2d");
    const vw = video.videoWidth, vh = video.videoHeight;
    const cw = Math.min(vw, (vh * 4) / 3), ch = (cw * 3) / 4;
    x.translate(c.width, 0);
    x.scale(-1, 1);
    x.drawImage(video, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, c.width, c.height);
    return c;
  }

  function pop(text) {
    const el = $("count");
    el.textContent = text;
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }

  async function shoot(mine) {
    try {
      if (!(await openCamera(mine))) return;
    } catch (err) {
      if (mine === session) cameraProblem(err.name);
      return;
    }
    const taken = [];
    $("status").textContent = "get ready, it girl…";
    await sleep(1300);
    for (let i = 0; i < 4; i++) {
      if (mine !== session) return;
      $("status").textContent = `pose ${i + 1} of 4`;
      for (const n of [3, 2, 1]) {
        pop(n);
        Sound.beep();
        await sleep(850);
        if (mine !== session) return;
      }
      $("count").textContent = "";
      taken.push(snap());
      Sound.shutter();
      $("flash").classList.remove("go");
      void $("flash").offsetWidth;
      $("flash").classList.add("go");
      lamps(i + 1);
      $("status").textContent = ["ate.", "so cute!", "obsessed.", "that's the one!"][i];
      await sleep(1400);
    }
    if (mine !== session) return;
    stopCamera(); // camera light off as soon as we're done
    shots = taken;
    print(mine);
  }

  /* ---------- strip ---------- */
  function build() {
    const next = (cache[style] ||= Art.strip(shots, style, date));
    // frames can differ in height, so stickers keep their relative spot
    if (base && base.height !== next.height) for (const s of stickers) s.y *= next.height / base.height;
    base = next;
    view.width = next.width;
    view.height = next.height;
    stage.style.setProperty("--ar", next.width / next.height);
    draw();
  }

  function paint(ctx, withSelection) {
    ctx.clearRect(0, 0, base.width, base.height);
    ctx.drawImage(base, 0, 0);
    for (const s of stickers) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.turn);
      Art.sticker(ctx, s.type, s.size);
      if (withSelection && s === selected) {
        ctx.setLineDash([22, 16]);
        ctx.lineWidth = 7;
        for (const [colour, offset] of [["#fff", 0], ["#45233f", 19]]) {
          ctx.strokeStyle = colour;
          ctx.lineDashOffset = offset;
          ctx.strokeRect(-s.size * 0.6, -s.size * 0.6, s.size * 1.2, s.size * 1.2);
        }
      }
      ctx.restore();
    }
  }
  function draw() {
    if (!base) return;
    paint(vctx, true);
    $("edit").classList.toggle("active", !!selected);
  }

  async function print(mine) {
    const now = new Date(), two = (n) => String(n).padStart(2, "0");
    date = `${two(now.getDate())}.${two(now.getMonth() + 1)}.${now.getFullYear()}`;
    Object.keys(cache).forEach((k) => delete cache[k]);
    stickers = [];
    selected = null;
    base = null;
    await ready;
    if (mine !== session) return;
    build();
    show("result");
    stage.classList.add("printing");
    $("panel").inert = true;
    $("resultTitle").textContent = "printing…";

    if (!reduceMotion.matches) {
      const seconds = 3.6, steps = 24;
      Sound.printer(seconds - 0.3);
      // feed, pause, feed: like a real printer
      const frames = [{ transform: "translateY(-101%)", offset: 0 }];
      for (let i = 1; i <= steps; i++) {
        const y = `translateY(${-101 * (1 - i / steps)}%)`;
        frames.push({ transform: y, offset: (i - 0.35) / steps }, { transform: y, offset: i / steps });
      }
      await view.animate(frames, { duration: seconds * 1000 }).finished.catch(() => {});
    }
    if (mine !== session) return;
    Sound.ding();
    stage.classList.remove("printing");
    $("panel").inert = false;
    $("resultTitle").textContent = "you ate that";
  }

  /* ---------- stickers ---------- */
  function toStrip(e) {
    const r = view.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * Art.W, y: ((e.clientY - r.top) / r.height) * base.height };
  }
  const keepInside = (s) => {
    s.x = Math.min(base.width, Math.max(0, s.x));
    s.y = Math.min(base.height, Math.max(0, s.y));
  };
  function add(type, at) {
    const n = stickers.length;
    // Tapped stickers land on alternating photo corners, away from faces.
    const spot = at || { x: n % 2 ? 180 : 720, y: base.height * (0.09 + (n % 4) * 0.23) + Math.floor(n / 4) * 70 };
    selected = { type, x: spot.x, y: spot.y, size: 260, turn: n % 2 ? -0.22 : 0.22 };
    keepInside(selected);
    stickers.push(selected);
    draw();
  }
  function hit(p) {
    for (let i = stickers.length - 1; i >= 0; i--) {
      const s = stickers[i];
      // fingers need a bigger target than the drawing on a small strip
      const min = (22 / view.getBoundingClientRect().width) * Art.W;
      if (Math.hypot(p.x - s.x, p.y - s.y) < Math.max(s.size * 0.55, min)) return s;
    }
    return null;
  }

  let drag = null;
  view.addEventListener("pointerdown", (e) => {
    const p = toStrip(e);
    selected = hit(p);
    if (selected) {
      stickers.push(...stickers.splice(stickers.indexOf(selected), 1)); // bring to front
      drag = { dx: p.x - selected.x, dy: p.y - selected.y };
      view.setPointerCapture(e.pointerId);
      view.classList.add("dragging");
    }
    draw();
  });
  view.addEventListener("pointermove", (e) => {
    if (!drag || !selected) return;
    const p = toStrip(e);
    selected.x = p.x - drag.dx;
    selected.y = p.y - drag.dy;
    keepInside(selected);
    draw();
  });
  const drop = () => { drag = null; view.classList.remove("dragging"); };
  view.addEventListener("pointerup", drop);
  view.addEventListener("pointercancel", drop);

  // Tray: tap to add, or drag onto the strip.
  function trayButton(type) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.sticker = type;
    button.setAttribute("aria-label", `Add ${type.replace("my:", "")} sticker`);
    $("tray").appendChild(button);
    const icon = Art.canvas(144, 144), ic = icon.getContext("2d");
    ic.translate(72, 72);
    Art.sticker(ic, type, 100);
    button.appendChild(icon);

    let from = null, ghost = null;
    const end = () => { ghost?.remove(); ghost = from = null; };
    button.addEventListener("pointerdown", (e) => {
      from = { x: e.clientX, y: e.clientY };
      button.setPointerCapture(e.pointerId);
    });
    button.addEventListener("pointermove", (e) => {
      if (!from) return;
      if (!ghost && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) {
        ghost = Art.canvas(144, 144);
        ghost.getContext("2d").drawImage(icon, 0, 0);
        ghost.className = "ghost";
        document.body.appendChild(ghost);
      }
      if (ghost) Object.assign(ghost.style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
    });
    button.addEventListener("pointerup", (e) => {
      if (ghost) {
        const r = view.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) add(type, toStrip(e));
      } else if (from) add(type);
      end();
    });
    button.addEventListener("pointercancel", end);
    button.addEventListener("click", (e) => { if (e.detail === 0) add(type); }); // keyboard
  }

  function edit(action) {
    if (!selected) return;
    if (action === "bigger") selected.size = Math.min(520, selected.size * 1.18);
    if (action === "smaller") selected.size = Math.max(90, selected.size / 1.18);
    if (action === "turn") selected.turn += Math.PI / 12;
    if (action === "remove") {
      stickers.splice(stickers.indexOf(selected), 1);
      selected = null;
    }
    draw();
  }
  $("edit").addEventListener("click", (e) => {
    const b = e.target.closest("[data-edit]");
    if (b) edit(b.dataset.edit);
  });

  /* ---------- buttons ---------- */
  const NAMES = { carpet: "red carpet", disco: "disco", classic: "classic b&w", film: "soft film", sakura: "sakura", christmas: "christmas" };
  function styleButton(id, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.style = id;
    b.setAttribute("aria-pressed", id === style);
    b.append(document.createElement("i"), label);
    $("styles").appendChild(b);
  }

  // Wall decorations around the machine.
  function decorate(types) {
    const box = $("decor");
    box.textContent = "";
    types.slice(0, box.dataset.spots | 0 || 12).forEach((type) => {
      const c = Art.canvas(300, 300), x = c.getContext("2d");
      x.translate(150, 150);
      Art.sticker(x, type, 270);
      box.appendChild(c);
    });
  }

  async function setUp() {
    await Promise.all(['700 90px "Gaegu"', '90px "Shrikhand"'].map((f) => document.fonts.load(f))).catch(() => {});
    await Art.loadPack().catch(() => {});
    const own = [...Art.mine.stickers.keys()];
    for (const [id] of Art.mine.frames) styleButton(id, id.replace("my:", ""));
    if (Art.mine.frames.size) {
      style = [...Art.mine.frames.keys()][0];
    }
    for (const [id, label] of Object.entries(NAMES)) styleButton(id, label);
    [...own, ...Art.builtIn].forEach(trayButton);
    decorate(own.length >= 12 ? ["my:girls just wanna have fun", "my:disco sign", "my:cherry", "my:lips", "my:disco ball", "my:strawberry",
      "my:martini", "my:sequin heart", "my:chilli", "my:CD", "my:disco lime", "my:sun"] :
      ["girls", "disco", "cherries", "lips", "cd", "strawberry", "martini", "heart", "chilli", "star", "lime", "bow"]);
    Art.sample($("sample"));
    const ball = $("ball").getContext("2d");
    ball.translate(150, 150);
    Art.sticker(ball, "disco", 270);
    document.documentElement.style.setProperty("--glitter", `url(${Art.glitterTile(Art.RED).toDataURL()})`);
  }
  const ready = setUp();

  $("styles").addEventListener("click", (e) => {
    const b = e.target.closest("[data-style]");
    if (!b) return;
    style = b.dataset.style;
    for (const other of $("styles").children) other.setAttribute("aria-pressed", other === b);
    build();
  });

  $("download").addEventListener("click", () => {
    const out = Art.canvas(base.width, base.height);
    paint(out.getContext("2d"), false);
    out.toBlob((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `photobooth-${style}-${date}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }, "image/png");
  });

  $("retake").addEventListener("click", enterBooth);
  $("start").addEventListener("click", enterBooth);
  $("back").addEventListener("click", leave);
  function leave() {
    session++;
    stopCamera();
    document.querySelector(".machine").classList.remove("opening");
    show("home");
  }
  addEventListener("pagehide", stopCamera);

  /* ---------- screen recording modes ---------- */
  function record(ratio) {
    stage.dataset.ratio = ratio;
    const full = document.documentElement.requestFullscreen?.();
    full?.catch(() => {}); // iPhone has no page full screen; the ratio still applies
  }
  function stopRecording() {
    delete stage.dataset.ratio;
    if (document.fullscreenElement) document.exitFullscreen();
  }
  document.querySelector(".record").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ratio]");
    if (b) record(b.dataset.ratio);
  });
  $("exit").addEventListener("click", stopRecording);
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) delete stage.dataset.ratio;
  });
  let pointing;
  stage.addEventListener("pointermove", () => {
    stage.classList.add("pointing");
    clearTimeout(pointing);
    pointing = setTimeout(() => stage.classList.remove("pointing"), 1200);
  });

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "r") record("16:9");
    else if (k === "v") record("9:16");
    else if (k === "escape") stopRecording();
    else if (selected && stage.dataset.screen === "result") {
      const move = { arrowleft: [-20, 0], arrowright: [20, 0], arrowup: [0, -20], arrowdown: [0, 20] }[k];
      if (move) { selected.x += move[0]; selected.y += move[1]; keepInside(selected); draw(); e.preventDefault(); }
      else if (k === "delete" || k === "backspace") edit("remove");
      else if (k === "+" || k === "=") edit("bigger");
      else if (k === "-") edit("smaller");
    }
  });

})();

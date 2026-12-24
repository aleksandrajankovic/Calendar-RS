// "Kadar" za slavljeničke dane (31.12, 1.1, 14.1; praznici imaju mirnu scenu, calm.js): umesto da se Rive pusti sitno u kartici,
// ekran se zamrači (letterbox trake), predmet doleti u sredinu i naraste, Rive se pusti u punoj veličini,
// na udar (čep / poklopac) blesak + udarni talas + trzaj kamere + konfete preko celog ekrana + naslov dana.
// Posle udara iskoči grebalica, a konfete padaju još malo preko nje.
// Klik bilo gde preskače na grebalicu.

const PUSH = 520; // ms: predmet leti iz kartice u sredinu

const MOODS = {
  // šampanjac: mehurići se dižu, top konfete iz čepa
  champagne: { amb: "bubbles", burst: "cannon", colors: ["#f5c451", "#ffe08a", "#fff7d6", "#c9962e", "#ffffff"], tint: "rgba(245,196,81,.18)" },
  // 1.1: zlatna prašina, konfete na sve strane + zlatna kiša
  gold: { amb: "dust", burst: "radial", colors: ["#f5c451", "#ffe08a", "#fff7d6", "#c9962e", "#e8283c"], tint: "rgba(245,196,81,.16)" },
};

const vibrate = (p) => {
  try {
    navigator.vibrate?.(p);
  } catch {}
};

// Visina koja se zaista vidi: sajt u iframe-u odseče dno (--ny-cut postavlja CalendarNewYear)
export const viewH = () => innerHeight - (parseFloat(document.documentElement.style.getPropertyValue("--ny-cut")) || 0);

// Sloj scene mora u isti roditelj kao pop-up: pop-up je unutar z-10 omotača, pa bi sloj na body-ju
// bio IZNAD njega bez obzira na z-index
export const sceneRoot = () => document.getElementById("promo-modal")?.parentElement || document.body;

// Gde predmet završava: ikonica naraste na ~polovinu visine ekrana, centar malo iznad sredine
export function cinemaTarget(rect, size = 0.36) {
  const vw = innerWidth;
  const vh = viewH();
  const th = Math.min(vh * size, ((vw * 1.15) * rect.height) / rect.width, 520);
  const s = th / rect.height;
  return { s, cx: vw / 2, cy: vh * 0.47, th };
}

export function startCinema({ rect, layer, cfg, title, font, onSkip }) {
  const mood = MOODS[cfg.mood] || MOODS.gold;
  const t = cinemaTarget(rect, cfg.size);

  // ---- sloj sa Rive-om: FLIP iz kartice u sredinu (canvas je već u konačnoj veličini, da ne bude mutan)
  const L0 = parseFloat(layer.style.left);
  const T0 = parseFloat(layer.style.top);
  const W0 = parseFloat(layer.style.width);
  const H0 = parseFloat(layer.style.height);
  const rcx = rect.left + rect.width / 2;
  const rcy = rect.top + rect.height / 2;
  const W1 = W0 * t.s;
  const H1 = H0 * t.s;
  const L1 = t.cx - (rcx - L0) * t.s;
  const T1 = t.cy - (rcy - T0) * t.s;
  Object.assign(layer.style, { left: `${L1}px`, top: `${T1}px`, width: `${W1}px`, height: `${H1}px`, transformOrigin: "0 0" });

  // ---- scena
  const stage = document.createElement("div");
  stage.className = "gc-stage";
  stage.setAttribute("aria-hidden", "true");
  stage.style.setProperty("--cx", `${t.cx}px`);
  stage.style.setProperty("--cy", `${t.cy}px`);
  stage.style.setProperty("--tint", mood.tint);
  if (font) stage.style.setProperty("--gc-font", font);
  let n = 0;
  const letters = (title.text || "")
    .split(" ")
    .map((w) => `<span class="gc-w">${[...w].map((ch) => `<i style="--i:${n++}">${ch}</i>`).join("")}</span>`)
    .join(" ");
  stage.innerHTML = `
    <div class="gc-dim"></div>
    <div class="gc-rays"></div>
    <canvas class="gc-amb"></canvas>
    <div class="gc-bar gc-bar--t"></div><div class="gc-bar gc-bar--b"></div>
    <div class="gc-ring"></div>
    <div class="gc-flash"></div>
    <div class="gc-title"><small>${title.kicker || ""}</small><b>${letters}</b></div>`;
  sceneRoot().append(stage);
  stage.append(layer); // predmet je deo scene (trese se sa njom)
  layer.style.zIndex = "1";
  stage.querySelector(".gc-title").style.top = `${Math.min(viewH() * 0.91 - 112, t.cy + t.th * 0.54)}px`;
  requestAnimationFrame(() => stage.classList.add("is-in"));

  layer.animate(
    [
      { transform: `translate(${L0 - L1}px, ${T0 - T1}px) scale(${1 / t.s})` },
      { transform: "translate(0,0) scale(1.03)", offset: 0.75 },
      { transform: "none" },
    ],
    { duration: PUSH, easing: "cubic-bezier(.2,.85,.25,1)", fill: "both" },
  );

  // ---- čestice: ambijent (u sceni) i konfete (iznad pop-upa, da padaju preko grebalice)
  const amb = particles(stage.querySelector(".gc-amb"));
  const fxCanvas = document.createElement("canvas");
  fxCanvas.className = "gc-fx";
  fxCanvas.setAttribute("aria-hidden", "true");
  sceneRoot().append(fxCanvas);
  const fx = particles(fxCanvas);
  ambient(amb, mood.amb, t);

  const skip = (e) => {
    e.preventDefault();
    onSkip?.();
  };
  stage.addEventListener("pointerdown", skip);

  const shake = (power, ms = 260) =>
    stage.animate(
      [0, 1, 2, 3, 4, 5].map((k) => ({
        transform: k === 5 ? "none" : `translate(${(Math.random() - 0.5) * power}px, ${(Math.random() - 0.5) * power}px) rotate(${(Math.random() - 0.5) * power * 0.08}deg)`,
      })),
      { duration: ms, easing: "ease-out" },
    );

  const titleEl = stage.querySelector(".gc-title");
  let exited = false;
  return {
    push: PUSH,
    // drmanje flaše / poklona
    nudge(k = 1) {
      shake(5 + 4 * k, 220);
      vibrate(15);
    },
    // udar: čep pukne / poklopac odleti
    hit() {
      const ox = t.cx;
      const oy = cfg.origin === "top" ? t.cy - t.th * 0.5 : t.cy - t.th * 0.12;
      stage.style.setProperty("--ox", `${ox}px`);
      stage.style.setProperty("--oy", `${oy}px`);
      stage.classList.add("is-hit");
      titleEl.classList.add("is-shown");
      shake(26, 420);
      vibrate([40, 30, 80]);
      burst(fx, mood, ox, oy);
    },
    exit() {
      if (exited) return;
      exited = true;
      stage.removeEventListener("pointerdown", skip);
      stage.classList.add("is-out");
      setTimeout(() => {
        amb.stop();
        stage.remove();
      }, 700);
      // konfete padaju još malo preko grebalice, pa nestaju
      setTimeout(() => fxCanvas.classList.add("is-out"), 1600);
      setTimeout(() => {
        fx.stop();
        fxCanvas.remove();
      }, 2300);
    },
  };
}

// ---------------- mali motor za čestice ----------------
export function particles(canvas) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = innerWidth;
  const H = innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  const list = [];
  let raf = 0;
  let last = performance.now();
  let emitters = [];
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    emitters.forEach((e) => e(dt));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.age += dt;
      if (p.age > p.life || p.y > H + 60 || p.y < -200) {
        list.splice(i, 1);
        continue;
      }
      p.vx *= 1 - p.drag * dt;
      p.vy = p.vy * (1 - p.drag * dt) + p.g * dt;
      p.x += (p.vx + Math.sin(p.age * p.wf + p.ph) * p.wob) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.flip += p.vf * dt;
      const fade = Math.min(1, (p.life - p.age) / 0.5, p.age / (p.fadeIn || 0.0001));
      ctx.globalAlpha = Math.max(0, fade) * p.a;
      p.draw(ctx, p);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return {
    add(o) {
      list.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, age: 0, life: 2, rot: 0, vr: 0, flip: 0, vf: 0, wob: 0, wf: 0, ph: Math.random() * 6.28, a: 1, s: 4, ...o });
    },
    emit(fn) {
      emitters.push(fn);
    },
    stop() {
      cancelAnimationFrame(raf);
      emitters = [];
    },
    W,
    H,
  };
}

const R = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// konfeta: pravougaonik koji se "okreće" (3D), naličje tamnije
function drawConfetti(ctx, p) {
  const c = Math.cos(p.flip);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(1, Math.abs(c) < 0.08 ? 0.08 : c);
  ctx.fillStyle = c > 0 ? p.col : shade(p.col);
  ctx.fillRect(-p.s, -p.s * 0.55, p.s * 2, p.s * 1.1);
  ctx.restore();
}
// traka (serpentina): talasasta linija koja se vijori
function drawRibbon(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot * 0.3);
  ctx.strokeStyle = p.col;
  ctx.lineWidth = p.s * 0.32;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i <= 7; i++) {
    const y = i * p.s * 1.4;
    const x = Math.sin(i * 0.9 + p.flip) * p.s * 1.6;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}
function drawGlow(ctx, p) {
  const r = p.s * (p.tw ? 0.7 + 0.3 * Math.sin(p.age * p.tw + p.ph) : 1);
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
  g.addColorStop(0, p.col);
  g.addColorStop(0.35, p.col);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 3, 0, 6.2832);
  ctx.fill();
}
function drawBubble(ctx, p) {
  ctx.strokeStyle = "rgba(255,240,200,.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.s, 0, 6.2832);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.beginPath();
  ctx.arc(p.x - p.s * 0.35, p.y - p.s * 0.35, p.s * 0.25, 0, 6.2832);
  ctx.fill();
}
const shadeCache = {};
function shade(hex) {
  if (shadeCache[hex]) return shadeCache[hex];
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v * 0.6);
  return (shadeCache[hex] = `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`);
}

export function ambient(P, kind, t) {
  let acc = 0;
  const rate = { bubbles: 26, dust: 30, hearth: 7, calmGold: 9 }[kind] || 20;
  // odmah malo čestica da scena nije prazna
  const spawn = (warm) => {
    const x = R(0, P.W);
    if (kind === "bubbles") P.add({ x: R(t.cx - t.th * 0.9, t.cx + t.th * 0.9), y: warm ? R(t.cy, P.H) : P.H + 10, vy: R(-120, -60), wob: R(10, 30), wf: R(2, 5), s: R(1.5, 5), life: 6, a: R(0.4, 0.9), draw: drawBubble });
    else if (kind === "hearth") P.add({ x, y: warm ? R(P.H * 0.45, P.H) : P.H + 10, vy: R(-48, -22), wob: R(6, 18), wf: R(0.5, 1.4), s: R(0.8, 1.9), life: R(5, 8), fadeIn: 0.8, a: R(0.5, 0.95), tw: R(2, 5), col: pick(["#ffb347", "#ff9440", "#ffd27a"]), draw: drawGlow });
    else if (kind === "calmGold") P.add({ x, y: warm ? R(0, P.H) : -10, vy: R(18, 42), wob: R(6, 16), wf: R(0.4, 1), s: R(0.8, 2.2), life: 30, fadeIn: 0.8, a: R(0.35, 0.85), col: pick(["#fff7d6", "#ffe08a"]), draw: drawGlow });
    else P.add({ x, y: warm ? R(0, P.H) : R(0, P.H), vx: R(-8, 8), vy: R(-14, 6), s: R(0.8, 2), life: R(2, 4), fadeIn: 0.6, a: R(0.5, 1), tw: R(4, 10), col: pick(["#ffe08a", "#fff7d6", "#f5c451"]), draw: drawGlow });
  };
  for (let i = 0; i < rate * 1.2; i++) spawn(true);
  P.emit((dt) => {
    acc += dt * rate;
    while (acc > 1) {
      acc--;
      spawn(false);
    }
  });
}

function burst(P, mood, ox, oy) {
  const cols = mood.colors;
  const conf = (o) => P.add({ draw: drawConfetti, col: pick(cols), drag: 1.6, g: 520, vr: R(-8, 8), vf: R(6, 14), wob: R(20, 60), wf: R(2, 5), life: R(2.4, 3.6), ...o });
  if (mood.burst === "cannon") {
    // top iz grla flaše: uzak snop naviše + šire rasipanje, pa kiša
    for (let i = 0; i < 160; i++) {
      const a = -Math.PI / 2 + R(-0.55, 0.55) * (i < 70 ? 0.6 : 1.6);
      const v = R(700, 1500);
      const near = Math.random() < 0.18; // bliže kameri: veće i brže
      conf({ x: ox + R(-6, 6), y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: near ? R(7, 11) : R(3, 6), drag: near ? 1.2 : 1.8 });
    }
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + R(-0.7, 0.7);
      const v = R(600, 1100);
      P.add({ draw: drawRibbon, col: pick(cols), x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, g: 380, vf: R(4, 8), s: R(5, 8), life: R(2.6, 3.4) });
    }
    for (let i = 0; i < 40; i++) P.add({ draw: drawGlow, col: "#fff7d6", x: ox, y: oy, vx: R(-260, 260), vy: R(-700, -200), drag: 2.5, g: 300, s: R(1, 2.4), life: R(0.8, 1.4) });
    rain(P, cols, 90, 350);
  } else {
    // radijalno iz poklona + zlatna kiša odozgo
    for (let i = 0; i < 150; i++) {
      const a = R(0, 6.2832);
      const v = R(300, 1200);
      const near = Math.random() < 0.15;
      conf({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250, s: near ? R(7, 11) : R(3, 6) });
    }
    for (let i = 0; i < 50; i++) P.add({ draw: drawGlow, col: "#fff7d6", x: ox, y: oy, vx: R(-500, 500), vy: R(-600, 300), drag: 2.5, g: 200, s: R(1, 2.6), life: R(0.8, 1.6) });
    rain(P, cols, 110, 250);
  }
}

function rain(P, cols, n, delay) {
  setTimeout(() => {
    for (let i = 0; i < n; i++)
      P.add({ draw: drawConfetti, col: pick(cols), x: R(-20, P.W + 20), y: R(-160, -10), vx: R(-40, 40), vy: R(60, 200), g: 140, drag: 0.6, vr: R(-5, 5), vf: R(5, 11), wob: R(20, 50), wf: R(1, 3), s: R(3, 6.5), life: R(3, 4.5) });
  }, delay);
}

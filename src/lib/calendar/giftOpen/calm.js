// Mirna scena za praznike (6.1, 7.1): bez blica, trzaja kamere, bioskopskih traka i konfeta.
// Veče se spusti, poklon polako dođe u sredinu, udahne, poklopac se meko podigne, a iz kutije izađe toplo svetlo.
// Čestitka se pojavi iz mraka, pa iskoči grebalica. Klik bilo gde preskače na grebalicu.
import { ambient, particles, sceneRoot, viewH } from "./cinema";

// ms od klika
const T = { open: 1050, title: 1300, end: 3000 };

const MOODS = {
  hearth: { amb: "hearth", glow: "255,150,60" }, // Badnje veče: žar ognjišta, retke varnice
  nativity: { amb: "calmGold", glow: "255,226,150" }, // Božić: vitlejemska zvezda, zlatni sneg
};

// Otvoren poklon je u svojoj slici manji od zatvorenog — razmera i pomeraj da se kutije poklope
const OPEN_BOX = { left: -0.395, top: -0.619, size: 1.608 };

export function startCalm({ rect, cfg, closedSrc, openSrc, font, onReveal, onDone }) {
  const mood = MOODS[cfg.mood] || MOODS.nativity;
  const H = viewH();
  const size = Math.min(H * 0.27, innerWidth * 0.52, 300);
  const cx = innerWidth / 2;
  const cy = H * 0.5;

  const stage = document.createElement("div");
  stage.className = `gc-stage calm calm--${cfg.mood}`;
  stage.setAttribute("aria-hidden", "true");
  const vars = { "--cx": `${cx}px`, "--cy": `${cy}px`, "--s": `${size}px`, "--glow": mood.glow };
  Object.entries(vars).forEach(([k, v]) => stage.style.setProperty(k, v));
  if (font) stage.style.setProperty("--gc-font", font);
  const px = (v) => `${v * 100}%`;
  const openStyle = `left:${px(OPEN_BOX.left)};top:${px(OPEN_BOX.top)};width:${px(OPEN_BOX.size)}`;
  stage.innerHTML = `
    <div class="calm-sky"></div>
    ${cfg.mood === "nativity" ? '<div class="calm-star"><i></i></div>' : ""}
    <canvas class="gc-amb"></canvas>
    <div class="calm-halo"></div>
    <div class="calm-gift">
      <img class="calm-open calm-open--box" style="${openStyle}" src="${openSrc}" alt="">
      <div class="calm-light"></div>
      <img class="calm-open calm-open--lid" style="${openStyle}" src="${openSrc}" alt="">
      <img class="calm-closed" src="${closedSrc}" alt="">
    </div>
    <div class="gc-title calm-title"><small></small><b></b></div>`;
  stage.querySelector(".calm-title small").textContent = cfg.kicker || "";
  stage.querySelector(".calm-title b").textContent = cfg.title || "";
  const titleEl = stage.querySelector(".gc-title");
  titleEl.style.top = `${cy + size * 0.5 + 26}px`;
  sceneRoot().append(stage);

  // poklon polako doleti iz kartice
  const gift = stage.querySelector(".calm-gift");
  gift.animate(
    [
      { transform: `translate(${rect.left + rect.width / 2 - cx}px, ${rect.top + rect.height / 2 - cy}px) scale(${rect.width / size})` },
      { transform: "none" },
    ],
    { duration: 850, easing: "cubic-bezier(.45,.05,.25,1)", fill: "backwards" },
  );
  requestAnimationFrame(() => stage.classList.add("is-in"));

  const amb = particles(stage.querySelector(".gc-amb"));
  ambient(amb, mood.amb, { cx, cy, th: size });

  let exited = false;
  const timers = [];
  const exit = () => {
    if (exited) return;
    exited = true;
    timers.forEach(clearTimeout);
    stage.removeEventListener("pointerdown", skip);
    stage.classList.add("is-leaving");
    setTimeout(() => {
      onReveal();
      stage.classList.add("is-out");
    }, 200);
    setTimeout(() => {
      amb.stop();
      stage.remove();
      onDone();
    }, 850);
  };
  const skip = (e) => {
    e.preventDefault();
    exit();
  };
  stage.addEventListener("pointerdown", skip);
  timers.push(
    setTimeout(() => stage.classList.add("is-open"), T.open),
    setTimeout(() => stage.classList.add("is-title"), T.title),
    setTimeout(exit, T.end),
  );
}

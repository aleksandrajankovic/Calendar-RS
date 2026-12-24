// Animacija otvaranja poklona preko ikonice dana, pre pop-upa sa grebalicom.
// Rive (ako /rive/poklon.riv postoji i učitan je unapred), inače CSS verzija.
import { GIFT_OPEN, giftFor } from "./giftOpenConfig";
import { getOpenedDays } from "@/lib/calendar/calendarProgress";
import { startCinema, cinemaTarget, sceneRoot } from "./cinema";
import { startCalm } from "./calm";

const rivePrep = new Map(); // src → Promise<{ mod, buf } | null>
let runtimePrep = null; // Promise<mod | null>

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function giftOpenApplies(entry) {
  if (!GIFT_OPEN.enabled || !isGiftDay(entry) || reducedMotion()) return false;
  if (GIFT_OPEN.onlyFirstTime && getOpenedDays(entry.year, entry.month).has(entry.day)) return false;
  return true;
}

const isGiftDay = (d) => !!d?.hasPromo && (!GIFT_OPEN.onlyScratch || !!(d.scratch || d.promo?.scratch));

// Otvoreni (ogrebani) dani: ikonica postaje otvoren poklon — odmah pri učitavanju i čim se dan ogrebe
export function showOpenedGifts(root, days) {
  const first = days.find((d) => d.year != null && d.month != null);
  if (!GIFT_OPEN.enabled || !first) return;

  const apply = (day) => {
    const src = giftFor(days.find((d) => d.day === day) || first).openedIcon;
    if (!src) return;
    // data-gift-managed: novogodišnja tema sama menja ikonicu (React), ne diramo je ovde
    root.querySelectorAll(`[data-day-button][data-day="${day}"] img[data-promo-icon]:not([data-gift-managed])`).forEach((img) => {
      if (img.dataset.giftOpened) return;
      img.dataset.giftOpened = "1";
      img.removeAttribute("srcset"); // next/image srcset bi vratio staru ikonicu
      img.removeAttribute("sizes");
      img.src = src;
    });
  };

  const opened = getOpenedDays(first.year, first.month);
  days.forEach((d) => isGiftDay(d) && opened.has(d.day) && apply(d.day));

  window.addEventListener("mb-day-opened", (e) => {
    const { year, month, day } = e.detail || {};
    if (year !== first.year || month !== first.month) return;
    if (isGiftDay(days.find((d) => d.day === day))) apply(day);
  });
}

// Slike se drže u memoriji (referenca), inače ih browser ponovo proverava na serveru kad zatrebaju
const kept = new Map();
function preloadImg(src) {
  if (!src || kept.has(src)) return;
  const im = new Image();
  im.src = src;
  im.decode?.().catch(() => {});
  kept.set(src, im);
}

// Učitaj Rive unapred (u pozadini), da klik nema kašnjenje. Bez fajla → CSS verzija.
export function prepareGiftOpen(days) {
  if (!GIFT_OPEN.enabled) return;
  const srcs = new Set();
  days.forEach((d) => {
    if (!giftOpenApplies(d)) return;
    const g = giftFor(d);
    preloadImg(g.openedIcon); // da u pop-upu i kartici ne kasni
    preloadImg(g.heroOpenedIcon);
    if (!g.calm) srcs.add(g.src); // mirna scena ne koristi Rive
  });
  srcs.forEach((src) => {
    if (!rivePrep.has(src)) rivePrep.set(src, idle(() => loadRive(src)));
  });
}

const idle = (fn) =>
  new Promise((res) => {
    const go = () => fn().then(res);
    if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 3000 });
    else setTimeout(go, 1500);
  });

function loadRuntime() {
  runtimePrep ||= import("@rive-app/canvas")
    .then(async (mod) => {
      mod.RuntimeLoader.setWasmUrl("/rive/rive.wasm");
      await new Promise((res) => mod.RuntimeLoader.getInstance(res)); // WASM spreman
      return mod;
    })
    .catch(() => null);
  return runtimePrep;
}

const loadRive = (src) =>
  fetch(src)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then(async (buf) => {
      if (!buf) return null;
      const mod = await loadRuntime();
      return mod ? { mod, buf } : null;
    })
    .catch(() => null);

// Pravougaonik koji slika stvarno zauzima (object-fit / object-position)
function contentRect(img) {
  const b = img.getBoundingClientRect();
  const cs = getComputedStyle(img);
  // bez padding-a (lopta u football temi ima razmak od ivice kruga)
  const pl = parseFloat(cs.paddingLeft) || 0;
  const pt = parseFloat(cs.paddingTop) || 0;
  const r = {
    left: b.left + pl,
    top: b.top + pt,
    width: b.width - pl - (parseFloat(cs.paddingRight) || 0),
    height: b.height - pt - (parseFloat(cs.paddingBottom) || 0),
  };
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (!nw || !nh) return r;
  let w = r.width;
  let h = r.height;
  if (cs.objectFit === "contain" || cs.objectFit === "cover" || cs.objectFit === "scale-down") {
    const s = (cs.objectFit === "cover" ? Math.max : Math.min)(r.width / nw, r.height / nh);
    w = nw * s;
    h = nh * s;
  }
  const [px = "50%", py = "50%"] = cs.objectPosition.split(" ");
  const off = (v, free) => (v.endsWith("%") ? (free * parseFloat(v)) / 100 : parseFloat(v) || 0);
  return { left: r.left + off(px, r.width - w), top: r.top + off(py, r.height - h), width: w, height: h };
}

// Rive sloj tako da ikonica pada tačno na deo animacije iconBox = [x0, y0, x1, y1] (udeo kvadratnog artboarda)
// — za animacije gde predmet nije u sredini (šampanjac: flaša dole, konfete iznad)
function makeLayerBox(rect, [x0, y0, x1, y1]) {
  const w = rect.width / (x1 - x0);
  const h = rect.height / (y1 - y0);
  const el = document.createElement("div");
  el.className = "gift-open";
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, { left: `${rect.left - x0 * w}px`, top: `${rect.top - y0 * h}px`, width: `${w}px`, height: `${h}px` });
  sceneRoot().append(el);
  return el;
}

function makeLayer(rect, pad = 0) {
  const el = document.createElement("div");
  el.className = "gift-open";
  el.setAttribute("aria-hidden", "true");
  const size = Math.max(rect.width, rect.height) * (1 + 2 * pad);
  Object.assign(el.style, pad
    ? {
        left: `${rect.left + rect.width / 2 - size / 2}px`,
        top: `${rect.top + rect.height / 2 - size / 2}px`,
        width: `${size}px`,
        height: `${size}px`,
      }
    : { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  sceneRoot().append(el);
  return el;
}

// Pušta animaciju; onReveal se zove kad treba otvoriti pop-up. Vraća false ako nema šta da se animira.
export function playGiftOpen(btn, { onReveal, entry }) {
  const img = btn.querySelector("img[data-promo-icon]");
  if (!img || !img.complete || !img.naturalWidth) return false;
  const rect = contentRect(img);
  const src = img.currentSrc || img.src;

  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    onReveal();
  };
  const restore = () => {
    img.style.visibility = "";
  };

  const runCss = () => {
    const layer = makeLayer(rect);
    layer.style.setProperty("--split", `${GIFT_OPEN.lidSplit * 100}%`);
    layer.style.setProperty("--r", `${rect.width * 0.75}px`); // domet iskri
    layer.innerHTML = `
      <div class="gift-open__body">
        <div class="gift-open__part gift-open__box"><img alt="" src="${src}"></div>
        <div class="gift-open__part gift-open__lid"><img alt="" src="${src}"></div>
        <div class="gift-open__glow"></div>
        <div class="gift-open__sparks">${"<i></i>".repeat(9)}</div>
      </div>`;
    img.style.visibility = "hidden";
    setTimeout(reveal, GIFT_OPEN.revealAfter);
    setTimeout(() => {
      restore();
      layer.remove();
    }, GIFT_OPEN.revealAfter + 600);
  };

  const gift = giftFor(entry);
  if (gift.calm) {
    img.style.visibility = "hidden";
    const font = getComputedStyle(document.querySelector(".ny-hero__title") || document.body).fontFamily;
    startCalm({ rect, cfg: gift.calm, closedSrc: src, openSrc: gift.openedIcon, font, onReveal: reveal, onDone: restore });
    return true;
  }
  const prepP = rivePrep.get(gift.src);
  if (!prepP) {
    runCss();
    return true;
  }

  // Rive je možda još u učitavanju — ne čekamo: ako nije spreman odmah, CSS
  let settled = false;
  prepP.then((prep) => {
    if (settled) return;
    settled = true;
    if (!prep) return runCss();
    runRive(prep, rect, src, img, gift.rive, { reveal, restore, fallback: runCss, cinema: gift.cinema });
  });
  setTimeout(() => {
    if (!settled) {
      settled = true;
      runCss();
    }
  }, 0);
  return true;
}

function runRive({ mod, buf }, rect, src, img, cfg, { reveal, restore, fallback, cinema }) {
  const { Rive, Layout, Fit, Alignment, decodeImage } = mod;
  const layer = cfg.iconBox ? makeLayerBox(rect, cfg.iconBox) : makeLayer(rect, (1 / cfg.iconScale - 1) / 2);
  const canvas = document.createElement("canvas");
  layer.append(canvas);
  if (cinema) {
    // kadar: canvas odmah u konačnoj (velikoj) veličini, da Rive ne bude mutan kad naraste
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const { s } = cinemaTarget(rect, cinema.size);
    canvas.width = Math.round(parseFloat(layer.style.width) * s * dpr);
    canvas.height = Math.round(parseFloat(layer.style.height) * s * dpr);
  }

  let rive = null;
  let done = false;
  let cin = null;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const finish = (ok) => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    if (cin) {
      cin.exit();
      setTimeout(reveal, 180); // predmet se prvo ugasi, pa izađe pop-up (da se ne preklapaju)
      setTimeout(() => {
        restore();
        rive?.cleanup();
      }, 780);
      return;
    }
    if (!ok) {
      layer.remove();
      restore();
      fallback();
      return;
    }
    reveal();
    setTimeout(() => {
      restore();
      rive?.cleanup();
      layer.remove();
    }, 600);
  };

  let iconReady = Promise.resolve();
  try {
    rive = new Rive({
      buffer: buf.slice(0),
      canvas,
      stateMachine: cfg.stateMachine,
      autoplay: true,
      autoBind: true, // view model iz fajla (signal "open" je trigger u view modelu)
      layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
      // slika "ikonica" iz fajla se menja ikonicom dana iz admina
      assetLoader: (asset) => {
        if (!asset.isImage || !asset.name.startsWith(cfg.imageAsset)) return false;
        iconReady = fetch(src)
          .then((r) => r.arrayBuffer())
          .then((b) => decodeImage(new Uint8Array(b)))
          .then((image) => {
            asset.setRenderImage(image);
            image.unref?.();
          });
        return true;
      },
      onLoad: async () => {
        try {
          if (!cinema) rive.resizeDrawingSurfaceToCanvas();
          // novi Rive: trigger u view modelu; stari fajlovi: state machine input
          const vmTrigger = rive.viewModelInstance?.trigger(cfg.trigger);
          const input = vmTrigger ? null : rive.stateMachineInputs(cfg.stateMachine)?.find((i) => i.name === cfg.trigger);
          if (!vmTrigger && !input) throw new Error(`nema triggera "${cfg.trigger}"`);
          await iconReady;
          layer.classList.add("is-rive");
          img.style.visibility = "hidden";
          const fire = () => (vmTrigger ? vmTrigger.trigger() : input.fire());
          const taps = cfg.taps || [0];
          if (cinema) {
            const font = getComputedStyle(document.querySelector(".ny-hero__title") || document.body).fontFamily;
            cin = startCinema({ rect, layer, cfg: cinema, title: { kicker: cinema.kicker, text: cinema.title }, font, onSkip: () => finish(true) });
            // predmet prvo doleti u sredinu, pa tek onda Rive kreće
            taps.forEach((ms, i) =>
              later(() => {
                fire();
                if (i < taps.length - 1) cin.nudge(i + 1);
              }, cin.push + ms),
            );
            if (taps.length === 1) later(() => cin.nudge(1), cin.push - 60); // poklon: mali trzaj pre otvaranja
            later(() => cin.hit(), cin.push + cinema.hitAt);
            later(() => finish(true), cin.push + cinema.hitAt + cinema.hold);
            return;
          }
          // jedan trigger (poklon) ili niz (šampanjac: drmanje, drmanje, pucanje čepa)
          taps.forEach((ms) => (ms ? setTimeout(fire, ms) : fire()));
          setTimeout(() => finish(true), cfg.revealAfter);
        } catch (e) {
          console.warn("[rive] poklon:", e);
          finish(false);
        }
      },
      onLoadError: () => finish(false),
    });
  } catch (e) {
    console.warn("[rive] poklon:", e);
    finish(false);
  }
}

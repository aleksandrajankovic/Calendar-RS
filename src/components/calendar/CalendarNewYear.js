"use client";
// Novogodišnja tema: „Današnji poklon“ — velika kartica izabranog dana + traka sa danima kampanje.
// Isti raspored na telefonu i desktopu (desktop: kartica položena, traka sa strelicama).
// Klik na karticu ide kroz postojeću logiku (data-day-button → animacija poklona → pop-up),
// a dani u traci samo biraju koji poklon je u kartici.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { rowdies } from "@/app/fonts";
import { getOpenedDays } from "@/lib/calendar/calendarProgress";
import { GIFT_OPEN, giftFor } from "@/lib/calendar/giftOpen/giftOpenConfig";
import { useCountdown } from "@/components/calendar/CountdownTimer";

const WEEKDAYS = ["NED", "PON", "UTO", "SRE", "ČET", "PET", "SUB"];
const MONTHS = [
  "JANUAR", "FEBRUAR", "MART", "APRIL", "MAJ", "JUN",
  "JUL", "AVGUST", "SEPTEMBAR", "OKTOBAR", "NOVEMBAR", "DECEMBAR",
];

// Otvoreni dani iz localStorage-a (mb-cal-progress), kao string da bi snimak bio stabilan
function useOpenedDays(year, month) {
  const key = useSyncExternalStore(
    (cb) => {
      window.addEventListener("mb-day-opened", cb);
      window.addEventListener("storage", cb);
      return () => {
        window.removeEventListener("mb-day-opened", cb);
        window.removeEventListener("storage", cb);
      };
    },
    () => [...getOpenedDays(year, month)].sort((a, b) => a - b).join(","),
    () => "",
  );
  return useMemo(() => new Set(key ? key.split(",").map(Number) : []), [key]);
}

// Položaj kalendara u odnosu na vizual (pozadina iz admina je cover + object-top, pa se tačke na
// slici računaju iz njene stvarne veličine — isto na svakoj rezoluciji, zumu i telefonu).
// titleEnd (admin, po mesecu): gde se naslov NA SLICI završava, udeo visine slike, za desktop i mobile.
// - naslov postoji (> 0): kartica ide odmah ispod naslova
// - nema naslova (0): desktop — kartica na CENTER_DESKTOP visine slike (sredina scene); telefon — kalendar
//   centriran između vrha i dna ekrana
// Kad kalendar ne staje na ekran, sam postaje kompaktniji (is-compact, pa is-tight).
const CENTER_DESKTOP = 0.45;
const GAP = 14;
// popunjavanje praznog prostora ispod paginacije: razmak od dna ekrana, najviše dodatne visine, najveći poklon
const BOTTOM_GAP = 20;
const MAX_FILL = 110;
const MAX_GIFT = 220;
// koliko vrha slike sme da se odseče (udeo visine slike) pre nego što kartica pređe preko naslova
const MAX_CROP = 0.09;

// layoutKey: izabrani dan i da li je otvoren — kartica se tada iznova crta, pa se ponovo smešta i popunjava
function usePlaceOnVisual(ref, titleEnd, layoutKey) {
  const endDesktop = titleEnd?.desktop || 0;
  const endMobile = titleEnd?.mobile || 0;

  useLayoutEffect(() => {
    const root = ref.current;
    const wrap = root?.closest(".ny-wrap");
    const img = document.querySelector("main picture img");
    if (!wrap || !img) return;
    const desktop = matchMedia("(min-width: 768px)");

    const drawnHeight = () => {
      const r = img.getBoundingClientRect();
      return img.naturalHeight * Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
    };
    // tačka na slici (udeo visine) → px od vrha dokumenta
    const imageY = (fraction) => {
      const r = img.getBoundingClientRect();
      const drawnH = drawnHeight();
      const pos = getComputedStyle(img).objectPosition.split(" ")[1] || "0%";
      const offset = pos.endsWith("%") ? (r.height - drawnH) * (parseFloat(pos) / 100 || 0) : parseFloat(pos) || 0;
      return r.top + scrollY + offset + drawnH * fraction;
    };

    // Ugrađen kroz iframe (meridianbet.rs/sr/promo-calendar): iframe zna da bude viši od prostora koji mu
    // sajt ostavlja, pa se dno ne vidi. IntersectionObserver (radi i cross-origin) kaže koliko je dna
    // odsečeno — kalendar se smešta u deo koji se zaista vidi. Bez iframe-a cut je uvek 0.
    let cut = 0;
    const avail = () => innerHeight - cut;
    // Vrh slike sme malo da se odseče (nebo i lampice) da kartica ne bi prešla preko naslova sa vizuala
    const setCrop = (px) => (img.style.objectPosition = px > 0 ? `50% ${-Math.round(px)}px` : "");

    const page = document.documentElement;
    const main = root.closest("main");
    // koliko stranica viri ispod ekrana (paginacija ulazi u račun) — 0 = bez skrola
    const overflow = () => {
      const pag = main?.querySelector(".ny-pag");
      const bottom = pag ? pag.getBoundingClientRect().bottom + scrollY + 4 : 0;
      return Math.max(0, page.scrollHeight - innerHeight, Math.ceil(bottom - avail()));
    };
    const pad = () => parseFloat(wrap.style.paddingTop) || 0;
    const setPad = (px) => (wrap.style.paddingTop = `${Math.max(0, Math.round(px))}px`);

    const placeOnce = () => {
      wrap.style.paddingTop = "";
      const top = wrap.getBoundingClientRect().top + scrollY; // prirodan početak (ispod naslova iz admina)
      const hero = root.querySelector(".ny-hero");
      const blockH = root.getBoundingClientRect().height;
      const vh = avail();
      const isDesktop = desktop.matches;
      const end = isDesktop ? endDesktop : endMobile;
      let p;

      if (img.naturalWidth && end > 0) {
        p = imageY(end) + GAP - top;
      } else if (img.naturalWidth && isDesktop && hero) {
        p = imageY(CENTER_DESKTOP) - hero.offsetHeight / 2 - top;
      } else {
        p = (vh - top - blockH) / 2;
      }
      setPad(p);
      return end > 0 && img.naturalWidth; // kartica je "zakačena" ispod naslova sa vizuala
    };

    // Cela stranica uvek staje na ekran (kalendar se učitava i u iframe-u — bez skrola):
    // redom kompaktnije → tesno → kartica ide naviše → najmanji raspored.
    const LEVELS = ["", "is-compact", "is-tight", "is-tiny"];
    const setLevel = (i) => {
      root.classList.remove("is-compact", "is-tight", "is-tiny");
      for (const c of LEVELS.slice(1, i + 1)) root.classList.add(c);
      if (main) main.dataset.nyFit = LEVELS[i] ? LEVELS[i].slice(3) : "";
    };

    // Kartica sa poklonom: inline veličine koje postavlja fill() (prazan prostor ispod paginacije)
    const parts = () => {
      const hero = root.querySelector(".ny-hero");
      return { hero, gift: hero?.querySelector(".ny-hero__gift"), gimg: hero?.querySelector(".ny-hero__gift img") };
    };
    const resetFill = () => {
      const { hero, gift, gimg } = parts();
      for (const el of [hero, gift, gimg]) if (el) el.style.minHeight = el.style.height = el.style.width = "";
    };

    // Kad posle smeštanja ostane praznog prostora ispod paginacije, kartica ga popuni (veća kartica i poklon)
    const fill = () => {
      const { hero, gift, gimg } = parts();
      const pag = main?.querySelector(".ny-pag");
      if (!hero || !gift || !pag) return;
      const extra = Math.min(MAX_FILL, Math.floor(avail() - BOTTOM_GAP - pag.getBoundingClientRect().bottom));
      if (extra < 8) return;
      const heroH = hero.offsetHeight;
      // zaključan dan nema sliku poklona — tada raste samo kartica
      const img = gimg && Math.round(Math.min(MAX_GIFT, gift.clientWidth, gimg.offsetWidth + extra));
      if (gimg) gimg.style.width = gimg.style.height = `${img}px`;
      if (desktop.matches) {
        // poklon je u koloni levo (preko cele visine) — raste kartica, sadržaj ostaje vertikalno centriran
        if (gimg) gift.style.height = `${Math.max(gift.offsetHeight, img + 4)}px`;
        hero.style.minHeight = `${heroH + extra}px`;
      } else {
        // telefon: poklon je u svom redu — taj red preuzima višak visine
        gift.style.height = `${gift.offsetHeight + extra}px`;
      }
      const o = overflow();
      if (o) {
        if (desktop.matches) hero.style.minHeight = `${hero.offsetHeight - o}px`;
        else gift.style.height = `${gift.offsetHeight - o}px`;
        if (overflow()) resetFill();
      }
    };

    const place = () => {
      resetFill();
      setCrop(0);
      const last = LEVELS.length - 1;
      for (let i = 0; i < LEVELS.length; i++) {
        setLevel(i);
        const anchored = placeOnce();
        if (!overflow()) return fill();
        // bez naslova na vizualu kartica nije vezana za tačku na slici — prvo se samo pomeri naviše
        if (!anchored) {
          setPad(pad() - overflow());
          if (!overflow()) return fill();
          continue;
        }
        // sa naslovom: prvo svi kompaktni rasporedi, pa odsecanje vrha slike (naslov ide naviše
        // zajedno sa slikom), i tek na kraju kartica prelazi preko naslova
        if (i === last) {
          setCrop(Math.min(overflow(), drawnHeight() * MAX_CROP));
          placeOnce();
          if (overflow()) setPad(pad() - overflow());
          return fill();
        }
      }
    };

    place();
    document.fonts?.ready.then(place); // posle učitavanja fonta visine se menjaju
    img.addEventListener("load", place); // i kad <picture> zameni mobilnu/desktop sliku
    desktop.addEventListener("change", place);
    let last = `${innerWidth}x${innerHeight}`;
    const onResize = () => {
      const now = `${innerWidth}x${innerHeight}`;
      if (now !== last) {
        last = now;
        place();
      }
    };
    addEventListener("resize", onResize);

    let io = null;
    let timer = 0;
    if (window.top !== window.self && "IntersectionObserver" in window) {
      const probe = document.createElement("div");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = "position:fixed;left:0;right:0;bottom:0;height:50%;pointer-events:none;visibility:hidden";
      document.body.appendChild(probe);
      io = new IntersectionObserver(
        ([e]) => {
          const h = innerHeight;
          const visBottom = e.isIntersecting ? e.intersectionRect.bottom : h / 2;
          const next = h - visBottom > 4 && visBottom > 360 ? Math.round(h - visBottom) : 0;
          clearTimeout(timer);
          timer = setTimeout(() => {
            // samo kad se odsečeni deo poveća: kad korisnik skroluje sajt naniže i dno postane vidljivo,
            // raspored ostaje kakav je bio pri ulasku (kartica se ne razvlači)
            if (next < cut + 3) return;
            cut = next;
            document.documentElement.style.setProperty("--ny-cut", `${cut}px`); // čita i scena posebnih dana (cinema.js)
            place();
          }, 120);
        },
        { threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
      );
      io.observe(probe);
      io.probe = probe;
    }

    return () => {
      clearTimeout(timer);
      if (io) {
        io.disconnect();
        io.probe.remove();
      }
      setCrop(0);
      img.removeEventListener("load", place);
      desktop.removeEventListener("change", place);
      removeEventListener("resize", onResize);
      wrap.style.paddingTop = "";
      resetFill();
      root.classList.remove("is-compact", "is-tight", "is-tiny");
      if (main) delete main.dataset.nyFit;
    };
  }, [ref, endDesktop, endMobile, layoutKey]);
}

// Desktop: traka sa danima se prevlači mišem (kao prstom na telefonu), uz malo inercije posle puštanja.
// Klik posle prevlačenja se ne računa kao izbor dana. Točkić miša iznad trake je pomera levo-desno.
function useDragScroll(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let down = false, dragging = false, startX = 0, startLeft = 0, lastX = 0, lastT = 0, v = 0, raf = 0;

    const onDown = (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      cancelAnimationFrame(raf);
      el.classList.remove("is-dragging");
      down = true;
      dragging = false;
      startX = lastX = e.clientX;
      startLeft = el.scrollLeft;
      lastT = performance.now();
      v = 0;
    };
    const onMove = (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!dragging) {
        if (Math.abs(dx) < 5) return;
        dragging = true;
        el.classList.add("is-dragging");
        el.setPointerCapture?.(e.pointerId);
      }
      const now = performance.now();
      v = (e.clientX - lastX) / Math.max(1, now - lastT); // px/ms
      lastX = e.clientX;
      lastT = now;
      el.scrollLeft = startLeft - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      if (!dragging) return;
      // inercija: brzina se postepeno gasi (snap trake ostaje isključen dok traka klizi)
      let vel = -v * 16;
      const step = () => {
        if (Math.abs(vel) < 0.5) return el.classList.remove("is-dragging");
        el.scrollLeft += vel;
        vel *= 0.92;
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    // klik koji završava prevlačenje ne bira dan
    const onClick = (e) => {
      if (!dragging) return;
      dragging = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // trackpad horizontalno — radi sam
      if (el.scrollWidth <= el.clientWidth) return;
      cancelAnimationFrame(raf);
      el.scrollLeft += e.deltaY;
      e.preventDefault();
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("wheel", onWheel);
    };
  }, [ref]);
}

// Telefon: prevlačenje prstom preko kartice dana menja dan (ulevo = sledeći, udesno = prethodni).
// Kartica prati prst; vertikalni skrol stranice radi normalno (touch-action: pan-y). Posle prevlačenja
// klik se poništava, da se poklon ne otvori slučajno.
function useSwipe(ref, onSwipe) {
  const onSwipeRef = useRef(onSwipe);
  useEffect(() => {
    onSwipeRef.current = onSwipe;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let sx = 0, sy = 0, dx = 0, tracking = false, horizontal = null, moved = false;
    const hero = () => el.querySelector(".ny-hero");
    const reset = (h) => {
      if (!h) return;
      h.style.transition = "transform .2s ease, opacity .2s ease";
      h.style.transform = "";
      h.style.opacity = "";
    };

    const start = (e) => {
      const t = e.touches[0];
      sx = t.clientX;
      sy = t.clientY;
      dx = 0;
      tracking = true;
      horizontal = null;
      moved = false;
    };
    const move = (e) => {
      if (!tracking) return;
      const t = e.touches[0];
      const x = t.clientX - sx;
      const y = t.clientY - sy;
      if (horizontal === null && Math.hypot(x, y) > 8) horizontal = Math.abs(x) > Math.abs(y);
      if (!horizontal) return;
      dx = x;
      moved = true;
      const h = hero();
      if (h) {
        h.style.transition = "none";
        h.style.transform = `translateX(${x * 0.55}px) rotate(${x * 0.012}deg)`;
        h.style.opacity = String(1 - Math.min(Math.abs(x) / 700, 0.35));
      }
    };
    const end = () => {
      if (!tracking) return;
      tracking = false;
      const changed = horizontal && Math.abs(dx) > 50 && onSwipeRef.current(dx < 0 ? 1 : -1);
      if (!changed) reset(hero());
      if (moved) {
        el.dataset.swiped = "1";
        setTimeout(() => delete el.dataset.swiped, 400);
      }
    };
    // klik posle prevlačenja ne otvara poklon (capture: pre logike kalendara na #calendar-root)
    const click = (e) => {
      if (el.dataset.swiped) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    el.addEventListener("click", click, true);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
      el.removeEventListener("click", click, true);
    };
  }, [ref]);
}

function stateOf(d, opened) {
  if (d.isLocked) return "locked"; // budući dan — sa promocijom ili bez, ne otkriva se unapred
  if (!d.hasPromo) return d.isFuture ? "locked" : "empty"; // prošao dan bez promocije
  if (opened.has(d.day)) return "opened";
  if (d.isFuture) return "preview"; // budući dan otključan samo u admin pregledu
  if (d.isToday) return "today";
  return "missed";
}

const CTA = {
  today: "OTVORI POKLON",
  missed: "OTVORI PROPUŠTENI POKLON",
  opened: "POGLEDAJ PONOVO",
  preview: "PREGLEDAJ (ADMIN)",
};

function LockIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4.5" y="10.5" width="15" height="11" rx="2.5" fill="currentColor" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const pad2 = (n) => String(n).padStart(2, "0");

// Odbrojavanje preko zamagljenog vizuala pre otvaranja kalendara (umesto brojača preko ilustracije)
function HeroCountdown({ remaining }) {
  const units = [
    [remaining?.days, remaining?.days === 1 ? "dan" : "dana"],
    [remaining?.hours, "sati"],
    [remaining?.minutes, "min"],
    [remaining?.seconds, "sek"],
  ];
  return (
    <span className="ny-cd" role="timer" aria-live="off">
      {units.map(([v, l], i) => (
        <span key={l} className="ny-cd__unit">
          {i > 0 && <span className="ny-cd__sep" aria-hidden="true">:</span>}
          <span className="ny-cd__box">
            <b className={rowdies.className}>{v == null ? "--" : pad2(v)}</b>
            <small>{l}</small>
          </span>
        </span>
      ))}
    </span>
  );
}

export default function CalendarNewYear({ days, year, month, titleEnd = null, countdownTargetIso = null, countdownLabel = null, adminPreview = false }) {
  const countdown = useCountdown(countdownTargetIso);
  // Pre otvaranja (traje odbrojavanje, a nijedan dan sa poklonom još nije stigao): ceo vizual je zamagljen,
  // preko njega stoji brojač. Admin vidi kalendar normalno.
  const preOpen = countdown.visible && !adminPreview && !days.some((d) => d.hasPromo && !d.isFuture);
  // svi dani kampanje (opseg meseca iz admina), ne samo oni sa promocijom
  const gifts = days;
  const opened = useOpenedDays(year, month);

  // Početno: danas; inače poslednji otključan dan sa poklonom; inače prvi dan
  const [selected, setSelected] = useState(() => {
    const today = gifts.find((d) => d.isToday);
    if (today) return today.day;
    const unlocked = gifts.filter((d) => !d.isLocked && d.hasPromo);
    return (unlocked.at(-1) || gifts[0])?.day ?? null;
  });

  const stripRef = useRef(null);
  const rootRef = useRef(null);
  const heroWrapRef = useRef(null);
  const [enterFrom, setEnterFrom] = useState(null); // sa koje strane ulazi nova kartica (prevlačenje)
  usePlaceOnVisual(rootRef, titleEnd, `${selected}:${opened.has(selected)}`);

  // susedni dan (dir: 1 = sledeći, -1 = prethodni); vraća false na kraju trake
  const goTo = (dir) => {
    const i = gifts.findIndex((d) => d.day === selected);
    const next = gifts[i + dir];
    if (!next) return false;
    setEnterFrom(dir > 0 ? "right" : "left");
    setSelected(next.day);
    return true;
  };
  useSwipe(heroWrapRef, goTo);
  useDragScroll(stripRef);

  // Desktop: strelice ← → na tastaturi menjaju dan (ne dok je pop-up otvoren ili se kuca u polje)
  const goToRef = useRef(goTo);
  useEffect(() => {
    goToRef.current = goTo;
  });
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
      if (!document.getElementById("promo-modal")?.classList.contains("hidden")) return;
      if (goToRef.current(e.key === "ArrowRight" ? 1 : -1)) e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  // Izabrani dan u traci uvek u vidnom polju (i na početku, kad je danas negde na sredini meseca)
  useEffect(() => {
    const strip = stripRef.current;
    const chip = strip?.querySelector(`[data-chip="${selected}"]`);
    if (!strip || !chip) return;
    const left = chip.offsetLeft - strip.clientWidth / 2 + chip.clientWidth / 2;
    strip.scrollTo({ left, behavior: "smooth" });
  }, [selected]);

  if (!gifts.some((d) => d.hasPromo)) {
    return <p className="ny-empty">Pokloni stižu uskoro.</p>;
  }

  const sel = gifts.find((d) => d.day === selected) || gifts[0];
  const selState = stateOf(sel, opened);
  const isGift = (d) => !GIFT_OPEN.onlyScratch || d.scratch;
  // posebni dani (giftOpenConfig: special) imaju svoj poklon; velika kartica može imati drugu sliku od trake (hero)
  const iconOf = (d, hero = false) => {
    const g = giftFor({ year, month, day: d.day });
    const open = opened.has(d.day) && isGift(d);
    if (hero) return (open && g.heroOpenedIcon) || g.heroIcon || d.icon;
    return (open && g.openedIcon) || g.icon || d.icon;
  };
  const dateLabel = (d) => `${d.day}. ${MONTHS[month]}`;

  const scrollStrip = (dir) => {
    const strip = stripRef.current;
    strip?.scrollBy({ left: dir * strip.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div ref={rootRef} className={`ny ${rowdies.variable}`}>
      {preOpen && (
        <div className="ny-preopen" role="dialog" aria-modal="true" aria-label={countdownLabel || "Kalendar se otvara za"}>
          <span className={`ny-preopen__label ${rowdies.className}`}>{countdownLabel || "Kalendar se otvara za"}</span>
          <HeroCountdown remaining={countdown.remaining} />
        </div>
      )}
      {/* Kartica izabranog dana — ceo dugme otvara poklon (osim zaključanog); na telefonu se prevlači */}
      <div className="ny-hero-wrap" ref={heroWrapRef}>
      <button
        key={sel.day}
        type="button"
        data-day-button={sel.hasPromo ? "" : undefined}
        data-day={sel.day}
        disabled={selState === "locked" || selState === "empty"}
        className={`ny-hero is-${selState}${enterFrom ? ` enter-${enterFrom}` : ""}`}
        aria-label={`${dateLabel(sel)} — ${selState === "locked" ? "uskoro" : selState === "empty" ? "nema poklona" : CTA[selState].toLowerCase()}`}
      >
        <span className="ny-hero__glow" aria-hidden="true" />
        <span className="ny-hero__tag">
          {sel.isToday ? "DANAS" : { missed: "PROPUŠTENO", opened: "OTVORENO", locked: "USKORO", empty: "BEZ POKLONA", preview: "USKORO · ADMIN" }[selState]}
        </span>
        <span className={`ny-hero__date ${rowdies.className}`}>
          {sel.day}
          <small>{MONTHS[month]}</small>
        </span>

        <span className="ny-hero__gift">
          {/* zaključan dan ne otkriva ikonicu; dan bez promocije dobija prigušen otvoren poklon */}
          {selState === "empty" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={GIFT_OPEN.openedIcon || "/rive/poklon-otvoren.webp"} alt="" className="ny-hero__ghost" draggable="false" />
          ) : selState !== "locked" && sel.icon ? (
            // eslint-disable-next-line @next/next/no-img-element -- ikonica se menja (otvoren poklon), a giftOpen čita njen položaj
            <img src={iconOf(sel, true)} alt="" data-promo-icon data-gift-managed draggable="false" />
          ) : null}
          {selState === "locked" && <LockIcon className="ny-hero__lock" />}
        </span>

        <span className="ny-hero__text">
          <span className={`ny-hero__title ${rowdies.className}`}>
            {selState === "locked"
              ? "Strpljenja…"
              : selState === "empty"
                ? sel.isToday ? "Danas nema poklona" : "Ovog dana nema poklona"
                : selState === "opened"
                  ? "Poklon je otvoren"
                  : "Tvoj poklon čeka!"}
          </span>
          <span className="ny-hero__sub">
            {selState === "locked"
              ? `Ovaj poklon se otvara ${sel.day}.${month + 1}.`
              : selState === "empty"
                ? "Pogledaj ostale dane u traci ispod."
                : selState === "opened"
                ? "Pogledaj ponovo svoju promociju."
                : "Otvori ga i ogrebi zlatnu srećku."}
          </span>
        </span>

        <span className="ny-hero__cta">
          {selState === "locked"
            ? `OTVARA SE ${sel.day}.${month + 1}.`
            : selState === "empty"
              ? "NEMA POKLONA"
              : (selState !== "opened" && giftFor({ year, month, day: sel.day }).cta) || CTA[selState]}
        </span>
      </button>
      </div>

      {/* Traka sa danima kampanje */}
      <div className="ny-strip-head">TVOJI POKLONI</div>
      <div className="ny-strip-wrap">
        <button type="button" className="ny-arrow" aria-label="Prethodni dani" onClick={() => scrollStrip(-1)}>‹</button>
        <div className="ny-strip" ref={stripRef}>
          {gifts.map((d) => {
            const st = stateOf(d, opened);
            const wd = WEEKDAYS[new Date(year, month, d.day).getDay()];
            return (
              <button
                key={d.day}
                type="button"
                data-chip={d.day}
                className={`ny-chip is-${st}${d.day === sel.day ? " is-selected" : ""}`}
                onClick={() => {
                  setEnterFrom(null);
                  setSelected(d.day);
                }}
                aria-pressed={d.day === sel.day}
                aria-label={`${dateLabel(d)}${st === "locked" ? " — uskoro" : st === "empty" ? " — nema poklona" : ""}`}
              >
                {st === "locked" ? (
                  <LockIcon className="ny-chip__lock" />
                ) : st === "empty" ? (
                  <span className="ny-chip__dot" aria-hidden="true" />
                ) : d.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={iconOf(d)} alt="" draggable="false" loading="lazy" />
                ) : null}
                <b className={rowdies.className}>{d.day}</b>
                <small>{d.isToday ? "DANAS" : wd}</small>
              </button>
            );
          })}
        </div>
        <button type="button" className="ny-arrow" aria-label="Sledeći dani" onClick={() => scrollStrip(1)}>›</button>
      </div>
    </div>
  );
}

// SAMO NOVOGODIŠNJA TEMA (calendarInteractions: theme === "newyear") — ostale teme imaju običan klik.
// "Poklon se otvara": klik na ikonicu dana sa grebalicom → ikonica (ista slika iz admina)
// se protrese, poklopac odleti, blesne svetlo → iskoči grebalica.
//
// Radi odmah, CSS animacijom. Kad dizajner isporuči /rive/poklon.riv, automatski se koristi Rive.
export const GIFT_OPEN = {
  enabled: true,
  onlyScratch: true, // samo dani sa uključenom grebalicom
  onlyFirstTime: true, // već ogreban dan se otvara odmah, bez animacije
  // posle grebanja ikonica dana postaje otvoren poklon (kraj animacije iz poklon.riv). null = ostaje ikonica iz admina
  openedIcon: "/rive/poklon-otvoren.webp",

  // CSS verzija: gde je donja ivica poklopca na ikonici (0 = vrh, 1 = dno)
  lidSplit: 0.52,
  revealAfter: 850, // ms od klika do pop-upa sa grebalicom

  // Rive verzija — dogovor sa dizajnerom
  rive: {
    src: "/rive/poklon.riv",
    stateMachine: "Poklon",
    trigger: "open", // trigger u view modelu "Poklon" koji pokreće otvaranje
    // opciono: slika u fajlu sa ovim imenom (Referenced) menja se ikonicom dana iz admina.
    // poklon.riv je nema — poklon je nacrtan u Rive-u, isti za sve dane.
    imageAsset: "ikonica",
    // artboard je kvadrat, ikonica zauzima ovaj deo širine u sredini (ostalo je prostor za efekte)
    iconScale: 0.5,
    revealAfter: 1100,
  },

  // Posebni dani — ključ "mesec-dan" (mesec od 1): svoj poklon umesto crvenog
  // (ikonica umesto one iz admina, Rive otvaranje, otvorena ikonica posle grebanja).
  // cinema = "kadar" (cinema.js): ekran se zamrači, predmet doleti u sredinu i naraste, na udar
  // (hitAt ms posle prvog dodira) blesak + konfete preko celog ekrana + naslov; posle hold ms grebalica.
  // size = visina predmeta kao deo visine ekrana. {Y} u tekstu = godina koja počinje. mood: champagne | gold
  // calm = mirna scena bez konfeta i trzaja (calm.js). mood: hearth | nativity
  special: {
    // Katolički Božić: samo zlatni poklon, otvara se kao crveni (bez scene i natpisa)
    "12-25": {
      src: "/rive/poklon-zlatni.riv", // isti dogovor kao poklon.riv (state machine "Poklon", trigger "open")
      icon: "/rive/poklon-zlatni-zatvoren.webp",
      openedIcon: "/rive/poklon-zlatni-otvoren.webp",
    },
    // Doček: flaša u kartici dana; klik → kadar sa šampanjcem (2× drmanje, čep pukne) → grebalica
    "12-31": {
      src: "/rive/sampanjac.riv",
      heroIcon: "/rive/sampanjac-zatvoren.webp", // prvi kadar iz sampanjac.riv, kadriran kao iconBox
      heroOpenedIcon: "/rive/sampanjac-otvoren.webp", // poslednji kadar: otvorena flaša
      icon: "/rive/poklon-zlatni-zatvoren.webp", // traka sa danima
      openedIcon: "/rive/poklon-zlatni-otvoren.webp", // traka i pop-up posle otvaranja
      cta: "OTKRIJ ČAROLIJU", // dugme na kartici dana (umesto "OTVORI POKLON")
      rive: {
        stateMachine: "State Machine 1",
        trigger: "tap",
        taps: [0, 360, 720], // 3 dodira: drmanje, drmanje, pucanje
        iconBox: [0.1484, 0.2764, 0.8516, 0.9795], // ikonica = flaša; iznad nje u sloju ima mesta za konfete
        revealAfter: 1900, // bez kadra (rezerva): ms od klika do grebalice
      },
      cinema: { mood: "champagne", origin: "top", size: 0.54, hitAt: 880, hold: 1250, kicker: "DOČEK {Y}", title: "ŽIVELI!" },
    },
    // Nova godina: zlatni poklon, zlatna prašina, konfete na sve strane
    "1-1": {
      src: "/rive/poklon-zlatni.riv", // isti dogovor kao poklon.riv (state machine "Poklon", trigger "open")
      icon: "/rive/poklon-zlatni-zatvoren.webp",
      openedIcon: "/rive/poklon-zlatni-otvoren.webp",
      cinema: { mood: "gold", size: 0.3, hitAt: 460, hold: 1150, kicker: "1. JANUAR", title: "SREĆNA {Y}!" },
    },
    // Badnje veče: zlatni poklon, mirna scena, žar ognjišta
    "1-6": {
      src: "/rive/poklon-zlatni.riv", // isti dogovor kao poklon.riv (state machine "Poklon", trigger "open")
      icon: "/rive/poklon-zlatni-zatvoren.webp",
      openedIcon: "/rive/poklon-zlatni-otvoren.webp",
      calm: { mood: "hearth", kicker: "6. JANUAR", title: "BADNJE VEČE" },
    },
    // Božić: zlatni poklon, mirna scena, zvezda i zlatni sneg
    "1-7": {
      src: "/rive/poklon-zlatni.riv", // isti dogovor kao poklon.riv (state machine "Poklon", trigger "open")
      icon: "/rive/poklon-zlatni-zatvoren.webp",
      openedIcon: "/rive/poklon-zlatni-otvoren.webp",
      calm: { mood: "nativity", kicker: "7. JANUAR", title: "HRISTOS SE RODI!" },
    },
    // Srpska Nova godina: finale, opet šampanjac
    "1-14": {
      src: "/rive/sampanjac.riv",
      heroIcon: "/rive/sampanjac-zatvoren.webp", // prvi kadar iz sampanjac.riv, kadriran kao iconBox
      heroOpenedIcon: "/rive/sampanjac-otvoren.webp", // poslednji kadar: otvorena flaša
      icon: "/rive/poklon-zlatni-zatvoren.webp", // traka sa danima
      openedIcon: "/rive/poklon-zlatni-otvoren.webp", // traka i pop-up posle otvaranja
      cta: "OTVORI IZNENAĐENJE", // dugme na kartici dana (umesto "OTVORI POKLON")
      rive: {
        stateMachine: "State Machine 1",
        trigger: "tap",
        taps: [0, 360, 720], // 3 dodira: drmanje, drmanje, pucanje
        iconBox: [0.1484, 0.2764, 0.8516, 0.9795], // ikonica = flaša; iznad nje u sloju ima mesta za konfete
        revealAfter: 1900, // bez kadra (rezerva): ms od klika do grebalice
      },
      cinema: { mood: "champagne", origin: "top", size: 0.54, hitAt: 880, hold: 1250, kicker: "SRPSKA NOVA GODINA", title: "ŽIVELI!" },
    },
  },
};

// Podešavanje poklona za dan (posebni dani menjaju sliku/animaciju)
export function giftFor(d) {
  const key = d && d.month != null ? `${Number(d.month) + 1}-${d.day}` : null;
  const sp = key ? GIFT_OPEN.special?.[key] : null;
  return {
    src: sp?.src || GIFT_OPEN.rive.src,
    icon: sp?.icon || null, // null = ikonica iz admina
    openedIcon: sp?.openedIcon || GIFT_OPEN.openedIcon,
    heroIcon: sp?.heroIcon || sp?.icon || null, // velika kartica dana (može drugačije od trake)
    heroOpenedIcon: sp?.heroOpenedIcon || sp?.openedIcon || GIFT_OPEN.openedIcon,
    cta: sp?.cta || null, // tekst dugmeta na kartici dana (null = podrazumevani)
    rive: { ...GIFT_OPEN.rive, ...(sp?.rive || {}) },
    cinema: sp?.cinema ? withYear(sp.cinema, d) : null,
    calm: sp?.calm ? withYear(sp.calm, d) : null,
  };
}

// {Y} = godina koja počinje (decembar → sledeća)
function withYear(c, d) {
  const y = Number(d.year) + (Number(d.month) === 11 ? 1 : 0);
  const f = (t) => (t || "").replace("{Y}", y);
  return { ...c, kicker: f(c.kicker), title: f(c.title) };
}

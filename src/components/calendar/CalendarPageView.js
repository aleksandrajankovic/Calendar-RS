// src/components/CalendarPageView.js
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import CalendarGrid from "@/components/calendar/CalendarGrid";
import CalendarEnhancer from "@/components/calendar/CalendarEnhancer";
import MonthPagination from "@/components/calendar/MonthPagination";
import SnowOverlay from "@/components/calendar/SnowOverlay";
import AdminLogoutButton from "@/components/calendar/AdminLogoutButton";
import AdminPanelCollapse from "@/components/calendar/AdminPanelCollapse";
import CountdownTimer from "@/components/calendar/CountdownTimer";
import CalendarClosed from "@/components/calendar/CalendarClosed";
import { bebasNeue, exo2Black } from "@/app/fonts";

export default function CalendarPageView({
  year,
  month,
  isAdmin,
  lang,
  today,
  weekly,
  specials,
  bgImageUrl,
  bgImageUrlMobile,
  pos,
  calendarTitle,
  topOffset,
  topOffsetMobile,
  visualTitleEnd,
  dayFrom,
  dayTo,
  theme,
  confetti,
  snow = null,
  showLogo,
  logoUrl,
  isMonthInactive,
  isClosed,
  closedInfo,
  prevMonth,
  nextMonth,
  openDay,
  countdownTargetIso,
  countdownLabel,
}) {
  const mainJustify =
    pos === "center" ? "md:justify-center" :
    pos === "right"  ? "md:justify-end" :
                       "md:justify-start";
  const innerMargin =
    pos === "center" ? "mx-auto" :
    pos === "right"  ? "mx-auto md:mx-0 md:ml-auto" :
                       "mx-auto md:mx-0 md:mr-auto";
  const headingAlign =
    pos === "center" ? "md:text-center" :
    pos === "right"  ? "md:text-right" :
                       "md:text-left";

  // Pozadina kao <picture> sa responzivnim verzijama (next/image optimizer) umesto
  // CSS background-image, koji uvek skida original — na telefonu je ovo LCP slika.
  // zatvoren kalendar: posetilac vidi zasebnu pozadinu, ako je postavljena (admin i dalje vidi kampanju)
  const showClosed = isClosed && !isAdmin;
  const bgDesktop = (showClosed && closedInfo?.bgDesktop) || bgImageUrl;
  const bgMobile = (showClosed && closedInfo?.bgMobile) || bgImageUrlMobile;

  const bgCommon = { alt: "", fill: true, sizes: "100vw", fetchPriority: "high", loading: "eager" };
  const { props: { srcSet: bgDesktopSrcSet } } = getImageProps({ ...bgCommon, src: bgDesktop });
  const { props: bgMobileProps } = getImageProps({ ...bgCommon, src: bgMobile });

  const TitleTag = calendarTitle ? "h1" : "div";
  // novogodišnja tema: cela stranica staje na ekran (i u iframe-u) — bez praznog reda za naslov
  // i sa manje razmaka; kartica se ionako postavlja prema vizualu (CalendarNewYear)
  const isNewYear = theme === "newyear";

  return (
    <>

      {/* Preload hero pozadine (samo verzija za dati ekran) — browser je inače otkriva tek pri layout-u */}
      <link rel="preload" as="image" imageSrcSet={bgDesktopSrcSet} imageSizes="100vw" media="(min-width: 768px)" fetchPriority="high" />
      <link rel="preload" as="image" imageSrcSet={bgMobileProps.srcSet} imageSizes="100vw" media="(max-width: 767px)" fetchPriority="high" />

      <div className="min-h-[100dvh] flex flex-col overflow-hidden">
        {/* TOP HEADER BAR — samo kad je logo uključen u adminu */}
        {showLogo && (
          <header
            className={
              theme === "football"
                ? "absolute inset-x-0 top-0 z-20 flex items-center justify-center px-4 py-6 md:py-7"
                : "w-full bg-[linear-gradient(90deg,#A6080E_0%,#D11101_100%)] px-4 md:px-16 py-2 flex items-center justify-between shrink-0"
            }
          >
            <a
              href="https://meridianbet.rs"
              target="_blank"
              rel="noreferrer"
              aria-label="Meridianbet Calendar main site"
            >
              <Image
                src={logoUrl}
                alt="Meridianbet"
                width={0}
                height={0}
                priority
                sizes={theme === "football" ? "(min-width: 768px) 180px, 145px" : "(min-width: 768px) 115px, 90px"}
                className={theme === "football" ? "h-8 md:h-10 w-auto" : "h-5 md:h-[25px] w-auto"}
              />
            </a>
          </header>
        )}

        <main
          className={`relative z-0 w-full flex-1 overflow-hidden md:overflow-auto flex justify-center ${mainJustify}`}
        >
          {/* BACKGROUND — desktop/mobile verzija preko <source media> */}
          <picture>
            <source media="(min-width: 768px)" srcSet={bgDesktopSrcSet} sizes="100vw" />
            {/* novogodišnja tema: slika se kači za vrh — višak se seče dole, a ne naslov sa vizuala */}
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <img {...bgMobileProps} className={`pointer-events-none object-cover object-center -z-10 calendar-mobile-bg${theme === "newyear" && !showClosed ? " object-top" : ""}`} />
          </picture>

          <SnowOverlay mode={snow} />

          {isClosed && !isAdmin ? (
            // Kalendar zatvoren (Calendar Styling → Calendar status): bez dana, klikova i popup-a
            <CalendarClosed
              title={closedInfo.title}
              buttonLabel={closedInfo.buttonLabel}
              buttonLink={closedInfo.buttonLink}
              countdownTargetIso={countdownTargetIso} countdownLabel={countdownLabel}
            />
          ) : (
          <div
            className={`relative z-10 w-full max-w-6xl px-4 sm:px-6 md:px-10 lg:px-16 ${isNewYear ? "pt-2 pb-1 md:pt-3 md:pb-2" : "pt-4 pb-4 md:pt-6 md:pb-10"} ${innerMargin}`}
          >
            {/* Bez naslova ostaje prazan red iste visine — kalendar se ne pomera kad se naslov doda/ukloni
                (osim u novogodišnjoj temi, gde je pozicija automatska) */}
            {!(isNewYear && !calendarTitle) && <TitleTag
              aria-hidden={calendarTitle ? undefined : true}
              className={`${
                theme === "football"
                  ? `text-[28px] md:text-[44px] font-black tracking-[0.06em] ${exo2Black.className}`
                  : "text-3xl md:text-5xl font-extrabold tracking-tight"
              } text-white text-center ${headingAlign} ${
                theme === "football" ? "mt-10 mb-4 [@media(min-height:800px)]:mb-10 md:mt-10 md:mb-10" : "my-[30px]"
              }`}
            >
              {calendarTitle || "\u00A0"}
            </TitleTag>}

            {/* novogodišnja tema: pre otvaranja brojač stoji preko zamagljenog vizuala (CalendarNewYear), ne preko ilustracije */}
            {!isNewYear && <CountdownTimer targetIso={countdownTargetIso} label={countdownLabel} />}

            {/* Admin info: plutajući panel dole desno (ne preko vizuala); klik na "Admin" ga skuplja */}
            {isAdmin && (
              <details
                id="admin-panel"
                open
                className="group fixed bottom-4 right-4 z-[35] w-[min(300px,calc(100vw-32px))] rounded-xl border border-white/10 bg-neutral-950/90 text-sm text-white shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur"
              >
                <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 select-none [&::-webkit-details-marker]:hidden">
                  <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
                  <span className="font-semibold text-amber-200">Admin</span>
                  {(isClosed || isMonthInactive) && (
                    <span className="rounded bg-red-600/80 px-1.5 text-[11px] font-semibold">!</span>
                  )}
                  <span className="ml-auto text-white/50 transition-transform group-open:rotate-180" aria-hidden="true">
                    ▾
                  </span>
                </summary>
                <div className="space-y-2 border-t border-white/10 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <Link href="/admin" className="underline hover:text-amber-200 transition-colors" title="Go to dashboard">
                      Dashboard
                    </Link>
                    <AdminLogoutButton />
                  </div>
                  {isClosed && (
                    <div className="rounded-lg border border-red-500/40 bg-red-700/40 px-2.5 py-1.5 text-red-100">
                      ⚠ Kalendar zatvoren — posetioci vide samo poruku.{" "}
                      <Link href="/admin/calendar-style" className="underline hover:text-white transition-colors">
                        Izmeni
                      </Link>
                    </div>
                  )}
                  {isMonthInactive && (
                    <div className="rounded-lg border border-red-500/40 bg-red-700/40 px-2.5 py-1.5 text-red-100">
                      ⚠ Mesec deaktiviran — nije vidljiv korisnicima.{" "}
                      <Link href="/admin/calendar-style" className="underline hover:text-white transition-colors">
                        Izmeni
                      </Link>
                    </div>
                  )}
                </div>
                <AdminPanelCollapse targetId="admin-panel" />
              </details>
            )}

            {/* MOBILE PAGINATION — skriva se za football temu (paginacija je unutar CalendarMobileFootball),
                a u novogodišnjoj ide ispod kalendara (gore bi pala preko naslova sa vizuala) */}
            {theme !== "football" && theme !== "newyear" && (
              <div className="mt-6 flex items-center justify-center md:hidden">
                <MonthPagination
                  year={year}
                  month={month}
                  prevMonth={prevMonth}
                  nextMonth={nextMonth}
                  className="text-sm"
                />
              </div>
            )}

            <div
              className={`${theme === "football" ? "mt-2 md:mt-1" : isNewYear ? "" : "mt-6"}${
                // novogodišnja tema: desktop pozicija je automatska (ispod naslova sa vizuala, CalendarNewYear)
                topOffset && theme !== "newyear" ? " md:[padding-top:var(--cal-top-offset)]" : ""
              }${topOffsetMobile && theme !== "newyear" ? " max-md:[padding-top:var(--cal-top-offset-m)]" : ""}`}
              style={{
                ...(topOffset && { "--cal-top-offset": `${topOffset}vh` }),
                ...(topOffsetMobile && { "--cal-top-offset-m": `${topOffsetMobile}svh` }),
              }}
            >
              <CalendarGrid
                year={year}
                month={month}
                weekly={weekly}
                specials={specials}
                adminPreview={isAdmin}
                lang={lang}
                theme={theme}
                prevMonth={prevMonth}
                nextMonth={nextMonth}
                today={today}
                openDay={openDay}
                dayFrom={dayFrom}
                dayTo={dayTo}
                confetti={confetti}
                visualTitleEnd={visualTitleEnd}
                countdownTargetIso={countdownTargetIso}
                countdownLabel={countdownLabel}
              />
            </div>

            <CalendarEnhancer adminPreview={isAdmin} lang={lang} openDay={openDay} />

            {/* DESKTOP PAGINATION */}
            <div className={`${isNewYear ? "ny-pag flex" : "hidden md:flex"} items-center justify-center ${theme === "football" ? "mt-4" : ""}`}>
              <MonthPagination
                year={year}
                month={month}
                prevMonth={prevMonth}
                nextMonth={nextMonth}
                className="text-base"
                labelClassName={theme === "football" ? bebasNeue.className : ""}
              />
            </div>
          </div>
          )}
        </main>
      </div>
    </>
  );
}

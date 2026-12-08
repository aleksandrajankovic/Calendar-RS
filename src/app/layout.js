import { Roboto, Roboto_Condensed} from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const roboto = Roboto({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  // Koristi ga samo admin panel — bez preload-a na javnoj stranici
  preload: false,
});
const robotoCondensed = Roboto_Condensed({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto-condensed",
  // Koristi ga samo admin panel — bez preload-a na javnoj stranici
  preload: false,
});

export const metadata = {
  metadataBase: new URL("https://calendar.meridianbet.rs"),
  title: "Kalendar Promocija | Meridianbet",
  description:
    "Budite u toku sa dnevnim ponudama, otkrijte nove promocije i iskoristite ekskluzivne nagrade uz Meridianbet Kalendar Promocija.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Kalendar Promocija | Meridianbet",
    description:
      "Budite u toku sa dnevnim ponudama, otkrijte nove promocije i iskoristite ekskluzivne nagrade uz Meridianbet Kalendar Promocija.",
    url: "/",
    siteName: "Meridianbet",
    images: [
      {
        url: "https://cloud.merbet.com/Preview-image/calendar-universal.png",
        width: 1200,
        height: 630,
        alt: "Kalendar Promocija",
      },
    ],
    locale: "sr_RS",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kalendar Promocija | Meridianbet",
    description:
      "Budite u toku sa dnevnim ponudama, otkrijte nove promocije i iskoristite ekskluzivne nagrade uz Meridianbet Kalendar Promocija.",
    images: ["https://cloud.merbet.com/Preview-image/calendar-universal.png"],
  },
  // calendar.meridianbet.rs se prikazuje samo u iframe-u na meridianbet.rs/promo/calendar,
  // pa sam domen ne ide u Google (ni stranice ni slike) — SEO ostaje glavnom sajtu
  robots: {
    index: false,
    follow: false,
    noimageindex: true,
  },
};




export default function RootLayout({ children }) {
  return (
    <html lang="sr">
      <body
        className={`${roboto.variable} ${robotoCondensed.variable} min-h-screen`}
      >
        {children}
        <Toaster
          position="top-right"
          toastOptions={{ style: { background: "#fff", color: "#333" } }}
        />
      </body>
    </html>
  );
}

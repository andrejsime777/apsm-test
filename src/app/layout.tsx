import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CookieConsent from "@/components/CookieConsent";
import { CartProvider } from "@/components/cart/CartContext";
import { ThemeProvider } from "@/theme/ThemeContext";
import { I18nProvider } from "@/i18n/I18nContext";

export const metadata: Metadata = {
  title: "APS-M | SMART NFC Картички | Smart NFC Business Cards",
  description:
    "APS-M – NFC SMART бизнис картички. Едно тапнување отвора портал кон вашиот дигитален свет. Персонализирајте ја вашата картичка со нашиот онлајн дизајнер. | One tap opens a portal to your digital world.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="mk" suppressHydrationWarning>
      <head>
        {/* Fonts via <link> so the build never depends on fonts.googleapis.com reachability;
            CSS falls back to system fonts when offline. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('apsm_theme');var d=t==='dark'||((!t||t==='auto')&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="antialiased bg-[var(--bg-soft)] text-[var(--ink)]" style={{ fontFamily: "var(--font-body)" }}>
        <ThemeProvider>
          <I18nProvider>
            <CartProvider>
              <Navbar />
              <div style={{ paddingTop: 76 }}>{children}</div>
              <Footer />
              <CookieConsent />
            </CartProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

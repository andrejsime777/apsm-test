"use client";

import Link from "next/link";
import Icon from "./Icon";
import Logo from "./Logo";
import { resolveBrandAsset } from "@/lib/brandAssets";
import { useI18n } from "@/i18n/I18nContext";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeSwitcher from "./ThemeSwitcher";

export default function Footer() {
  const tapNGo = resolveBrandAsset("tap-n-go");
  const { t } = useI18n();

  return (
    <footer style={{ background: "var(--bg)" }} className="text-white mt-24">
      <div className="container-app py-16 grid gap-12 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="mb-5">
            {tapNGo ? (
              // Client's original TAP 'N' GO PNG, served untouched — white via display-only CSS filter.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tapNGo}
                alt="TAP 'N' GO"
                width={1742}
                height={404}
                className="h-[38px] md:h-[44px] w-auto"
                style={{ filter: "brightness(0) invert(1)" }}
              />
            ) : (
              <Logo height={30} light />
            )}
          </div>
          <p className="text-sm text-white/60 leading-relaxed max-w-xs">
            {t("footer_desc")}
          </p>
          <div className="flex gap-3 mt-5">
            <a
              href="https://instagram.com/aps__m"
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              aria-label="Instagram"
            >
              <Icon name="instagram" size={18} />
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              aria-label="Facebook"
            >
              <Icon name="facebook" size={18} />
            </a>
          </div>
        </div>

        <div>
          <p className="eyebrow mb-4">{t("footer_nav")}</p>
          <ul className="flex flex-col gap-3 text-sm text-white/70">
            <li><Link href="/" className="hover:text-white transition-colors">{t("nav_home")}</Link></li>
            <li><Link href="/products" className="hover:text-white transition-colors">{t("nav_products")}</Link></li>
            <li><Link href="/faq" className="hover:text-white transition-colors">{t("nav_faq")}</Link></li>
            <li><Link href="/contact" className="hover:text-white transition-colors">{t("nav_contact")}</Link></li>
            <li><Link href="/gdpr" className="hover:text-white transition-colors">{t("footer_privacy")}</Link></li>
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-4">{t("footer_profile")}</p>
          <ul className="flex flex-col gap-3 text-sm text-white/70">
            <li><Link href="/login" className="hover:text-white transition-colors">{t("nav_login")}</Link></li>
            <li><Link href="/register" className="hover:text-white transition-colors">{t("auth_register_title")}</Link></li>
            <li><Link href="/account" className="hover:text-white transition-colors">{t("nav_my_profile")}</Link></li>
            <li><Link href="/account/orders" className="hover:text-white transition-colors">{t("nav_my_orders")}</Link></li>
            <li><Link href="/cart" className="hover:text-white transition-colors">{t("cart_title")}</Link></li>
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-4">{t("footer_contact")}</p>
          <ul className="flex flex-col gap-3 text-sm text-white/70">
            <li className="flex items-center gap-2"><Icon name="phone" size={16} /> +389 78 / 444 - 411</li>
            <li className="flex items-center gap-2"><Icon name="mail" size={16} /> info@aps-m.net</li>
            <li className="flex items-start gap-2"><Icon name="pin" size={16} className="mt-0.5 shrink-0" /> ул. Перо Наков бр. 10, Скопје</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-app py-5 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <p>© {new Date().getFullYear()} APS-M Marketing. {t("footer_rights")}</p>
          <div className="flex items-center gap-4">
            <LanguageSwitcher compact />
            <ThemeSwitcher compact />
            <p>{t("footer_made_in")} · MK / EN</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "./Icon";
import Logo from "./Logo";
import { useCart } from "./cart/CartContext";
import { useI18n } from "@/i18n/I18nContext";
import ThemeSwitcher from "./ThemeSwitcher";
import LanguageSwitcher from "./LanguageSwitcher";

type Me = { id: number; name: string; email: string; role?: string } | null;

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [me, setMe] = useState<Me>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems } = useCart();
  const { t } = useI18n();

  const links = [
    { href: "/", label: t("nav_home") },
    { href: "/products", label: t("nav_products") },
    { href: "/#why-aps", label: t("nav_why_aps") },
    { href: "/faq", label: t("nav_faq") },
    { href: "/contact", label: t("nav_contact") },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe(d.user))
      .catch(() => setMe(null));
  }, [pathname]);

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore — still leave the logged-in view
    }
    setMe(null);
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[var(--navbar-bg)] backdrop-blur-md shadow-[0_4px_24px_rgba(11,15,25,0.06)]"
          : "bg-[var(--navbar-bg)] backdrop-blur-sm"
      }`}
      style={{ borderBottom: scrolled ? "1px solid var(--line)" : "1px solid transparent" }}
    >
      <div className="container-app flex items-center justify-between" style={{ height: 76 }}>
        <Link href="/" className="shrink-0" aria-label="APS-M">
          <Logo height={34} />
        </Link>

        <nav className="hidden lg:flex items-center gap-7">
          {links.map((l) => {
            const isActive = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`text-sm font-semibold transition-colors relative py-1 ${
                  isActive
                    ? "text-[var(--primary)] font-bold"
                    : "text-[var(--ink)] hover:text-[var(--primary)]"
                }`}
              >
                {l.label}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full"
                    style={{ background: "var(--primary)" }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5">
          <LanguageSwitcher />
          <ThemeSwitcher compact />

          <Link
            href="/cart"
            className="relative p-2 rounded-xl border hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            style={{ borderColor: "var(--line)", color: "var(--ink)", width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center" }}
            aria-label={t("cart_title")}
          >
            <Icon name="cart" size={20} />
            {totalItems > 0 && (
              <span
                className="absolute -top-1 -right-1 text-[10px] font-bold text-white rounded-full flex items-center justify-center"
                style={{ width: 18, height: 18, background: "var(--primary)" }}
              >
                {totalItems}
              </span>
            )}
          </Link>

          {me?.role === "admin" && (
            <Link
              href="/admin"
              className="btn"
              style={{ padding: "9px 16px", fontSize: "0.85rem", background: "var(--primary-tint)", color: "var(--primary-dark)" }}
            >
              <Icon name="briefcase" size={15} /> {t("nav_admin")}
            </Link>
          )}

          {me ? (
            <div className="relative group">
              <Link href="/account" className="btn btn-dark" style={{ padding: "9px 18px", fontSize: "0.85rem" }} aria-haspopup="menu">
                <Icon name="user" size={15} /> {me.name.split(" ")[0]}
              </Link>
              <div
                className="absolute right-0 top-full pt-3 invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-200"
                role="menu"
              >
                <div
                  className="w-56 rounded-2xl shadow-[0_20px_50px_rgba(11,15,25,0.16)] border p-2"
                  style={{ background: "var(--card-bg)", borderColor: "var(--line)" }}
                >
                  <p className="px-3 pt-2 pb-1 text-xs text-[var(--ink-lightest)] truncate">{me.email}</p>
                  <AccountMenuLink href="/account" icon="grid" label={t("nav_overview")} />
                  <AccountMenuLink href="/account/profile" icon="user" label={t("nav_edit_profile")} />
                  <AccountMenuLink href="/account/orders" icon="cart" label={t("nav_my_orders")} />
                  <AccountMenuLink href="/account/site" icon="brush" label={t("account_site_card_title")} />
                  <div className="my-1 border-t" style={{ borderColor: "var(--line)" }} />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
                    style={{ color: "#c0392b" }}
                  >
                    <Icon name="close" size={16} /> {t("nav_logout")}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Link href="/login" className="btn btn-dark" style={{ padding: "9px 18px", fontSize: "0.85rem" }}>
              {t("nav_login")}
            </Link>
          )}

        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeSwitcher compact />
          <LanguageSwitcher compact />
          <Link href="/cart" className="relative p-2 rounded-xl border" style={{ borderColor: "var(--line)", color: "var(--ink)" }}>
            <Icon name="cart" size={20} />
            {totalItems > 0 && (
              <span
                className="absolute -top-1 -right-1 text-[10px] font-bold text-white rounded-full flex items-center justify-center"
                style={{ width: 18, height: 18, background: "var(--primary)" }}
              >
                {totalItems}
              </span>
            )}
          </Link>
          <button
            aria-label="Мени"
            onClick={() => setOpen((v) => !v)}
            className="p-2 rounded-xl border"
            style={{ borderColor: "var(--line)", color: "var(--ink)" }}
          >
            <Icon name={open ? "close" : "menu"} size={22} />
          </button>
        </div>
      </div>

      <div
        className="lg:hidden overflow-hidden transition-all duration-300 border-t"
        style={{
          maxHeight: open ? 600 : 0,
          background: "var(--card-bg)",
          borderColor: open ? "var(--line)" : "transparent",
        }}
      >
        <div className="container-app py-5 flex flex-col gap-2">
          {links.map((l) => {
            const isActive = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`text-base font-semibold py-2 px-3 rounded-xl transition-colors flex items-center justify-between ${
                  isActive
                    ? "text-[var(--primary)] font-bold bg-[var(--primary-tint)]"
                    : "text-[var(--ink)] hover:text-[var(--primary)] hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                <span>{l.label}</span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]" />}
              </Link>
            );
          })}
          <div className="flex flex-col gap-2 pt-2 border-t" style={{ borderColor: "var(--line)" }}>
            {me?.role === "admin" && (
              <Link href="/admin" className="btn btn-block" style={{ background: "var(--primary-tint)", color: "var(--primary-dark)" }}>
                {t("nav_admin_panel")}
              </Link>
            )}
            {me ? (
              <>
                <Link href="/account" className="btn btn-dark btn-block">
                  {t("nav_my_profile")}
                </Link>
                <Link href="/account/profile" className="btn btn-outline btn-block">
                  {t("nav_edit_profile")}
                </Link>
                <Link href="/account/orders" className="btn btn-outline btn-block">
                  {t("nav_my_orders")}
                </Link>
                <button type="button" onClick={logout} className="btn btn-block" style={{ background: "#fdecea", color: "#c0392b" }}>
                  {t("nav_logout")}
                </button>
              </>
            ) : (
              <Link href="/login" className="btn btn-dark btn-block">
                {t("nav_login")}
              </Link>
            )}

          </div>
        </div>
      </div>
    </header>
  );
}

function AccountMenuLink({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link
      href={href}
      role="menuitem"
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-[var(--ink)]"
    >
      <Icon name={icon} size={16} /> {label}
    </Link>
  );
}

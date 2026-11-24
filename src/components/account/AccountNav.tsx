"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "../Icon";
import { useI18n } from "@/i18n/I18nContext";

export default function AccountNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  const tabs = [
    { href: "/account", label: t("nav_overview"), icon: "grid", exact: true },
    { href: "/account/profile", label: t("nav_edit_profile"), icon: "user" },
    { href: "/account/orders", label: t("nav_my_orders"), icon: "cart" },
    { href: "/account/site", label: t("account_site_card_title"), icon: "brush" },
  ];

  return (
    <nav className="flex gap-2 overflow-x-auto scrollbar-none mb-8 -mx-1 px-1 pb-1">
      {tabs.map((tItem) => {
        const active = tItem.exact ? pathname === tItem.href : pathname === tItem.href || pathname.startsWith(`${tItem.href}/`);
        return (
          <Link
            key={tItem.href}
            href={tItem.href}
            className="btn shrink-0"
            style={{
              padding: "9px 18px",
              fontSize: "0.85rem",
              background: active ? "var(--ink)" : "var(--card-bg)",
              color: active ? "var(--bg-soft)" : "var(--ink)",
              borderColor: "var(--line)",
            }}
          >
            <Icon name={tItem.icon} size={15} /> {tItem.label}
          </Link>
        );
      })}
    </nav>
  );
}

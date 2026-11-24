"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "../Icon";

const tabs = [
  { href: "/admin", label: "Контролна табла", icon: "grid", exact: true },
  { href: "/admin/products", label: "Продукти", icon: "cart" },
  { href: "/admin/users", label: "Корисници", icon: "user" },
  { href: "/admin/logos", label: "Лого", icon: "brush" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-2 overflow-x-auto scrollbar-none mb-8 -mx-1 px-1 pb-1">
      {tabs.map((t) => {
        const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className="btn shrink-0"
            style={{
              padding: "9px 18px",
              fontSize: "0.85rem",
              background: active ? "var(--primary)" : "var(--pill-neutral-bg)",
              color: active ? "var(--card-bg)" : "var(--ink)",
            }}
          >
            <Icon name={t.icon} size={15} /> {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

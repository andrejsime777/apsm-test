"use client";

import Icon from "../Icon";
import { useI18n } from "@/i18n/I18nContext";

export default function LogoutButton() {
  const { t } = useI18n();

  return (
    <button
      className="btn btn-outline"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/";
      }}
    >
      <Icon name="close" size={16} /> {t("nav_logout")}
    </button>
  );
}

"use client";

import { useI18n } from "@/i18n/I18nContext";

export default function CookieManageButton() {
  const { t } = useI18n();

  return (
    <button
      type="button"
      className="btn btn-outline"
      style={{ padding: "10px 22px" }}
      onClick={() => {
        window.localStorage.removeItem("apsm_cookie_consent_v1");
        window.location.reload();
      }}
    >
      {t("account_manage_cookies")}
    </button>
  );
}

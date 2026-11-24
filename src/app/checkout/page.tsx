"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/CartContext";
import { useI18n } from "@/i18n/I18nContext";
import Icon from "@/components/Icon";

type Profile = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  shippingName: string | null;
  shippingPhone: string | null;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingNotes: string | null;
};

const EMPTY = { shippingName: "", shippingPhone: "", shippingAddress: "", shippingCity: "", notes: "" };

export default function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCart();
  const router = useRouter();
  const { t, formatPrice } = useI18n();
  const [me, setMe] = useState<Profile | null | undefined>(undefined);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [saveAsDefault, setSaveAsDefault] = useState(true);

  useEffect(() => {
    fetch("/api/account/profile", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d: { user: Profile | null }) => {
        setMe(d.user);
        if (d.user) {
          // Auto-fill from the saved profile + delivery defaults.
          setForm({
            shippingName: d.user.shippingName || d.user.name || "",
            shippingPhone: d.user.shippingPhone || d.user.phone || "",
            shippingAddress: d.user.shippingAddress || "",
            shippingCity: d.user.shippingCity || "",
            notes: d.user.shippingNotes || "",
          });
        }
      })
      .catch(() => setMe(null));
  }, []);

  if (me === undefined) {
    return (
      <main className="section">
        <div className="container-app text-center text-[var(--ink-soft)]">...</div>
      </main>
    );
  }

  if (!me) {
    return (
      <main className="section">
        <div className="container-app">
          <div className="card-surface max-w-md mx-auto p-10 text-center">
            <h1 className="font-extrabold text-2xl mb-3 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
              {t("checkout_login_required")}
            </h1>
            <p className="text-[var(--ink-soft)] mb-6 text-sm">
              {t("checkout_login_desc")}
            </p>
            <div className="flex flex-col gap-3">
              <Link href="/login?next=/checkout" className="btn btn-primary btn-block">{t("nav_login")}</Link>
              <Link href="/register?next=/checkout" className="btn btn-outline btn-block">{t("auth_register_title")}</Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="section">
        <div className="container-app text-center">
          <p className="text-[var(--ink-soft)] mb-6">{t("cart_empty")}</p>
          <Link href="/products" className="btn btn-primary">{t("cart_browse_btn")}</Link>
        </div>
      </main>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          consentAccepted,
          items: items.map((i) => ({
            productId: i.productId,
            productName: i.name,
            unitPrice: i.price,
            quantity: i.quantity,
            design: i.design || null,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Настана грешка при нарачката");
        setLoading(false);
        return;
      }
      // Remember these delivery details for next time.
      if (saveAsDefault) {
        try {
          await fetch("/api/account/profile", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: me!.name,
              phone: me!.phone,
              shippingName: form.shippingName,
              shippingPhone: form.shippingPhone,
              shippingAddress: form.shippingAddress,
              shippingCity: form.shippingCity,
              shippingNotes: form.notes,
            }),
          });
        } catch {
          // order already succeeded — a failed profile sync must not block it
        }
      }
      clearCart();
      router.push(`/account/orders/${data.order.id}?success=1`);
    } catch {
      setError("Настана грешка. Обидете се повторно.");
      setLoading(false);
    }
  }

  return (
    <main className="section">
      <div className="container-app">
        <h1 className="font-extrabold text-3xl mb-8 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>
          {t("checkout_title")}
        </h1>
        <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-10 items-start">
          <form onSubmit={handleSubmit} className="card-surface p-8 grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-lg text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>{t("checkout_shipping_details")}</h2>
              <Link href="/account/profile" className="text-xs font-semibold text-[var(--primary)] underline underline-offset-2">
                {t("checkout_edit_saved")}
              </Link>
            </div>
            <div>
              <label className="label-field">{t("checkout_name_label")} *</label>
              <input required className="input-field" value={form.shippingName} onChange={(e) => setForm({ ...form, shippingName: e.target.value })} />
            </div>
            <div>
              <label className="label-field">{t("checkout_phone_label")} *</label>
              <input required className="input-field" value={form.shippingPhone} onChange={(e) => setForm({ ...form, shippingPhone: e.target.value })} placeholder="+389 70 000 000" />
            </div>
            <div>
              <label className="label-field">{t("checkout_city_label")} *</label>
              <input required className="input-field" value={form.shippingCity} onChange={(e) => setForm({ ...form, shippingCity: e.target.value })} placeholder="Скопје" />
            </div>
            <div>
              <label className="label-field">{t("checkout_address_label")} *</label>
              <input required className="input-field" value={form.shippingAddress} onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })} placeholder="Улица и број" />
            </div>
            <div>
              <label className="label-field">{t("checkout_notes_label")}</label>
              <textarea className="input-field" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>

            <label className="flex items-start gap-3 text-sm text-[var(--ink)]">
              <input
                type="checkbox"
                checked={saveAsDefault}
                onChange={(e) => setSaveAsDefault(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#F66A2D]"
              />
              <span>{t("checkout_save_default")}</span>
            </label>

            <div className="rounded-xl p-4 flex items-center gap-3 text-sm" style={{ background: "var(--primary-tint)", color: "var(--primary-dark)" }}>
              <Icon name="check" size={18} className="shrink-0" />
              <span>{t("checkout_cash_banner")}</span>
            </div>

            <label className="flex items-start gap-3 text-sm rounded-xl p-4 text-[var(--ink)]" style={{ background: "var(--cream)" }}>
              <input
                type="checkbox"
                required
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#F66A2D]"
              />
              <span>
                {t("checkout_consent_label")}{" "}
                <Link href="/gdpr" target="_blank" className="font-semibold underline">{t("checkout_privacy_link")}</Link>. *
              </span>
            </label>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button disabled={loading} type="submit" className="btn btn-primary btn-block mt-2">
              {loading ? t("checkout_submitting") : t("checkout_confirm_btn")}
            </button>
          </form>

          <div className="card-surface p-6">
            <h2 className="font-bold text-lg mb-4 text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>{t("checkout_your_order")}</h2>
            <div className="flex flex-col gap-3 mb-4">
              {items.map((i) => (
                <div key={i.key} className="flex justify-between text-sm">
                  <span className="text-[var(--ink-soft)]">{i.name} × {i.quantity}</span>
                  <span className="font-semibold text-[var(--ink)]">{formatPrice(i.price * i.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-extrabold text-lg border-t pt-4" style={{ borderColor: "var(--line)" }}>
              <span className="text-[var(--ink)]">{t("cart_total")}</span>
              <span className="text-[var(--ink)]">{formatPrice(totalPrice)}</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

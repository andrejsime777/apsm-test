"use client";

import { useCallback, useEffect, useState } from "react";
import Icon from "../Icon";

type Asset = { url: string; file: string; bytes: number } | null;
type State = { light: Asset; dark: Asset };

const fmt = (n: number) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`);

export default function LogoManager() {
  const [assets, setAssets] = useState<State>({ light: null, dark: null });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/logos", { cache: "no-store" });
    const data = await res.json();
    if (res.ok) setAssets({ light: data.light, dark: data.dark });
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="text-sm text-[var(--ink-soft)]">Се вчитува...</p>;

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <LogoSlot
        slot="light"
        title="Лого за светла тема"
        description="Се прикажува на белата / светлата навигација. Најдобро работи лого со темни букви."
        asset={assets.light}
        previewBg="#ffffff"
        onChanged={load}
      />
      <LogoSlot
        slot="dark"
        title="Лого за темна тема"
        description="Се прикажува на темната навигација. Качи бела или светла верзија на логото."
        asset={assets.dark}
        previewBg="#101216"
        onChanged={load}
      />
    </div>
  );
}

function LogoSlot({
  slot,
  title,
  description,
  asset,
  previewBg,
  onChanged,
}: {
  slot: "light" | "dark";
  title: string;
  description: string;
  asset: Asset;
  previewBg: string;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.append("slot", slot);
    fd.append("file", file);
    const res = await fetch("/api/admin/logos", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Грешка при качување");
      return;
    }
    await onChanged();
  }

  async function remove() {
    if (!confirm(`Отстрани го логото за ${slot === "light" ? "светла" : "темна"} тема?`)) return;
    setBusy(true);
    await fetch(`/api/admin/logos?slot=${slot}`, { method: "DELETE" });
    setBusy(false);
    await onChanged();
  }

  return (
    <section className="card-surface p-6" style={{ transform: "none" }}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-bold text-lg text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>{title}</h2>
          <p className="text-xs text-[var(--ink-soft)] mt-1 leading-relaxed">{description}</p>
        </div>
        <span className="flex items-center justify-center rounded-xl shrink-0" style={{ width: 42, height: 42, background: "var(--primary-tint)", color: "var(--primary)" }}>
          <Icon name={slot === "light" ? "sun" : "moon"} size={20} />
        </span>
      </div>

      <div
        className="rounded-2xl border flex items-center justify-center px-5 mb-4"
        style={{ minHeight: 150, background: previewBg, borderColor: slot === "dark" ? "#2b2f3a" : "var(--line)" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={asset?.url || slot}
          src={asset?.url || `/brand/logo/${slot}`}
          alt={title}
          style={{ display: "block", maxWidth: "88%", maxHeight: 76, objectFit: "contain" }}
        />
      </div>

      {asset ? (
        <div className="rounded-xl p-3 mb-4 text-xs" style={{ background: "var(--cream)" }}>
          <p className="font-semibold text-[var(--ink)] truncate">{asset.file}</p>
          <p className="text-[var(--ink-lightest)] mt-0.5">{fmt(asset.bytes)} · оригиналните бајти се зачувани</p>
        </div>
      ) : (
        <p className="text-xs text-[var(--ink-lightest)] mb-4">Се користи стандардното APS-M лого додека не качиш друга верзија.</p>
      )}

      <label
        className="w-full flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed cursor-pointer py-7 transition-colors hover:border-[var(--primary)]"
        style={{ borderColor: "var(--line)" }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files?.[0];
          if (file) upload(file);
        }}
      >
        <Icon name="save" size={20} className="text-[var(--primary)]" />
        <span className="text-sm font-semibold text-[var(--ink)]">{busy ? "Се качува..." : asset ? "Замени го логото" : "Качи лого"}</span>
        <span className="text-[11px] text-[var(--ink-lightest)]">PNG · WebP · SVG · JPG · AVIF, до 12MB</span>
        <input
          type="file"
          accept="image/png,image/webp,image/svg+xml,image/jpeg,image/avif"
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
      </label>

      {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
      {asset && (
        <button type="button" onClick={remove} disabled={busy} className="text-xs font-semibold mt-3 text-red-600 underline underline-offset-2">
          Отстрани ја оваа верзија
        </button>
      )}
    </section>
  );
}

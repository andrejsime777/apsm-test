"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Icon from "../Icon";

export function ProductToggle({
  id,
  field,
  value,
  label,
}: {
  id: number;
  field: "active" | "featured";
  value: boolean;
  label: string;
}) {
  const router = useRouter();
  const [on, setOn] = useState(value);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const next = !on;
    setOn(next);
    const res = await fetch(`/api/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: next }),
    });
    if (!res.ok) setOn(!next);
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className="flex items-center gap-2 text-xs font-semibold"
      aria-pressed={on}
      title={label}
    >
      <span
        className="relative inline-block rounded-full transition-colors"
        style={{ width: 34, height: 20, background: on ? "var(--primary)" : "#d6d6d8" }}
      >
        <span
          className="absolute top-[2px] rounded-full bg-white shadow transition-all"
          style={{ width: 16, height: 16, left: on ? 16 : 2 }}
        />
      </span>
      <span className="text-[var(--ink-soft)]">{label}</span>
    </button>
  );
}

export function ProductActions({ id, slug, name }: { id: number; slug: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm(`Трајно избриши „${name}“?\n\nПретходните нарачки остануваат зачувани (со името и цената од тогаш).`)) return;
    setBusy(true);
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      const d = await res.json().catch(() => null);
      alert(d?.error || "Грешка при бришење");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <Link href={`/admin/products/${id}`} className="btn btn-dark" style={{ padding: "8px 14px", fontSize: "0.8rem" }}>
        <Icon name="brush" size={13} /> Уреди
      </Link>
      <Link
        href={`/products/${slug}`}
        target="_blank"
        className="btn btn-outline"
        style={{ padding: "8px 12px", fontSize: "0.8rem" }}
        title="Види на сајтот"
      >
        <Icon name="arrow" size={13} />
      </Link>
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="btn btn-outline"
        style={{ padding: "8px 12px", fontSize: "0.8rem", color: "#c0392b" }}
        title="Избриши"
        aria-label="Избриши"
      >
        <Icon name="close" size={13} />
      </button>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const options = [
  { value: "pending", label: "Во обработка" },
  { value: "processing", label: "Се подготвува" },
  { value: "shipped", label: "Испратена" },
  { value: "delivered", label: "Доставена" },
  { value: "cancelled", label: "Откажана" },
];

export default function StatusSelect({ orderId, status }: { orderId: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function change(value: string) {
    setBusy(true);
    await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: value }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <select
      disabled={busy}
      defaultValue={status}
      onChange={(e) => change(e.target.value)}
      className="input-field"
      style={{ padding: "8px 12px", fontSize: "0.85rem", width: "auto" }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

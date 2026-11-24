"use client";

import type { QrSide } from "./qr";

const BOTH_SIDES: Array<{ id: QrSide; label: string }> = [
  { id: "front", label: "Предна" },
  { id: "back", label: "Задна" },
  { id: "both", label: "Двете" },
  { id: "none", label: "Никаде" },
];

const ONE_SIDE: Array<{ id: QrSide; label: string }> = [
  { id: "front", label: "Со QR код" },
  { id: "none", label: "Без QR код" },
];

/**
 * Only chooses WHERE the QR appears. Position and size are set directly on
 * the card preview (drag the code, drag its corner handle).
 */
export default function QrControls({
  qrSide,
  onChange,
  singleSided = false,
  hint = true,
}: {
  qrSide: QrSide;
  onChange: (side: QrSide) => void;
  singleSided?: boolean;
  hint?: boolean;
}) {
  const options = singleSided ? ONE_SIDE : BOTH_SIDES;
  // a single-sided product can't show the code on a back that doesn't exist
  const value: QrSide = singleSided && qrSide !== "none" ? "front" : qrSide;

  return (
    <div>
      <p className="label-field">Прикажи го QR кодот на</p>
      <div className={`grid gap-2 ${options.length === 4 ? "grid-cols-4" : "grid-cols-2"}`}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            aria-pressed={value === o.id}
            className="py-2.5 rounded-lg border-2 text-xs font-semibold transition-colors"
            style={{
              borderColor: value === o.id ? "var(--primary)" : "var(--line)",
              background: value === o.id ? "var(--primary-tint)" : "var(--card-bg)",
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
      {hint && value !== "none" && (
        <p className="text-xs text-[var(--ink-lightest)] mt-3 leading-relaxed">
          Влечи го QR кодот директно на картичката за да го поместиш, а портокаловата точка во аголот за да ја смениш големината.
          Вклучи <strong>„Мрежа“</strong> над прегледот за прецизно порамнување.
        </p>
      )}
    </div>
  );
}

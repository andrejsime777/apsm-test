"use client";

import Image from "next/image";
import { useState } from "react";

export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const list = images.length ? images : [];
  const current = list[active] ?? list[0];

  return (
    <div className="grid gap-3">
      <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-[var(--chip-bg)]">
        {current ? (
          <Image src={current} alt={name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-[var(--ink-lightest)]">Нема слика</div>
        )}
      </div>
      {list.length > 1 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
          {list.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              className="relative shrink-0 rounded-xl overflow-hidden border-2 transition-colors"
              style={{ width: 76, height: 76, borderColor: i === active ? "var(--primary)" : "transparent", background: "var(--chip-bg)" }}
              aria-label={`Слика ${i + 1}`}
            >
              <Image src={src} alt="" fill sizes="76px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

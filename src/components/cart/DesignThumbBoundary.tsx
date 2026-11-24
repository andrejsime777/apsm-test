"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import type { CartItem } from "./CartContext";
import { CardFrontPreview } from "../designer/CardPreview";
import { toDesignState } from "../account/OrderDesignPreview";

type Props = { item: CartItem };

type State = { failed: boolean };

/** A malformed old localStorage snapshot must not blank the entire cart page. */
export default class DesignThumbBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn("Cart design thumbnail fallback:", error, info.componentStack);
  }

  render() {
    const { item } = this.props;
    if (this.state.failed || !item.design) return <Fallback item={item} />;
    return (
      <div className="w-full pointer-events-none">
        <CardFrontPreview design={toDesignState(item.design)} />
      </div>
    );
  }
}

function Fallback({ item }: { item: CartItem }) {
  const src = item.design?.frontImage || item.image;
  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden bg-[var(--chip-bg)]">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={item.name} className="w-full h-full object-cover" />
      ) : (
        <span className="text-[10px] text-[var(--ink-lightest)]">Прегледот не е достапен</span>
      )}
    </div>
  );
}

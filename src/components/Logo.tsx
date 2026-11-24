/**
 * Theme-aware APS-M logo.
 *
 * /brand/logo/light -> uploaded logo for a light navigation background
 * /brand/logo/dark  -> uploaded logo for a dark navigation background
 * Both endpoints fall back to the original APS-M SVG until customized.
 */
const RATIO = 1359 / 323.8;

export default function Logo({ height = 32, light = false }: { height?: number; light?: boolean }) {
  const common = {
    alt: "APS-M",
    width: Math.round(height * RATIO),
    height,
    style: { display: "block", height, width: "auto" },
  };

  // Forced light artwork for permanently-dark surfaces (e.g. footer fallback).
  if (light) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/brand/logo/dark" {...common} />
    );
  }

  return (
    <span className="inline-flex items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo/light" className="theme-logo-light" {...common} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo/dark" className="theme-logo-dark" {...common} />
    </span>
  );
}

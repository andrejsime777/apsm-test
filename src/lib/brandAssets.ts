/**
 * Resolves static brand assets for both server and client components.
 * The client assets are placed in /images/ with original formats.
 */
export const BRAND_ASSETS = {
  "tap-n-go": "/images/tap-n-go.png",
  "hero-mockup": "/images/hero-mockup.webp",
  logo: "/images/logo.svg",
} as const;

export function resolveBrandAsset(slot: keyof typeof BRAND_ASSETS | string): string {
  if (slot in BRAND_ASSETS) {
    return BRAND_ASSETS[slot as keyof typeof BRAND_ASSETS];
  }
  return `/images/${slot}.png`;
}

export function formatMKD(value: string | number) {
  const num = typeof value === "string" ? parseFloat(value) : value;
  const formatted = num.toLocaleString("mk-MK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ден`;
}

const cyrillicToLatin: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ѓ: "gj", е: "e", ж: "zh", з: "z",
  ѕ: "dz", и: "i", ј: "j", к: "k", л: "l", љ: "lj", м: "m", н: "n", њ: "nj",
  о: "o", п: "p", р: "r", с: "s", т: "t", ќ: "kj", у: "u", ф: "f", х: "h",
  ц: "c", ч: "ch", џ: "dzh", ш: "sh",
};

export function transliterate(input: string) {
  return input
    .toLowerCase()
    .split("")
    .map((ch) => cyrillicToLatin[ch] ?? ch)
    .join("");
}

export function slugify(input: string) {
  const transliterated = transliterate(input.toString());
  const slug = transliterated
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug;
}

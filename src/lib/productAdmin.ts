import { z } from "zod";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { DESIGNER_IDS, PRODUCT_TYPE_IDS } from "@/data/productOptions";
import type { products } from "@/db/schema";

export async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return { session: null, denied: NextResponse.json({ error: "Потребен е администраторски пристап" }, { status: 403 }) };
  }
  return { session, denied: null };
}

const money = z.coerce.number().finite().min(0, "Цената не може да е негативна").max(10_000_000);

export const productInputSchema = z
  .object({
    name: z.string().trim().min(2, "Името мора да има барем 2 знаци").max(191),
    slug: z
      .string()
      .trim()
      .min(2, "URL адресата е задолжителна")
      .max(191)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "URL: само мали латинични букви, бројки и цртички"),
    type: z.enum(PRODUCT_TYPE_IDS),
    designer: z.enum(DESIGNER_IDS),
    description: z.string().trim().min(10, "Описот мора да има барем 10 знаци"),
    shortDescription: z.string().trim().max(255).nullish().transform((v) => v || null),
    badge: z.string().trim().max(32).nullish().transform((v) => v || null),
    regularPrice: money.refine((v) => v > 0, "Внеси редовна цена"),
    salePrice: z
      .union([money, z.literal(""), z.null(), z.undefined()])
      .transform((v) => (v === "" || v === undefined || v === null || v === 0 ? null : Number(v))),
    images: z.array(z.string().min(1)).max(20, "Максимум 20 слики"),
    features: z
      .array(z.string())
      .max(20)
      .transform((list) => list.map((f) => f.trim()).filter(Boolean)),
    active: z.boolean(),
    featured: z.boolean(),
    sortOrder: z.coerce.number().int().min(0).max(9999),
  })
  .refine((d) => d.salePrice === null || d.salePrice < d.regularPrice, {
    message: "Акциската цена мора да биде помала од редовната",
    path: ["salePrice"],
  });

export type ProductInput = z.infer<typeof productInputSchema>;

/**
 * Admin works with "regular + optional sale" prices. The storefront stores
 * `price` (what is charged) + `oldPrice` (struck-through original).
 */
export function toProductRow(d: ProductInput) {
  const onSale = d.salePrice !== null;
  return {
    name: d.name,
    slug: d.slug,
    type: d.type,
    designer: d.designer,
    customizable: d.designer !== "none",
    description: d.description,
    shortDescription: d.shortDescription,
    badge: d.badge,
    price: onSale ? d.salePrice! : d.regularPrice, // decimal mode:"number" -> JS number
    oldPrice: onSale ? d.regularPrice : null,
    images: d.images,
    features: d.features,
    active: d.active,
    featured: d.featured,
    sortOrder: d.sortOrder,
    updatedAt: new Date(),
  };
}

export type ProductRow = typeof products.$inferSelect;

/** Inverse mapping for pre-filling the admin form. */
export function toProductForm(p: ProductRow) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    type: p.type,
    designer: p.designer,
    description: p.description,
    shortDescription: p.shortDescription ?? "",
    badge: p.badge ?? "",
    regularPrice: p.oldPrice ?? p.price, // already numbers (decimal mode "number")
    salePrice: p.oldPrice != null ? p.price : null,
    images: p.images ?? [],
    features: p.features ?? [],
    active: p.active,
    featured: p.featured,
    sortOrder: p.sortOrder,
  };
}

export type ProductFormValues = ReturnType<typeof toProductForm>;

export function validationError(err: z.ZodError) {
  const issue = err.issues[0];
  return NextResponse.json(
    { error: issue?.message || "Невалидни податоци", field: issue?.path?.[0] ?? null },
    { status: 400 },
  );
}

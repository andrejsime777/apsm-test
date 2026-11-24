import { db } from "@/db";
import { products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import Icon from "@/components/Icon";
import { formatMKD } from "@/lib/format";
import { getSession } from "@/lib/auth";
import { productTypeLabel } from "@/data/productOptions";
import AddToCartButton from "@/components/cart/AddToCartButton";
import ProductGallery from "@/components/ProductGallery";
import Reveal from "@/components/Reveal";

export const dynamic = "force-dynamic";

const DEFAULT_PERKS = [
  "Плаќање при достава - без онлајн плаќање",
  "Достава низ цела Северна Македонија за 3-5 дена",
  "Бесплатни ажурирања на профилот во иднина",
];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  if (!product) return { title: "Продукт | APS-M" };
  return { title: `${product.name} | APS-M`, description: product.shortDescription || product.description.slice(0, 160) };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  if (!product) notFound();

  const session = await getSession();
  const isAdmin = session?.role === "admin";
  if (!product.active && !isAdmin) notFound();

  const hasSale = !!product.oldPrice && Number(product.oldPrice) > Number(product.price);
  const discount = hasSale ? Math.round((1 - Number(product.price) / Number(product.oldPrice)) * 100) : 0;
  const perks = product.features?.length ? product.features : DEFAULT_PERKS;
  const hasDesigner = product.designer !== "none";

  return (
    <main className="section pt-12">
      <div className="container-app">
        {!product.active && (
          <div className="mb-6 rounded-xl px-4 py-3 text-sm font-semibold flex flex-wrap items-center justify-between gap-2 border" style={{ background: "var(--card-bg)", borderColor: "var(--line)" }}>
            <span>👁 Скриен продукт - го гледаш само како администратор.</span>
            <Link href={`/admin/products/${product.id}`} className="underline">Уреди</Link>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14">
          <Reveal>
            <ProductGallery images={product.images} name={product.name} />
          </Reveal>

          <Reveal delay={120}>
            <p className="eyebrow mb-3">{productTypeLabel(product.type)}</p>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {product.badge && (
                <span className="text-xs font-bold px-3 py-1 rounded-full text-white" style={{ background: "var(--ink)" }}>{product.badge}</span>
              )}
            </div>
            <h1 className="font-extrabold tracking-tight text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(1.8rem,3.4vw,2.6rem)" }}>
              {product.name}
            </h1>
            {product.shortDescription && (
              <p className="mt-2 text-lg text-[var(--ink-soft)]">{product.shortDescription}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 mt-5 mb-6">
              {hasSale && <span className="text-lg line-through text-[var(--ink-lightest)]">{formatMKD(product.oldPrice!)}</span>}
              <span className="text-3xl font-extrabold" style={{ color: hasSale ? "#c0392b" : "var(--ink)" }}>
                {formatMKD(product.price)}
              </span>
              {hasSale && (
                <span className="text-xs font-bold px-3 py-1 rounded-full text-white" style={{ background: "#c0392b" }}>
                  АКЦИЈА -{discount}%
                </span>
              )}
            </div>

            <p className="leading-relaxed mb-8 whitespace-pre-line text-[var(--ink-soft)]">{product.description}</p>

            <ul className="grid gap-3 mb-8">
              {perks.map((p) => (
                <li key={p} className="flex items-center gap-3 text-sm text-[var(--ink)]">
                  <Icon name="check" size={16} className="text-[var(--primary)] shrink-0" />
                  {p}
                </li>
              ))}
            </ul>

            <div className="flex flex-col sm:flex-row gap-3">
              {hasDesigner ? (
                <Link href={`/designer/${product.slug}`} className="btn btn-primary sm:flex-1">
                  <Icon name="brush" size={18} /> Персонализирај дизајн
                </Link>
              ) : (
                <div className="sm:flex-1">
                  <AddToCartButton product={product} />
                </div>
              )}
              <Link href="/products" className="btn btn-outline">
                Назад кон продукти
              </Link>
            </div>

            {hasDesigner && (
              <p className="text-xs mt-4 text-[var(--ink-lightest)]">
                * Во дизајнерот ќе ги избереш боите, ќе прикачиш лого, ќе ги внесеш информациите и ќе ја додадеш во кошничка.
              </p>
            )}
          </Reveal>
        </div>
      </div>
    </main>
  );
}

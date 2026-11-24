import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { toProductForm } from "@/lib/productAdmin";
import AdminNav from "@/components/admin/AdminNav";
import ProductForm from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Уреди продукт | Админ | APS-M" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const { id } = await params;
  if (!session) redirect(`/login?next=/admin/products/${id}`);
  if (session.role !== "admin") redirect("/account");

  const productId = Number.parseInt(id, 10);
  if (Number.isNaN(productId)) notFound();
  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (!product) notFound();

  return (
    <main className="section">
      <div className="container-app">
        <AdminNav />
        <div className="mb-8">
          <Link href="/admin/products" className="text-sm text-[var(--ink-soft)] hover:text-[var(--ink)]">← Продукти</Link>
          <h1 className="font-extrabold text-3xl mt-2" style={{ fontFamily: "var(--font-heading)" }}>{product.name}</h1>
          <p className="text-xs text-[var(--ink-lightest)] mt-1">
            ID {product.id} · последна измена {new Date(product.updatedAt).toLocaleString("mk-MK")}
          </p>
        </div>
        <ProductForm initial={toProductForm(product)} />
      </div>
    </main>
  );
}

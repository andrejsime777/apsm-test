import "dotenv/config";
import { db, pool } from "@/db";
import { products, users, designs, orders, orderItems, clientSites, consents } from "@/db/schema";
import { productsSeed } from "@/data/products-seed";
import { readCatalogBackup, backupCatalog } from "@/lib/catalogBackup";
import { backupDatabase, readDbBackup, restoreDbBackup } from "@/lib/dbPersist";
import { hashPassword } from "@/lib/auth";
import { eq, sql } from "drizzle-orm";
import { insertRow } from "@/db";
import { COUNT_INT, ident } from "@/lib/dialect";

/** MySQL has no ON CONFLICT DO NOTHING — check-then-insert instead. */
async function insertUserIfMissing(values: typeof users.$inferInsert) {
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, values.email!)).limit(1);
  if (existing.length) return existing[0].id;
  const row = await insertRow(users, values);
  return row.id;
}

async function tableCount(table: "products" | "users" | "designs" | "orders" | "order_items" | "client_sites" | "consents" | "contact_messages") {
  const res = (await db.execute(sql.raw('select ' + COUNT_INT() + ' as n from ' + ident(table)))) as unknown as [Array<{ n: number | string }>, unknown] | { rows: Array<{ n: number | string }> };
  const arr = Array.isArray(res) ? res[0] : (res as any).rows;
  return Number(arr?.[0]?.n ?? 0);
}

async function main() {
  const counts: Record<string, number> = {};
  for (const t of ["products", "users", "designs", "orders", "order_items", "client_sites", "consents", "contact_messages"] as const) {
    counts[t] = await tableCount(t);
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  // ---- Case 1: database already has data — never touch it, never reseed examples.
  if (total > 0 && counts.products > 0 && counts.users > 0) {
    console.log("Seed skipped: database already has data (products=%d, users=%d). Nothing was changed.", counts.products, counts.users);
    await pool.end();
    return;
  }

  // ---- Case 2: completely empty database (fresh sandbox) — restore the last snapshot.
  if (total === 0) {
    const backup = readDbBackup();
    if (backup && (backup.tables.users.length > 0 || backup.tables.products.length > 0)) {
      await restoreDbBackup(backup);
      const u = backup.tables.users.length;
      const p = backup.tables.products.length;
      const o = backup.tables.orders.length;
      console.log(`Database restored from snapshot (${backup.savedAt}): ${u} users, ${p} products, ${o} orders. Your test data is back.`);
      await pool.end();
      return;
    }
    // No snapshot yet — fall through to a first-time fresh seed below.
    console.log("No snapshot found — doing a first-time fresh seed.");
  }

  // ---- Case 3: fresh seed (first run ever) or partially-empty DB — fill only what's missing.

  // Products: catalog backup first (admin's own images/edits), else defaults.
  if (counts.products === 0) {
    const backup = readCatalogBackup();
    if (backup) {
      await db.insert(products).values(backup);
      console.log(`Catalog restored from backup: ${backup.length} products`);
    } else {
      await db.insert(products).values(
        productsSeed.map((p) => ({
          ...p,
          features: [
            "Плаќање при достава - без онлајн плаќање",
            "Достава низ цела Северна Македонија за 3-5 дена",
            "Бесплатни ажурирања на профилот во иднина",
          ],
        })),
      );
      console.log(`Default catalog inserted: ${productsSeed.length} products`);
    }
  }

  // Demo accounts: insert only if missing — never reset existing passwords/data.
  const adminHash = await hashPassword("admin1234");
  const demoHash = await hashPassword("test1234");
  await insertUserIfMissing({ name: "APS Администратор", email: "admin@aps-m.net", passwordHash: adminHash, role: "admin" });
  await insertUserIfMissing({
    name: "Демо Корисник",
    email: "demo@aps-m.net",
    passwordHash: demoHash,
    phone: "+389 70 123 456",
    role: "user",
    shippingName: "Демо Корисник",
    shippingPhone: "+389 70 123 456",
    shippingAddress: "ул. Македонија бр. 5",
    shippingCity: "Скопје",
  });

  const [demo] = await db.select().from(users).where(eq(users.email, "demo@aps-m.net")).limit(1);

  // Demo sample content: only when the demo account has nothing yet.
  const demoOrders = await db.select({ id: orders.id }).from(orders).where(eq(orders.userId, demo.id)).limit(1);
  if (demoOrders.length === 0) {
    const [smartCard] = await db.select().from(products).where(eq(products.slug, "smart-kartichka")).limit(1);
    const [website] = await db.select().from(products).where(eq(products.slug, "aps-profil-sajt")).limit(1);

    if (!smartCard || !website) {
      console.log("Demo orders skipped: default products were removed by the admin");
    } else {
      const demoDesign = {
        name: "Демо Корисник",
        mode: "custom" as const,
        frontBg: "#272829",
        backBg: "#272829",
        accentColor: "#F66A2D",
        textColor: "#ffffff",
        logoUrl: null,
        frontImage: null,
        backImage: null,
        qrPosition: "bottom-right",
        fields: {
          fullName: "Демо Корисник",
          position: "Дигитален консултант",
          company: "Демо Фирма ДООЕЛ",
          phone: "+389 70 123 456",
          email: "demo@aps-m.net",
          website: "demo-firma.mk",
          instagram: "@demo",
          facebook: "",
          tiktok: "",
          whatsapp: "",
          viber: "",
        },
        elements: [
          { id: "el-seed-1", type: "text" as const, side: "front" as const, content: "ДЕМО", x: 26, y: 30, width: 50, rotation: -4, color: "#F66A2D", fontSize: 22 },
          { id: "el-seed-2", type: "sticker" as const, side: "front" as const, content: "🚀", x: 80, y: 26, width: 20, rotation: 8, color: "#ffffff", fontSize: 36 },
        ],
      };

      await db.insert(designs).values({
        userId: demo.id,
        productId: smartCard.id,
        name: demoDesign.name,
        mode: demoDesign.mode,
        frontBg: demoDesign.frontBg,
        backBg: demoDesign.backBg,
        accentColor: demoDesign.accentColor,
        textColor: demoDesign.textColor,
        logoUrl: null,
        frontImage: null,
        backImage: null,
        qrPosition: demoDesign.qrPosition,
        fields: demoDesign.fields,
        elements: demoDesign.elements,
      });

      const order = await insertRow(orders, {
          userId: demo.id,
          status: "delivered",
          paymentMethod: "cash_on_delivery",
          shippingName: "Демо Корисник",
          shippingPhone: "+389 70 123 456",
          shippingAddress: "ул. Македонија бр. 5",
          shippingCity: "Скопје",
          total: 899,
        });

      await db.insert(orderItems).values({
        orderId: order.id,
        productId: smartCard.id,
        productName: "SMART картичка (персонализирана)",
        unitPrice: 899,
        quantity: 1,
        designSnapshot: demoDesign as unknown as Record<string, unknown>,
      });

      const websiteOrder = await insertRow(orders, {
          userId: demo.id,
          status: "processing",
          paymentMethod: "cash_on_delivery",
          shippingName: "Демо Корисник",
          shippingPhone: "+389 70 123 456",
          shippingAddress: "ул. Македонија бр. 5",
          shippingCity: "Скопје",
          total: 3999,
        });

      await db.insert(orderItems).values({
        orderId: websiteOrder.id,
        productId: website.id,
        productName: "APS Профил Сајт",
        unitPrice: 3999,
        quantity: 1,
      });

      await db.insert(clientSites).values({
        slug: "demo-firma",
        userId: demo.id,
        orderId: websiteOrder.id,
        businessName: "Демо Фирма",
        fullName: "Демо Корисник",
        jobTitle: "Дигитален консултант",
        companyName: "Демо Фирма ДООЕЛ",
        template: "classic",
        tagline: "Дигитални решенија за вашиот бизнис",
        bio: "Нудиме современи дигитални решенија и консултантски услуги за мали и средни бизниси во Македонија.",
        phone: "+389 70 123 456",
        email: "demo@aps-m.net",
        website: "demo-firma.mk",
        instagram: "@demo",
        linkedin: "demo-korisnik",
        whatsapp: "+389 70 123 456",
        themeColor: "#F66A2D",
        published: true,
      });

      await db.insert(consents).values([
        { userId: demo.id, email: demo.email, channel: "registration", accepted: true, marketing: true },
        { userId: demo.id, email: demo.email, channel: "checkout", accepted: true },
        { userId: demo.id, email: demo.email, channel: "cookie", accepted: true, analytics: true, marketing: true },
      ]);
      console.log("Demo sample content created for demo@aps-m.net");
    }
  }

  await backupCatalog();
  await backupDatabase("seed");
  const c = COUNT_INT();
  const finalCounts = (await db.execute(sql`select
    (select ${sql.raw(c)} from products) as products,
    (select ${sql.raw(c)} from users) as users,
    (select ${sql.raw(c)} from orders) as orders`)) as unknown as [Array<Record<string, number | string>>, unknown] | { rows: Array<Record<string, number | string>> };
  const fcRows = Array.isArray(finalCounts) ? finalCounts[0] : (finalCounts as any).rows;
  console.log("Seed complete:", fcRows[0]);
  console.log("Demo logins -> admin@aps-m.net / admin1234 | demo@aps-m.net / test1234");
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

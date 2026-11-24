import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import AccountNav from "@/components/account/AccountNav";
import ProfileForm from "@/components/account/ProfileForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Уреди профил | APS-M" };

export default async function AccountProfilePage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account/profile");

  const [me] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!me) redirect("/login?next=/account/profile");

  return (
    <main className="section">
      <div className="container-app max-w-3xl">
        <AccountNav />
        <p className="eyebrow mb-2">Мој профил</p>
        <h1 className="font-extrabold text-3xl mb-2" style={{ fontFamily: "var(--font-heading)" }}>
          Уреди профил
        </h1>
        <p className="text-sm text-[var(--ink-soft)] mb-8">
          {me.email} · Податоците за достава се пополнуваат автоматски при секоја нарачка.
        </p>
        <div className="card-surface p-6 sm:p-8" style={{ transform: "none" }}>
          <ProfileForm
            initial={{
              name: me.name,
              phone: me.phone,
              shippingName: me.shippingName,
              shippingPhone: me.shippingPhone,
              shippingAddress: me.shippingAddress,
              shippingCity: me.shippingCity,
              shippingNotes: me.shippingNotes,
            }}
          />
        </div>
      </div>
    </main>
  );
}

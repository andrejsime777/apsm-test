import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";
import LogoManager from "@/components/admin/LogoManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Лого | Админ | APS-M" };

export default async function AdminLogosPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/logos");
  if (session.role !== "admin") redirect("/account");

  return (
    <main className="section">
      <div className="container-app max-w-5xl">
        <AdminNav />
        <div className="mb-8">
          <p className="eyebrow mb-2">Бренд</p>
          <h1 className="font-extrabold text-3xl text-[var(--ink)]" style={{ fontFamily: "var(--font-heading)" }}>Лого за светла и темна тема</h1>
          <p className="text-sm text-[var(--ink-soft)] mt-2 max-w-2xl">
            Качи одделна верзија за секоја тема. Датотеките се зачувуваат во оригинален формат без конверзија или компресија.
          </p>
        </div>
        <LogoManager />
      </div>
    </main>
  );
}

import { Suspense } from "react";
import AuthForm from "@/components/auth/AuthForm";

export const metadata = { title: "Регистрација | APS-M" };

export default function RegisterPage() {
  return (
    <main className="section">
      <div className="container-app">
        <Suspense>
          <AuthForm mode="register" />
        </Suspense>
      </div>
    </main>
  );
}
